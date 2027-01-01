import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Search,
  SearchX,
} from 'lucide-react';
import { EventStatusBadge, SeverityBadge } from '../components/ui/Badge';
import { Card, CardHeader } from '../components/ui/Card';
import { SlideOver } from '../components/ui/SlideOver';
import { EmptyState, LoadingSkeleton } from '../components/ui/StateViews';
import type { EventStatus, SecurityEvent, Severity } from '../types/security';
import { SEVERITY_WEIGHT, formatTimestamp } from '../utils/formatters';

interface LiveMonitoringPageProps {
  events: SecurityEvent[];
  loading: boolean;
}

type SortField = 'id' | 'timestamp' | 'userId' | 'severity' | 'status';
type SortDirection = 'asc' | 'desc';

export function LiveMonitoringPage({ events, loading }: LiveMonitoringPageProps) {
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'All' | Severity>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | EventStatus>('All');
  const [sortField, setSortField] = useState<SortField>('timestamp');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [selectedEvent, setSelectedEvent] = useState<SecurityEvent | null>(null);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'timestamp' || field === 'severity' ? 'desc' : 'asc');
    }
  };

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-3.5 w-3.5 text-slate-600" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3.5 w-3.5 text-sky-400" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-sky-400" />
    );
  };

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    const result = events.filter((evt) => {
      if (severityFilter !== 'All' && evt.severity !== severityFilter) return false;
      if (statusFilter !== 'All' && evt.status !== statusFilter) return false;
      if (!q) return true;
      return (
        evt.id.toLowerCase().includes(q) ||
        evt.userId.toLowerCase().includes(q) ||
        evt.eventType.toLowerCase().includes(q) ||
        evt.source.toLowerCase().includes(q) ||
        evt.sourceIp.toLowerCase().includes(q)
      );
    });

    result.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case 'id':
          comparison = a.id.localeCompare(b.id);
          break;
        case 'timestamp':
          comparison = new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
          break;
        case 'userId':
          comparison = a.userId.localeCompare(b.userId);
          break;
        case 'severity':
          comparison = SEVERITY_WEIGHT[a.severity] - SEVERITY_WEIGHT[b.severity];
          break;
        case 'status':
          comparison = a.status.localeCompare(b.status);
          break;
      }
      return sortDir === 'asc' ? comparison : -comparison;
    });

    return result;
  }, [events, search, severityFilter, statusFilter, sortField, sortDir]);

  const resetFilters = () => {
    setSearch('');
    setSeverityFilter('All');
    setStatusFilter('All');
  };

  if (loading && events.length === 0) {
    return <LoadingSkeleton rows={7} />;
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title="Campus Security Event Stream"
          subtitle={
            events.length === 0
              ? '0 security events recorded'
              : `Showing ${filteredEvents.length} of ${events.length} telemetry events`
          }
        />

        {/* Search & filter controls */}
        <div className="flex flex-col gap-3 border-b border-slate-800/80 px-5 py-3.5 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Event ID, User ID, Event type, Source, or IP..."
              className="w-full rounded-lg border border-slate-800 bg-[#090f1d] py-2 pr-3 pl-9 text-xs text-slate-200 placeholder:text-slate-500 focus:border-sky-500/50 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter by severity"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as 'All' | Severity)}
              className="rounded-lg border border-slate-800 bg-[#090f1d] px-3 py-2 text-xs text-slate-200 focus:border-sky-500/50 focus:outline-none"
            >
              <option value="All">All Severities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
              <option value="Info">Info</option>
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'All' | EventStatus)}
              className="rounded-lg border border-slate-800 bg-[#090f1d] px-3 py-2 text-xs text-slate-200 focus:border-sky-500/50 focus:outline-none"
            >
              <option value="All">All Statuses</option>
              <option value="Flagged">Flagged</option>
              <option value="Blocked">Blocked</option>
              <option value="Monitoring">Monitoring</option>
              <option value="Allowed">Allowed</option>
            </select>
          </div>
        </div>

        {/* Event table or empty state */}
        {events.length === 0 ? (
          <EmptyState
            icon={Activity}
            title="No security events recorded yet"
            description="Telemetry events will appear here once the Python FastAPI backend is connected and ingesting campus logs."
          />
        ) : filteredEvents.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No matching security events"
            description="No telemetry events match the active search query or severity/status filters."
            actionLabel="Reset Filters"
            onAction={resetFilters}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-xs">
              <thead className="border-b border-slate-800/80 bg-[#090f1d]/80 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                <tr>
                  <th className="px-5 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort('id')}
                      className="inline-flex items-center gap-1.5 hover:text-slate-200"
                    >
                      Event ID {renderSortIcon('id')}
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort('timestamp')}
                      className="inline-flex items-center gap-1.5 hover:text-slate-200"
                    >
                      Timestamp {renderSortIcon('timestamp')}
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort('userId')}
                      className="inline-flex items-center gap-1.5 hover:text-slate-200"
                    >
                      User ID {renderSortIcon('userId')}
                    </button>
                  </th>
                  <th className="px-4 py-3">Event Type</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort('severity')}
                      className="inline-flex items-center gap-1.5 hover:text-slate-200"
                    >
                      Severity {renderSortIcon('severity')}
                    </button>
                  </th>
                  <th className="px-5 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort('status')}
                      className="inline-flex items-center gap-1.5 hover:text-slate-200"
                    >
                      Status {renderSortIcon('status')}
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredEvents.map((evt) => (
                  <tr
                    key={evt.id}
                    onClick={() => setSelectedEvent(evt)}
                    className="cursor-pointer transition-colors hover:bg-slate-900/60"
                  >
                    <td className="px-5 py-3.5 font-mono font-semibold text-sky-300">
                      {evt.id}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-400 tabular-nums">
                      {formatTimestamp(evt.timestamp)}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-200">{evt.userId}</td>
                    <td className="px-4 py-3.5 font-medium text-slate-100">{evt.eventType}</td>
                    <td className="px-4 py-3.5 text-slate-300">
                      <div>{evt.source}</div>
                      <div className="font-mono text-[11px] text-slate-500">{evt.sourceIp}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <SeverityBadge severity={evt.severity} />
                    </td>
                    <td className="px-5 py-3.5">
                      <EventStatusBadge status={evt.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Event detail drawer */}
      <SlideOver
        open={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        title={selectedEvent?.eventType ?? 'Event Details'}
        subtitle={selectedEvent ? `${selectedEvent.id} • ${formatTimestamp(selectedEvent.timestamp)}` : ''}
      >
        {selectedEvent && (
          <div className="space-y-5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <SeverityBadge severity={selectedEvent.severity} />
              <EventStatusBadge status={selectedEvent.status} />
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-800 bg-[#0d1424] p-4">
              <div>
                <p className="text-[11px] text-slate-500 uppercase">User ID</p>
                <p className="mt-1 font-mono text-slate-200">{selectedEvent.userId}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500 uppercase">Source IP</p>
                <p className="mt-1 font-mono text-slate-200">{selectedEvent.sourceIp}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500 uppercase">Campus Source</p>
                <p className="mt-1 text-slate-200">{selectedEvent.source}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500 uppercase">Protocol</p>
                <p className="mt-1 font-mono text-slate-200">{selectedEvent.protocol ?? 'N/A'}</p>
              </div>
            </div>

            <div>
              <h4 className="mb-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Telemetry Details
              </h4>
              <p className="rounded-xl border border-slate-800 bg-[#0d1424] p-4 leading-relaxed text-slate-300">
                {selectedEvent.details}
              </p>
            </div>
          </div>
        )}
      </SlideOver>
    </div>
  );
}
