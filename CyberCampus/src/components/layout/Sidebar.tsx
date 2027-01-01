import {
  Activity,
  AlertOctagon,
  FileCheck2,
  LayoutDashboard,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { NavPage } from '../../types/security';

export interface NavItem {
  id: NavPage;
  label: string;
  description: string;
  icon: typeof LayoutDashboard;
  badgeCount?: number;
}

interface SidebarProps {
  activePage: NavPage;
  onSelectPage: (page: NavPage) => void;
  openAlertCount: number;
  activeIncidentCount: number;
  backendConnected: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activePage,
  onSelectPage,
  openAlertCount,
  activeIncidentCount,
  backendConnected,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navItems: NavItem[] = [
    {
      id: 'overview',
      label: 'Overview',
      description: 'Campus posture & telemetry',
      icon: LayoutDashboard,
    },
    {
      id: 'live-monitoring',
      label: 'Live Monitoring',
      description: 'Security event stream',
      icon: Activity,
    },
    {
      id: 'security-alerts',
      label: 'Security Alerts',
      description: 'Threat triage queue',
      icon: ShieldAlert,
      badgeCount: openAlertCount,
    },
    {
      id: 'incident-management',
      label: 'Incident Management',
      description: 'Case response & owners',
      icon: AlertOctagon,
      badgeCount: activeIncidentCount,
    },
    {
      id: 'audit-evidence',
      label: 'Audit & Evidence',
      description: 'Forensic trail & hashes',
      icon: FileCheck2,
    },
  ];

  const handleNavigate = (page: NavPage) => {
    onSelectPage(page);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col border-r border-slate-800/90 bg-[#090f1d]">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-sky-500/30 bg-sky-500/10 text-sky-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-semibold tracking-tight text-slate-100">
              CyberCampus
            </div>
            <div className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">
              Command Center
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200 lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation links */}
      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="SOC Primary Navigation">
        <p className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
          Operations
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`group flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left transition ${
                isActive
                  ? 'border-sky-500/30 bg-sky-500/10 text-slate-50 shadow-[inset_0_1px_0_rgba(56,189,248,0.1)]'
                  : 'border-transparent text-slate-400 hover:border-slate-800 hover:bg-slate-900/70 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-sky-400' : 'text-slate-500 group-hover:text-slate-300'
                  }`}
                />
                <div>
                  <div className="text-sm font-medium leading-none">{item.label}</div>
                  <div className="mt-1 text-[11px] text-slate-500">{item.description}</div>
                </div>
              </div>
              {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                    item.id === 'security-alerts'
                      ? 'border border-rose-500/30 bg-rose-500/15 text-rose-300'
                      : 'border border-orange-500/30 bg-orange-500/15 text-orange-300'
                  }`}
                >
                  {item.badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer status panel */}
      <div className="border-t border-slate-800/80 p-4">
        <div className="rounded-lg border border-slate-800 bg-[#0d1424] p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">Backend API</span>
            {backendConnected ? (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Connected
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
                Not Connected
              </span>
            )}
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
            {backendConnected
              ? 'Receiving live telemetry from configured FastAPI endpoint.'
              : 'No backend configured. Set VITE_API_BASE_URL to connect FastAPI.'}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-68 shrink-0 lg:block">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw]">{sidebarContent}</aside>
        </div>
      )}
    </>
  );
}
