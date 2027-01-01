import { useMemo, useState } from 'react';
import { FileCheck2, FileLock2, Hash, Search, SearchX } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Card, CardHeader } from '../components/ui/Card';
import { SlideOver } from '../components/ui/SlideOver';
import { EmptyState, LoadingSkeleton } from '../components/ui/StateViews';
import type { AuditRecord } from '../types/security';
import { formatTimestamp } from '../utils/formatters';

interface AuditEvidencePageProps {
  records: AuditRecord[];
  loading: boolean;
}

const CATEGORY_OPTIONS: Array<'All' | AuditRecord['auditCategory']> = [
  'All',
  'Containment',
  'Triage',
  'Forensics',
  'Policy',
  'System',
];

export function AuditEvidencePage({ records, loading }: AuditEvidencePageProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | AuditRecord['auditCategory']>('All');
  const [selectedRecord, setSelectedRecord] = useState<AuditRecord | null>(null);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((rec) => {
      if (categoryFilter !== 'All' && rec.auditCategory !== categoryFilter) return false;
      if (!q) return true;
      return (
        rec.id.toLowerCase().includes(q) ||
        rec.historicalEventId.toLowerCase().includes(q) ||
        rec.eventSummary.toLowerCase().includes(q) ||
        rec.actionPerformed.toLowerCase().includes(q) ||
        rec.evidenceRef.toLowerCase().includes(q) ||
        rec.actor.toLowerCase().includes(q)
      );
    });
  }, [records, search, categoryFilter]);

  if (loading && records.length === 0) {
    return <LoadingSkeleton rows={6} />;
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title="Audit Trail & Forensic Evidence Vault"
          subtitle="Chronological ledger of SOC containment actions, event history, and SHA-256 artifact references"
          action={
            <div className="flex flex-wrap gap-1.5">
              {CATEGORY_OPTIONS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    categoryFilter === cat
                      ? 'border-sky-500/40 bg-sky-500/15 text-sky-200'
                      : 'border-slate-800 bg-[#090f1d] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          }
        />

        <div className="border-b border-slate-800/80 px-5 py-3.5">
          <div className="relative max-w-xl">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Audit ID, Event ID, Action performed, Actor, or Evidence Ref..."
              className="w-full rounded-lg border border-slate-800 bg-[#090f1d] py-2 pr-3 pl-9 text-xs text-slate-200 placeholder:text-slate-500 focus:border-sky-500/50 focus:outline-none"
            />
          </div>
        </div>

        {records.length === 0 ? (
          <EmptyState
            icon={FileCheck2}
            title="No audit logs recorded yet"
            description="Historical events, analyst actions, and evidence references will appear here once recorded by the backend."
          />
        ) : filteredRecords.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No matching audit records"
            description="No audit entries or forensic references match the active search criteria."
            actionLabel="Reset Search"
            onAction={() => {
              setSearch('');
              setCategoryFilter('All');
            }}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-xs">
              <thead className="border-b border-slate-800/80 bg-[#090f1d]/80 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                <tr>
                  <th className="px-5 py-3">Audit ID</th>
                  <th className="px-4 py-3">Historical Security Event</th>
                  <th className="px-4 py-3">Action Performed</th>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Evidence Reference</th>
                  <th className="px-5 py-3">Audit History / Actor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredRecords.map((rec) => (
                  <tr
                    key={rec.id}
                    onClick={() => setSelectedRecord(rec)}
                    className="cursor-pointer transition-colors hover:bg-slate-900/60"
                  >
                    <td className="px-5 py-3.5 font-mono font-semibold text-sky-300">
                      {rec.id}
                    </td>
                    <td className="max-w-xs px-4 py-3.5">
                      <div className="font-mono text-[11px] font-semibold text-slate-300">
                        {rec.historicalEventId}
                      </div>
                      <div className="mt-0.5 line-clamp-1 text-slate-400">{rec.eventSummary}</div>
                    </td>
                    <td className="max-w-xs px-4 py-3.5 font-medium text-slate-100">
                      {rec.actionPerformed}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-400 tabular-nums">
                      {formatTimestamp(rec.timestamp)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="inline-flex items-center gap-1.5 font-mono text-emerald-300">
                        <FileLock2 className="h-3.5 w-3.5" />
                        {rec.evidenceRef}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">{rec.evidenceType}</div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="text-slate-200">{rec.actor}</div>
                      <div className="mt-1">
                        <Badge
                          variant={
                            rec.auditCategory === 'Containment'
                              ? 'high'
                              : rec.auditCategory === 'Forensics'
                                ? 'low'
                                : 'neutral'
                          }
                        >
                          {rec.auditCategory}
                        </Badge>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <SlideOver
        open={Boolean(selectedRecord)}
        onClose={() => setSelectedRecord(null)}
        title={selectedRecord?.evidenceRef ?? 'Evidence Artifact'}
        subtitle={
          selectedRecord
            ? `${selectedRecord.id} • Recorded ${formatTimestamp(selectedRecord.timestamp)}`
            : ''
        }
      >
        {selectedRecord && (
          <div className="space-y-5 text-xs">
            <div className="rounded-xl border border-slate-800 bg-[#0d1424] p-4">
              <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Action Performed
              </p>
              <p className="mt-1.5 text-sm font-medium text-slate-100">
                {selectedRecord.actionPerformed}
              </p>
              <p className="mt-2 text-slate-400">
                Linked Event:{' '}
                <span className="font-mono text-sky-300">{selectedRecord.historicalEventId}</span>{' '}
                — {selectedRecord.eventSummary}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-800 bg-[#0d1424] p-4">
              <div>
                <p className="text-[11px] text-slate-500 uppercase">Actor</p>
                <p className="mt-1 text-slate-200">{selectedRecord.actor}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500 uppercase">Artifact Type</p>
                <p className="mt-1 text-slate-200">{selectedRecord.evidenceType}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500 uppercase">Category</p>
                <p className="mt-1 text-slate-200">{selectedRecord.auditCategory}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500 uppercase">Retention Policy</p>
                <p className="mt-1 font-mono text-slate-200">
                  {selectedRecord.retentionDays} days
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#0d1424] p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                <Hash className="h-3.5 w-3.5 text-emerald-400" />
                Integrity Checksum (SHA-256)
              </p>
              <p className="mt-2 break-all rounded-lg border border-slate-800 bg-[#070b14] p-3 font-mono text-[11px] text-emerald-300">
                {selectedRecord.checksumSha256}
              </p>
            </div>
          </div>
        )}
      </SlideOver>
    </div>
  );
}
