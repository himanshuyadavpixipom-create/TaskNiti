'use client';

import { StoreProvider } from '@/lib/store';
import type { WorkspaceData } from '@/lib/types';
import { ToastProvider } from '@/components/ui/Toast';
import { QuickAdd } from '@/components/tasks/QuickAdd';
import { TaskPanel } from '@/components/tasks/TaskPanel';
import { CommandPalette } from './CommandPalette';
import { MobileTabBar, MoreSheet } from './MobileNav';
import { NewSpaceDialog } from './NewSpaceDialog';
import { OverlaysProvider } from './Overlays';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export function AppShell({ initial, children }: { initial: WorkspaceData; children: React.ReactNode }) {
  return (
    <ToastProvider>
      <StoreProvider initial={initial}>
        <OverlaysProvider>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:font-semibold focus:text-primary-fg">
            Skip to content
          </a>
          <div className="flex min-h-dvh">
            <Sidebar />
            <div className="flex min-w-0 flex-1 flex-col">
              <Topbar />
              <main id="main" className="flex-1 pb-[calc(88px+var(--safe-bottom))] md:pb-10">
                {children}
              </main>
            </div>
          </div>
          <MobileTabBar />
          <MoreSheet />
          <TaskPanel />
          <QuickAdd />
          <NewSpaceDialog />
          <CommandPalette />
        </OverlaysProvider>
      </StoreProvider>
    </ToastProvider>
  );
}
