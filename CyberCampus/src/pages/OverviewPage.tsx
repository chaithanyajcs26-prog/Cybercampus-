import { useState } from 'react';
import {
  Activity,
  AlertOctagon,
  ArrowRight,
  BarChart3,
  ServerOff,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertStatusBadge,
  SeverityBadge,
  SystemHealthBadge,
} from '../components/ui/Badge';
import { Card, CardHeader } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';
import { EmptyState, LoadingSkeleton } from '../components/ui/StateViews';
import type {
  DashboardStats,
  NavPage,
  SecurityAlert,
  SystemHealthNode,
} from '../types/security';
import { formatShortTime } from '../utils/formatters';

interface OverviewPageProps {
  stats: DashboardStats | null;
  alerts: SecurityAlert[];
  systemHealth: SystemHealthNode[];
  backendConnected: boolean;
  loading: boolean;
  onNavigate: (page: NavPage) => void;
}

export function OverviewPage({
  stats,
  alerts,
  systemHealth,
  backendConnected,
  loading,
  onNavigate,
}: OverviewPageProps) {
  const [timeframe, setTimeframe] = useState<'24h' | '7d'>('24h');

  if (loading && !stats) {
    return <LoadingSkeleton rows={6} />;
  }

  const totalEvents = stats?.totalEvents ?? 0;
  const suspiciousActivities = stats?.suspiciousActivities ?? 0;
  const criticalAlerts = stats?.criticalAlerts ?? 0;
  const activeIncidents = stats?.activeIncidents ?? 0;

  const trendData =
    timeframe === '24h' ? (stats?.eventTrend24h ?? []) : (stats?.eventTrend7d ?? []);
  const threatDistribution = stats?.threatDistribution ?? [];
  const recentAlerts = alerts.slice(0, 5);
  const healthyNodes = systemHealth.filter((n) => n.status === 'Healthy').length;

  return (
    <div className="space-y-6">
      {/* KPI summary row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Security Events"
          value={totalEvents}
          delta={
            stats?.totalEventsDelta ??
            (backendConnected ? 'No events reported' : 'Backend not connected')
          }
          icon={Activity}
          tone="neutral"
        />
        <StatCard
          label="Suspicious Activities"
          value={suspiciousActivities}
          delta={
            stats?.suspiciousDelta ??
            (backendConnected ? 'No suspicious activity' : 'Backend not connected')
          }
          icon={ShieldCheck}
          tone={suspiciousActivities > 0 ? 'warning' : 'neutral'}
        />
        <StatCard
          label="Critical Alerts"
          value={criticalAlerts}
          delta={
            stats?.criticalAlertsDelta ??
            (backendConnected ? 'No critical alerts' : 'Backend not connected')
          }
          icon={ShieldAlert}
          tone={criticalAlerts > 0 ? 'critical' : 'neutral'}
        />
        <StatCard
          label="Active Incidents"
          value={activeIncidents}
          delta={
            stats?.activeIncidentsDelta ??
            (backendConnected ? 'No active incidents' : 'Backend not connected')
          }
          icon={AlertOctagon}
          tone={activeIncidents > 0 ? 'warning' : 'neutral'}
        />
      </div>

      {/* Primary analytics row */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader
            title="Security Event Trend"
            subtitle="Campus telemetry volume vs. flagged suspicious activity"
            action={
              <div className="inline-flex rounded-lg border border-slate-800 bg-[#090f1d] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setTimeframe('24h')}
                  className={`rounded-md px-2.5 py-1 font-medium transition ${
                    timeframe === '24h'
                      ? 'bg-slate-800 text-slate-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  24H
                </button>
                <button
                  type="button"
                  onClick={() => setTimeframe('7d')}
                  className={`rounded-md px-2.5 py-1 font-medium transition ${
                    timeframe === '7d'
                      ? 'bg-slate-800 text-slate-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  7D
                </button>
              </div>
            }
          />
          <div className="p-5">
            {trendData.length === 0 ? (
              <div className="flex h-72 items-center justify-center rounded-lg border border-dashed border-slate-800 bg-[#090f1d]/50">
                <EmptyState
                  compact
                  icon={TrendingUp}
                  title="No security event trend data yet"
                  description="Event timeline will populate once the FastAPI telemetry backend is connected and reporting."
                />
              </div>
            ) : (
              <>
                <div className="mb-3 flex flex-wrap items-center gap-5 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-xs bg-sky-400" />
                    Total Events
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-xs bg-orange-400" />
                    Suspicious
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" />
                    Blocked
                  </span>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={trendData}
                      margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="totalEventsGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.28} />
                          <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0} />
                        </linearGradient>
                        <linearGradient id="suspiciousGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#fb923c" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#fb923c" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                      <XAxis
                        dataKey="label"
                        stroke="#64748b"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        stroke="#64748b"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0b1120',
                          borderColor: '#334155',
                          borderRadius: '0.5rem',
                          fontSize: '12px',
                          color: '#f1f5f9',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="totalEvents"
                        name="Total Events"
                        stroke="#38bdf8"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#totalEventsGrad)"
                      />
                      <Area
                        type="monotone"
                        dataKey="suspiciousEvents"
                        name="Suspicious"
                        stroke="#fb923c"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#suspiciousGrad)"
                      />
                      <Area
                        type="monotone"
                        dataKey="blockedEvents"
                        name="Blocked"
                        stroke="#ef4444"
                        strokeWidth={1.75}
                        fillOpacity={0}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </>
            )}
          </div>
        </Card>

        <Card className="xl:col-span-5">
          <CardHeader
            title="Threat Distribution"
            subtitle="Detection volume grouped by attack vector"
          />
          <div className="p-5">
            {threatDistribution.length === 0 ? (
              <div className="flex h-72 items-center justify-center rounded-lg border border-dashed border-slate-800 bg-[#090f1d]/50">
                <EmptyState
                  compact
                  icon={BarChart3}
                  title="No threat distribution data yet"
                  description="Threat category counts will appear after security events are ingested by the backend."
                />
              </div>
            ) : (
              <>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={threatDistribution}
                      layout="vertical"
                      margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                      <XAxis
                        type="number"
                        stroke="#64748b"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="category"
                        width={145}
                        stroke="#94a3b8"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: 'rgba(30, 41, 59, 0.35)' }}
                        contentStyle={{
                          backgroundColor: '#0b1120',
                          borderColor: '#334155',
                          borderRadius: '0.5rem',
                          fontSize: '12px',
                          color: '#f1f5f9',
                        }}
                      />
                      <Bar dataKey="count" name="Detections" radius={[0, 4, 4, 0]} barSize={18}>
                        {threatDistribution.map((entry) => (
                          <Cell key={entry.category} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs text-slate-400">
                  <span>{threatDistribution.length} active threat categories</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('security-alerts')}
                    className="inline-flex items-center gap-1 font-medium text-sky-400 hover:text-sky-300"
                  >
                    Inspect queue
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </>
            )}
          </div>
        </Card>
      </div>

      {/* Bottom row: recent alerts & system health */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader
            title="Recent Security Alerts"
            subtitle="Latest prioritized detections requiring analyst review"
            action={
              <button
                type="button"
                onClick={() => onNavigate('security-alerts')}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300"
              >
                View all alerts
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            }
          />
          {recentAlerts.length === 0 ? (
            <EmptyState
              compact
              icon={ShieldAlert}
              title="No alerts detected yet"
              description="Detected security alerts from campus telemetry will appear here once the backend is connected."
            />
          ) : (
            <div className="divide-y divide-slate-800/80">
              {recentAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="flex flex-col gap-2.5 px-5 py-3.5 transition-colors hover:bg-slate-900/50 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-200">
                        {alert.id}
                      </span>
                      <SeverityBadge severity={alert.severity} />
                      <span className="text-xs font-medium text-slate-300">
                        {alert.threatCategory}
                      </span>
                    </div>
                    <p className="truncate text-xs text-slate-400">{alert.description}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 self-start sm:self-center">
                    <span className="font-mono text-[11px] text-slate-500">
                      {formatShortTime(alert.detectionTimestamp)}
                    </span>
                    <AlertStatusBadge status={alert.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="xl:col-span-5">
          <CardHeader
            title="System Health Overview"
            subtitle={
              systemHealth.length > 0
                ? `${healthyNodes}/${systemHealth.length} verified nodes healthy`
                : 'Infrastructure health checks'
            }
            action={
              systemHealth.length > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300">
                  {healthyNodes === systemHealth.length ? 'Verified' : 'Attention Required'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-400">
                  <ServerOff className="h-3.5 w-3.5 text-slate-500" />
                  Not connected
                </span>
              )
            }
          />
          {systemHealth.length === 0 ? (
            <EmptyState
              compact
              icon={ServerOff}
              title="System health unknown"
              description="Not connected to backend health checks. Infrastructure node status will update once verified by FastAPI."
            />
          ) : (
            <div className="divide-y divide-slate-800/80">
              {systemHealth.map((node) => (
                <div
                  key={node.id}
                  className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-slate-900/40"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-slate-200">{node.name}</div>
                    <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
                      <span>{node.zone}</span>
                      {node.latencyMs !== null && (
                        <>
                          <span>•</span>
                          <span className="font-mono">{node.latencyMs}ms</span>
                        </>
                      )}
                      {node.uptimePercent !== null && (
                        <>
                          <span>•</span>
                          <span className="font-mono">{node.uptimePercent}%</span>
                        </>
                      )}
                    </div>
                  </div>
                  <SystemHealthBadge status={node.status} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
