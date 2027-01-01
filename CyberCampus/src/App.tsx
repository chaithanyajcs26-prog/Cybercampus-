import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppShell } from './components/layout/AppShell';
import { ErrorState } from './components/ui/StateViews';
import { AuditEvidencePage } from './pages/AuditEvidencePage';
import { IncidentManagementPage } from './pages/IncidentManagementPage';
import { LiveMonitoringPage } from './pages/LiveMonitoringPage';
import { OverviewPage } from './pages/OverviewPage';
import { SecurityAlertsPage } from './pages/SecurityAlertsPage';
import {
  escalateAlertToIncident,
  getAuditLogs,
  getDashboardStats,
  getIncidents,
  getSecurityAlerts,
  getSecurityEvents,
  getSystemHealth,
  isBackendConfigured,
  updateIncident,
  updateSecurityAlertStatus,
} from './services/api';
import type {
  AlertStatus,
  AuditRecord,
  DashboardStats,
  IncidentStatus,
  NavPage,
  SecurityAlert,
  SecurityEvent,
  SecurityIncident,
  SystemHealthNode,
} from './types/security';
import { formatShortTime } from './utils/formatters';

export function App() {
  const [activePage, setActivePage] = useState<NavPage>('overview');
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [alerts, setAlerts] = useState<SecurityAlert[]>([]);
  const [incidents, setIncidents] = useState<SecurityIncident[]>([]);
  const [auditRecords, setAuditRecords] = useState<AuditRecord[]>([]);
  const [systemHealth, setSystemHealth] = useState<SystemHealthNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastSynced, setLastSynced] = useState<string | null>(null);

  const backendConfigured = isBackendConfigured();

  const loadAllData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, eventsRes, alertsRes, incidentsRes, auditRes, healthRes] =
        await Promise.all([
          getDashboardStats(),
          getSecurityEvents(),
          getSecurityAlerts(),
          getIncidents(),
          getAuditLogs(),
          getSystemHealth(),
        ]);

      setStats(statsRes);
      setEvents(eventsRes);
      setAlerts(alertsRes);
      setIncidents(incidentsRes);
      setAuditRecords(auditRes);
      setSystemHealth(healthRes);
      setLastSynced(new Date().toISOString());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to communicate with CyberCampus backend API.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAllData();
  }, [loadAllData]);

  const handleUpdateAlertStatus = async (alertId: string, status: AlertStatus) => {
    const updated = await updateSecurityAlertStatus(alertId, status);
    setAlerts((prev) => prev.map((a) => (a.id === alertId ? updated : a)));
    const [statsRes, auditRes] = await Promise.all([getDashboardStats(), getAuditLogs()]);
    setStats(statsRes);
    setAuditRecords(auditRes);
    setLastSynced(new Date().toISOString());
  };

  const handleEscalateAlert = async (alertId: string) => {
    const incident = await escalateAlertToIncident(alertId);
    const [alertsRes, incidentsRes, statsRes, auditRes] = await Promise.all([
      getSecurityAlerts(),
      getIncidents(),
      getDashboardStats(),
      getAuditLogs(),
    ]);
    setAlerts(alertsRes);
    setIncidents(incidentsRes);
    setStats(statsRes);
    setAuditRecords(auditRes);
    setLastSynced(new Date().toISOString());
    return incident.id;
  };

  const handleUpdateIncident = async (
    incidentId: string,
    updates: {
      status?: IncidentStatus;
      assignedAnalyst?: string;
      newNote?: string;
    },
  ) => {
    const updated = await updateIncident(incidentId, updates);
    setIncidents((prev) => prev.map((inc) => (inc.id === incidentId ? updated : inc)));
    const [statsRes, auditRes] = await Promise.all([getDashboardStats(), getAuditLogs()]);
    setStats(statsRes);
    setAuditRecords(auditRes);
    setLastSynced(new Date().toISOString());
  };

  const openAlertCount = useMemo(
    () => alerts.filter((a) => a.status === 'Open' || a.status === 'Investigating').length,
    [alerts],
  );

  const activeIncidentCount = useMemo(
    () => incidents.filter((inc) => inc.status !== 'Resolved').length,
    [incidents],
  );

  const backendConnected = backendConfigured && !error;

  return (
    <AppShell
      activePage={activePage}
      onSelectPage={setActivePage}
      openAlertCount={openAlertCount}
      activeIncidentCount={activeIncidentCount}
      backendConnected={backendConnected}
      onRefresh={() => void loadAllData()}
      refreshing={loading}
      lastSyncedLabel={lastSynced ? formatShortTime(lastSynced) : null}
    >
      {error ? (
        <ErrorState message={error} onRetry={() => void loadAllData()} />
      ) : (
        <>
          {activePage === 'overview' && (
            <OverviewPage
              stats={stats}
              alerts={alerts}
              systemHealth={systemHealth}
              backendConnected={backendConnected}
              loading={loading}
              onNavigate={setActivePage}
            />
          )}
          {activePage === 'live-monitoring' && (
            <LiveMonitoringPage events={events} loading={loading} />
          )}
          {activePage === 'security-alerts' && (
            <SecurityAlertsPage
              alerts={alerts}
              loading={loading}
              onUpdateAlertStatus={handleUpdateAlertStatus}
              onEscalateAlert={handleEscalateAlert}
            />
          )}
          {activePage === 'incident-management' && (
            <IncidentManagementPage
              incidents={incidents}
              loading={loading}
              onUpdateIncident={handleUpdateIncident}
            />
          )}
          {activePage === 'audit-evidence' && (
            <AuditEvidencePage records={auditRecords} loading={loading} />
          )}
        </>
      )}
    </AppShell>
  );
}

export default App;
