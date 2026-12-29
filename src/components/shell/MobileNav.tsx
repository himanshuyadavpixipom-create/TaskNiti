'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CheckSquare, Home, Inbox, Menu, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useStore } from '@/lib/store';
import { useOverlays } from './Overlays';
import { Sheet } from '@/components/ui/Sheet';
import { SidebarBody } from './Sidebar';
import { ThemeToggle } from './ThemeToggle';

function Tab({ href, label, icon: Icon, badge }: { href: string; label: string; icon: typeof Home; badge?: number }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={cn('relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold', active ? 'text-ink' : 'text-muted')}
    >
      <span className={cn('relative flex h-7 w-12 items-center justify-center rounded-full transition-colors', active && 'bg-primary text-primary-fg')}>
        <Icon size={20} strokeWidth={1.5} />
        {!!badge && badge > 0 && (
          <span className="absolute -right-0.5 -top-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-danger-fg px-1 text-[10px] font-bold leading-4 text-white dark:bg-danger-bg dark:text-danger-fg">
            {badge}
          </span>
        )}
      </span>
      {label}
    </Link>
  );
}

export function MobileTabBar() {
  const { notifications, me } = useStore();
  const { openQuickAdd, setMoreOpen } = useOverlays();
  const unread = notifications.filter((n) => n.userId === me.id && !n.read).length;
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 flex items-end border-t border-line bg-surface/95 px-2 pb-[var(--safe-bottom)] backdrop-blur md:hidden"
    >
      <Tab href="/home" label="Home" icon={Home} />
      <Tab href="/tasks" label="My tasks" icon={CheckSquare} />
      <div className="flex flex-1 justify-center pb-2">
        <button
          type="button"
          aria-label="New task"
          onClick={() => openQuickAdd()}
          className="-mt-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-fg shadow-md active:bg-primary-pressed"
        >
          <Plus size={26} strokeWidth={2} />
        </button>
      </div>
      <Tab href="/inbox" label="Inbox" icon={Inbox} badge={unread} />
      <button type="button" onClick={() => setMoreOpen(true)} className="flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-muted">
        <span className="flex h-7 w-12 items-center justify-center">
          <Menu size={20} strokeWidth={1.5} />
        </span>
        More
      </button>
    </nav>
  );
}

export function MoreSheet() {
  const { moreOpen, setMoreOpen } = useOverlays();
  return (
    <Sheet open={moreOpen} onOpenChange={setMoreOpen} title="Menu" variant="panel">
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-[calc(var(--safe-bottom)+16px)] pt-4">
        <SidebarBody collapsedAware={false} onNavigate={() => setMoreOpen(false)} />
        <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
          <span className="text-sm font-semibold text-muted">Theme</span>
          <ThemeToggle />
        </div>
      </div>
    </Sheet>
  );
}
