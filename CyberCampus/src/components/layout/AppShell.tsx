import React, { useState } from 'react';
import type { NavPage } from '../../types/security';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

interface AppShellProps {
  activePage: NavPage;
  onSelectPage: (page: NavPage) => void;
  openAlertCount: number;
  activeIncidentCount: number;
  backendConnected: boolean;
  onRefresh: () => void;
  refreshing: boolean;
  lastSyncedLabel: string | null;
  children: React.ReactNode;
}

export function AppShell({
  activePage,
  onSelectPage,
  openAlertCount,
  activeIncidentCount,
  backendConnected,
  onRefresh,
  refreshing,
  lastSyncedLabel,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#070b14] text-slate-100">
      <Sidebar
        activePage={activePage}
        onSelectPage={onSelectPage}
        openAlertCount={openAlertCount}
        activeIncidentCount={activeIncidentCount}
        backendConnected={backendConnected}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activePage={activePage}
          onOpenMobileNav={() => setMobileOpen(true)}
          onRefresh={onRefresh}
          refreshing={refreshing}
          backendConnected={backendConnected}
          lastSyncedLabel={lastSyncedLabel}
        />
        <main className="mx-auto w-full max-w-[1480px] flex-1 px-4 py-6 sm:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}
