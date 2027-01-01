import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Search,
  SearchX,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { AlertStatusBadge, SeverityBadge } from '../components/ui/Badge';
import { Card, CardHeader } from '../components/ui/Card';
import { SlideOver } from '../components/ui/SlideOver';
import { EmptyState, LoadingSkeleton } from '../components/ui/StateViews';
import type {
  AlertSeverityFilter,
  AlertStatus,
  SecurityAlert,
} from '../types/security';
import { formatTimestamp } from '../utils/formatters';

interface SecurityAlertsPageProps {
  alerts: SecurityAlert[];
  loading: boolean;
  onUpdateAlertStatus: (alertId: string, status: AlertStatus) => Promise<void>;
  onEscalateAlert: (alertId: string) => Promise<string>;
}

const SEVERITY_TABS: AlertSeverityFilter[] = ['All', 'Critical', 'High', 'Medium', 'Low'];

export function SecurityAlertsPage({
  alerts,
  loading,
  onUpdateAlertStatus,
  onEscalateAlert,
}: SecurityAlertsPageProps) {
  const [severityFilter, setSeverityFilter] = useState<AlertSeverityFilter>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | AlertStatus>('All');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selectedAlert, setSelectedAlert] = useState<SecurityAlert | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const severityCounts = useMemo(() => {
    return {
      All: alerts.length,
      Critical: alerts.filter((a) => a.severity === 'Critical').length,
      High: alerts.filter((a) => a.severity === 'High').length,
      Medium: alerts.filter((a) => a.severity === 'Medium').length,
      Low: alerts.filter((a) => a.severity === 'Low').length,
    };
  }, [alerts]);

  const filteredAlerts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return alerts.filter((alert) => {
      if (severityFilter !== 'All' && alert.severity !== severityFilter) return false;
      if (statusFilter !== 'All' && alert.status !== statusFilter) return false;
      if (!q) return true;
      return (
        alert.id.toLowerCase().includes(q) ||
        alert.threatCategory.toLowerCase().includes(q) ||
        alert.description.toLowerCase().includes(q) ||
        alert.affectedAsset.toLowerCase().includes(q)
      );
    });
  }, [alerts, severityFilter, statusFilter, search]);

  const handleStatusChange = async (alertId: string, status: AlertStatus) => {
    setBusyId(alertId);
    setFeedback(null);
    try {
      await onUpdateAlertStatus(alertId, status);
      if (selectedAlert?.id === alertId) {
        setSelectedAlert((prev) => (prev ? { ...prev, status } : null));
      }
      setFeedback({ type: 'success', text: `Alert ${alertId} status updated to ${status}.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update alert status.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleEscalate = async (alertId: string) => {
    setBusyId(alertId);
    setFeedback(null);
    try {
      const incidentId = await onEscalateAlert(alertId);
      setFeedback({
        type: 'success',
        text: `Alert ${alertId} escalated to Incident ${incidentId}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to escalate alert.',
      });
    } finally {
      setBusyId(null);
    }
  };

  if (loading && alerts.length === 0) {
    return <LoadingSkeleton rows={6} />;
  }

  return (
    <div className="space-y-5">
      {feedback && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs ${
            feedback.type === 'error'
              ? 'border-rose-500/30 bg-rose-500/10 text-rose-200'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-80 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      <Card>
        <CardHeader
          title="Security Alert Queue"
          subtitle="Filter by severity level and triage detected threats"
          action={
            <div className="flex flex-wrap gap-1.5">
              {SEVERITY_TABS.map((sev) => {
                const active = severityFilter === sev;
                return (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setSeverityFilter(sev)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? 'border-sky-500/40 bg-sky-500/15 text-sky-200'
                        : 'border-slate-800 bg-[#090f1d] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    <span>{sev}</span>
                    <span className="font-mono text-[11px] text-slate-400">
                      {severityCounts[sev]}
                    </span>
                  </button>
                );
              })}
            </div>
          }
        />

        {/* Secondary search & status filters */}
        <div className="flex flex-col gap-3 border-b border-slate-800/80 px-5 py-3.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Alert ID, threat category, asset, or description..."
              className="w-full rounded-lg border border-slate-800 bg-[#090f1d] py-2 pr-3 pl-9 text-xs text-slate-200 placeholder:text-slate-500 focus:border-sky-500/50 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by alert status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | AlertStatus)}
            className="rounded-lg border border-slate-800 bg-[#090f1d] px-3 py-2 text-xs text-slate-200 focus:border-sky-500/50 focus:outline-none"
          >
            <option value="All">All Alert Statuses</option>
            <option value="Open">Open</option>
            <option value="Acknowledged">Acknowledged</option>
            <option value="Investigating">Investigating</option>
            <option value="Resolved">Resolved</option>
            <option value="Dismissed">Dismissed</option>
          </select>
        </div>

        {alerts.length === 0 ? (
          <EmptyState
            icon={ShieldAlert}
            title="No alerts detected yet"
            description="Security alerts generated by detection rules will appear here once the FastAPI backend is connected."
          />
        ) : filteredAlerts.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No alerts match your filters"
            description="Adjust severity or status filters to inspect other threat detections."
            actionLabel="Show All Alerts"
            onAction={() => {
              setSeverityFilter('All');
              setStatusFilter('All');
              setSearch('');
            }}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-xs">
              <thead className="border-b border-slate-800/80 bg-[#090f1d]/80 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                <tr>
                  <th className="px-5 py-3">Alert ID</th>
                  <th className="px-4 py-3">Threat Category</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Detection Timestamp</th>
                  <th className="px-4 py-3">Alert Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredAlerts.map((alert) => {
                  const isBusy = busyId === alert.id;
                  return (
                    <tr
                      key={alert.id}
                      onClick={() => setSelectedAlert(alert)}
                      className="cursor-pointer transition-colors hover:bg-slate-900/60"
                    >
                      <td className="px-5 py-3.5 font-mono font-semibold text-sky-300">
                        {alert.id}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-100">
                        <div>{alert.threatCategory}</div>
                        <div className="text-[11px] text-slate-500">{alert.affectedAsset}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <SeverityBadge severity={alert.severity} />
                      </td>
                      <td className="max-w-md px-4 py-3.5 text-slate-300">
                        <p className="line-clamp-2">{alert.description}</p>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-slate-400 tabular-nums">
                        {formatTimestamp(alert.detectionTimestamp)}
                      </td>
                      <td className="px-4 py-3.5">
                        <AlertStatusBadge status={alert.status} />
                      </td>
                      <td
                        className="px-5 py-3.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          {alert.status === 'Open' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleStatusChange(alert.id, 'Acknowledged')}
                              className="rounded-md border border-slate-700 bg-slate-800/80 px-2 py-1 text-[11px] font-medium text-slate-200 hover:border-slate-600 hover:bg-slate-800 disabled:opacity-50"
                            >
                              Acknowledge
                            </button>
                          )}
                          {alert.status !== 'Resolved' && alert.status !== 'Dismissed' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleEscalate(alert.id)}
                              className="inline-flex items-center gap-1 rounded-md border border-orange-500/35 bg-orange-500/12 px-2 py-1 text-[11px] font-medium text-orange-200 hover:bg-orange-500/20 disabled:opacity-50"
                            >
                              Escalate
                              <ArrowUpRight className="h-3 w-3" />
                            </button>
                          )}
                          {alert.status !== 'Resolved' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleStatusChange(alert.id, 'Resolved')}
                              className="inline-flex items-center gap-1 rounded-md border border-emerald-500/35 bg-emerald-500/12 px-2 py-1 text-[11px] font-medium text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-50"
                            >
                              <Check className="h-3 w-3" />
                              Resolve
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Alert inspector */}
      <SlideOver
        open={Boolean(selectedAlert)}
        onClose={() => setSelectedAlert(null)}
        title={selectedAlert?.threatCategory ?? 'Alert Details'}
        subtitle={
          selectedAlert
            ? `${selectedAlert.id} • Detected ${formatTimestamp(selectedAlert.detectionTimestamp)}`
            : ''
        }
      >
        {selectedAlert && (
          <div className="space-y-5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <SeverityBadge severity={selectedAlert.severity} />
              <AlertStatusBadge status={selectedAlert.status} />
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#0d1424] p-4">
              <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Description
              </p>
              <p className="mt-1.5 leading-relaxed text-slate-200">
                {selectedAlert.description}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-800 bg-[#0d1424] p-4">
              <div>
                <p className="text-[11px] text-slate-500 uppercase">Affected Asset</p>
                <p className="mt-1 text-slate-200">{selectedAlert.affectedAsset}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500 uppercase">Related Events</p>
                <p className="mt-1 font-mono text-sky-300">
                  {selectedAlert.relatedEventIds.length > 0
                    ? selectedAlert.relatedEventIds.join(', ')
                    : 'None'}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#0d1424] p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                <ShieldAlert className="h-3.5 w-3.5 text-orange-400" />
                Recommended Playbook Action
              </p>
              <p className="mt-1.5 leading-relaxed text-slate-300">
                {selectedAlert.recommendedAction}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-slate-800 pt-4">
              <button
                type="button"
                onClick={() => handleStatusChange(selectedAlert.id, 'Acknowledged')}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 font-medium text-slate-200 hover:bg-slate-700"
              >
                Acknowledge
              </button>
              <button
                type="button"
                onClick={() => handleEscalate(selectedAlert.id)}
                className="rounded-lg border border-orange-500/40 bg-orange-500/15 px-3 py-2 font-medium text-orange-200 hover:bg-orange-500/25"
              >
                Escalate to Incident
              </button>
              <button
                type="button"
                onClick={() => handleStatusChange(selectedAlert.id, 'Resolved')}
                className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 font-medium text-emerald-200 hover:bg-emerald-500/25"
              >
                Mark Resolved
              </button>
              <button
                type="button"
                onClick={() => handleStatusChange(selectedAlert.id, 'Dismissed')}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 font-medium text-slate-400 hover:text-slate-200"
              >
                <XCircle className="h-3.5 w-3.5" />
                Dismiss
              </button>
            </div>
          </div>
        )}
      </SlideOver>
    </div>
  );
}
