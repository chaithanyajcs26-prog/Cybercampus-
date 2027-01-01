import { useMemo, useState } from 'react';
import {
  AlertOctagon,
  MessageSquarePlus,
  Search,
  SearchX,
} from 'lucide-react';
import { IncidentStatusBadge, SeverityBadge } from '../components/ui/Badge';
import { Card, CardHeader } from '../components/ui/Card';
import { SlideOver } from '../components/ui/SlideOver';
import { EmptyState, LoadingSkeleton } from '../components/ui/StateViews';
import type {
  IncidentStatus,
  SecurityIncident,
  Severity,
} from '../types/security';
import { formatTimestamp } from '../utils/formatters';

interface IncidentManagementPageProps {
  incidents: SecurityIncident[];
  loading: boolean;
  onUpdateIncident: (
    incidentId: string,
    updates: {
      status?: IncidentStatus;
      assignedAnalyst?: string;
      newNote?: string;
    },
  ) => Promise<void>;
}

const INCIDENT_STATUSES: IncidentStatus[] = [
  'New',
  'Triaging',
  'Investigating',
  'Contained',
  'Resolved',
];

export function IncidentManagementPage({
  incidents,
  loading,
  onUpdateIncident,
}: IncidentManagementPageProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | IncidentStatus>('All');
  const [severityFilter, setSeverityFilter] = useState<'All' | Exclude<Severity, 'Info'>>('All');
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedIncident = useMemo(
    () => incidents.find((inc) => inc.id === selectedIncidentId) ?? null,
    [incidents, selectedIncidentId],
  );

  const analystOptions = useMemo(() => {
    const unique = new Set<string>(['Unassigned']);
    for (const inc of incidents) {
      if (inc.assignedAnalyst) {
        unique.add(inc.assignedAnalyst);
      }
    }
    return Array.from(unique);
  }, [incidents]);

  const statusCounts = useMemo(() => {
    return INCIDENT_STATUSES.map((status) => ({
      status,
      count: incidents.filter((inc) => inc.status === status).length,
    }));
  }, [incidents]);

  const filteredIncidents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return incidents.filter((inc) => {
      if (statusFilter !== 'All' && inc.status !== statusFilter) return false;
      if (severityFilter !== 'All' && inc.severity !== severityFilter) return false;
      if (!q) return true;
      return (
        inc.id.toLowerCase().includes(q) ||
        inc.associatedAlertId.toLowerCase().includes(q) ||
        inc.title.toLowerCase().includes(q) ||
        inc.description.toLowerCase().includes(q) ||
        inc.assignedAnalyst.toLowerCase().includes(q)
      );
    });
  }, [incidents, search, statusFilter, severityFilter]);

  const handleStatusUpdate = async (incidentId: string, status: IncidentStatus) => {
    setSavingId(incidentId);
    setErrorMsg(null);
    try {
      await onUpdateIncident(incidentId, { status });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update incident status.');
    } finally {
      setSavingId(null);
    }
  };

  const handleAnalystUpdate = async (incidentId: string, assignedAnalyst: string) => {
    setSavingId(incidentId);
    setErrorMsg(null);
    try {
      await onUpdateIncident(incidentId, { assignedAnalyst });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update assigned analyst.');
    } finally {
      setSavingId(null);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIncident || !noteInput.trim()) return;
    setSavingId(selectedIncident.id);
    setErrorMsg(null);
    try {
      await onUpdateIncident(selectedIncident.id, { newNote: noteInput.trim() });
      setNoteInput('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to append investigation note.');
    } finally {
      setSavingId(null);
    }
  };

  if (loading && incidents.length === 0) {
    return <LoadingSkeleton rows={6} />;
  }

  return (
    <div className="space-y-5">
      {errorMsg && (
        <div className="flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="opacity-80 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Status pipeline summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {statusCounts.map(({ status, count }) => {
          const active = statusFilter === status;
          return (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(active ? 'All' : status)}
              className={`rounded-xl border p-3.5 text-left transition ${
                active
                  ? 'border-sky-500/45 bg-sky-500/10'
                  : 'border-slate-800/90 bg-[#0d1424] hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <IncidentStatusBadge status={status} />
                <span className="font-mono text-lg font-semibold text-slate-100 tabular-nums">
                  {count}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <Card>
        <CardHeader
          title="Security Incidents"
          subtitle="Track investigation status, linked alerts, and assigned responders"
        />

        {/* Filters */}
        <div className="flex flex-col gap-3 border-b border-slate-800/80 px-5 py-3.5 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Incident ID, Alert ID, description, or analyst..."
              className="w-full rounded-lg border border-slate-800 bg-[#090f1d] py-2 pr-3 pl-9 text-xs text-slate-200 placeholder:text-slate-500 focus:border-sky-500/50 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter by severity"
              value={severityFilter}
              onChange={(e) =>
                setSeverityFilter(e.target.value as 'All' | Exclude<Severity, 'Info'>)
              }
              className="rounded-lg border border-slate-800 bg-[#090f1d] px-3 py-2 text-xs text-slate-200 focus:border-sky-500/50 focus:outline-none"
            >
              <option value="All">All Severities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            <select
              aria-label="Filter by investigation status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'All' | IncidentStatus)}
              className="rounded-lg border border-slate-800 bg-[#090f1d] px-3 py-2 text-xs text-slate-200 focus:border-sky-500/50 focus:outline-none"
            >
              <option value="All">All Statuses</option>
              {INCIDENT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        {incidents.length === 0 ? (
          <EmptyState
            icon={AlertOctagon}
            title="No security incidents recorded yet"
            description="Incidents escalated from alerts or reported by the FastAPI backend will appear here."
          />
        ) : filteredIncidents.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No incidents match filters"
            description="Clear the active status or search filters to view recorded security incidents."
            actionLabel="Reset Filters"
            onAction={() => {
              setSearch('');
              setStatusFilter('All');
              setSeverityFilter('All');
            }}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-left text-xs">
              <thead className="border-b border-slate-800/80 bg-[#090f1d]/80 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                <tr>
                  <th className="px-5 py-3">Incident ID</th>
                  <th className="px-4 py-3">Associated Alert</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">Investigation Status</th>
                  <th className="px-4 py-3">Assigned Analyst</th>
                  <th className="px-5 py-3">Created Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredIncidents.map((inc) => {
                  const isSaving = savingId === inc.id;
                  return (
                    <tr
                      key={inc.id}
                      onClick={() => setSelectedIncidentId(inc.id)}
                      className="cursor-pointer transition-colors hover:bg-slate-900/60"
                    >
                      <td className="px-5 py-3.5 font-mono font-semibold text-sky-300">
                        {inc.id}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-slate-300">
                        {inc.associatedAlertId}
                      </td>
                      <td className="max-w-sm px-4 py-3.5">
                        <div className="font-medium text-slate-100">{inc.title}</div>
                        <div className="mt-0.5 line-clamp-1 text-slate-400">
                          {inc.description}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <SeverityBadge severity={inc.severity} />
                      </td>
                      <td
                        className="px-4 py-3.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <select
                          aria-label={`Change status for ${inc.id}`}
                          value={inc.status}
                          disabled={isSaving}
                          onChange={(e) =>
                            handleStatusUpdate(inc.id, e.target.value as IncidentStatus)
                          }
                          className="rounded-lg border border-slate-700 bg-[#090f1d] px-2.5 py-1.5 text-xs font-medium text-slate-200 focus:border-sky-500/50 focus:outline-none disabled:opacity-60"
                        >
                          {INCIDENT_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td
                        className="px-4 py-3.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <select
                          aria-label={`Assign analyst for ${inc.id}`}
                          value={inc.assignedAnalyst}
                          disabled={isSaving}
                          onChange={(e) => handleAnalystUpdate(inc.id, e.target.value)}
                          className="rounded-lg border border-slate-800 bg-[#090f1d] px-2.5 py-1.5 text-xs text-slate-300 focus:border-sky-500/50 focus:outline-none disabled:opacity-60"
                        >
                          {analystOptions.map((analyst) => (
                            <option key={analyst} value={analyst}>
                              {analyst}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-slate-400 tabular-nums">
                        {formatTimestamp(inc.createdTimestamp)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Incident workbench slide-over */}
      <SlideOver
        open={Boolean(selectedIncident)}
        onClose={() => setSelectedIncidentId(null)}
        title={selectedIncident?.title ?? 'Incident Details'}
        subtitle={
          selectedIncident
            ? `${selectedIncident.id} • Linked Alert ${selectedIncident.associatedAlertId}`
            : ''
        }
      >
        {selectedIncident && (
          <div className="space-y-5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <SeverityBadge severity={selectedIncident.severity} />
              <IncidentStatusBadge status={selectedIncident.status} />
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#0d1424] p-4">
              <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Incident Summary
              </p>
              <p className="mt-1.5 leading-relaxed text-slate-200">
                {selectedIncident.description}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-800 pt-3">
                <div>
                  <span className="text-[11px] text-slate-500 uppercase">Affected Zone</span>
                  <p className="mt-0.5 text-slate-200">{selectedIncident.affectedZone}</p>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 uppercase">Created</span>
                  <p className="mt-0.5 font-mono text-slate-300">
                    {formatTimestamp(selectedIncident.createdTimestamp)}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                  Investigation Status
                </label>
                <select
                  value={selectedIncident.status}
                  onChange={(e) =>
                    handleStatusUpdate(selectedIncident.id, e.target.value as IncidentStatus)
                  }
                  className="w-full rounded-lg border border-slate-700 bg-[#0d1424] px-3 py-2 text-xs text-slate-200 focus:border-sky-500/50 focus:outline-none"
                >
                  {INCIDENT_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                  Assigned Analyst
                </label>
                <select
                  value={selectedIncident.assignedAnalyst}
                  onChange={(e) => handleAnalystUpdate(selectedIncident.id, e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#0d1424] px-3 py-2 text-xs text-slate-200 focus:border-sky-500/50 focus:outline-none"
                >
                  {analystOptions.map((analyst) => (
                    <option key={analyst} value={analyst}>
                      {analyst}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Investigation Log
              </h4>
              {selectedIncident.notes.length === 0 ? (
                <p className="rounded-lg border border-slate-800 bg-[#0d1424] px-3.5 py-2.5 text-slate-400">
                  No investigation notes recorded yet.
                </p>
              ) : (
                <ul className="space-y-2">
                  {selectedIncident.notes.map((note, idx) => (
                    <li
                      key={idx}
                      className="rounded-lg border border-slate-800 bg-[#0d1424] px-3.5 py-2.5 text-slate-300"
                    >
                      {note}
                    </li>
                  ))}
                </ul>
              )}

              <form onSubmit={handleAddNote} className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Append investigation finding..."
                  className="flex-1 rounded-lg border border-slate-800 bg-[#090f1d] px-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:border-sky-500/50 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!noteInput.trim() || savingId === selectedIncident.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/35 bg-sky-500/15 px-3 py-2 font-medium text-sky-200 hover:bg-sky-500/25 disabled:opacity-50"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  Add
                </button>
              </form>
            </div>
          </div>
        )}
      </SlideOver>
    </div>
  );
}
