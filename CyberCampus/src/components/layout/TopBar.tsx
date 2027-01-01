import { Menu, RefreshCw, ServerOff, Wifi } from 'lucide-react';
import type { NavPage } from '../../types/security';

const PAGE_TITLES: Record<NavPage, { title: string; subtitle: string }> = {
  overview: {
    title: 'SOC Overview',
    subtitle: 'Campus-wide threat posture, event velocity, and infrastructure health',
  },
  'live-monitoring': {
    title: 'Live Monitoring',
    subtitle: 'Searchable and sortable campus security telemetry stream',
  },
  'security-alerts': {
    title: 'Security Alerts',
    subtitle: 'Prioritized threat detections with severity filtering and triage actions',
  },
  'incident-management': {
    title: 'Incident Management',
    subtitle: 'Active investigations, analyst assignment, and containment workflow',
  },
  'audit-evidence': {
    title: 'Audit & Evidence',
    subtitle: 'Immutable action history and forensic artifact chain-of-custody',
  },
};

interface TopBarProps {
  activePage: NavPage;
  onOpenMobileNav: () => void;
  onRefresh: () => void;
  refreshing: boolean;
  backendConnected: boolean;
  lastSyncedLabel: string | null;
}

export function TopBar({
  activePage,
  onOpenMobileNav,
  onRefresh,
  refreshing,
  backendConnected,
  lastSyncedLabel,
}: TopBarProps) {
  const meta = PAGE_TITLES[activePage];

  return (
    <header className="sticky top-0 z-20 flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 bg-[#080d19]/90 px-4 py-3 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileNav}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:text-slate-100 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>
        <div>
          <h1 className="text-base font-semibold tracking-tight text-slate-100 sm:text-lg">
            {meta.title}
          </h1>
          <p className="hidden text-xs text-slate-400 sm:block">{meta.subtitle}</p>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="hidden items-center gap-2 rounded-lg border border-slate-800 bg-[#0d1424] px-3 py-1.5 text-xs text-slate-300 md:flex">
          {backendConnected ? (
            <>
              <Wifi className="h-3.5 w-3.5 text-emerald-400" />
              <span>API Connected</span>
            </>
          ) : (
            <>
              <ServerOff className="h-3.5 w-3.5 text-slate-400" />
              <span className="text-slate-400">API Not Connected</span>
            </>
          )}
          {lastSyncedLabel && (
            <>
              <span className="text-slate-600">|</span>
              <span className="font-mono text-[11px] text-slate-400">
                Checked {lastSyncedLabel}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/90 bg-[#0d1424] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800/80 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-sky-400' : ''}`} />
          <span>{refreshing ? 'Checking...' : 'Refresh'}</span>
        </button>
      </div>
    </header>
  );
}
