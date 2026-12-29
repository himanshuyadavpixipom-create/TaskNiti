'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { PanelLeftClose, PanelLeftOpen, Plus, LogOut } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BrandLogo, BrandIcon } from '@/components/brand/Logo';
import { cn, SPACE_COLORS } from '@/lib/utils';
import { useStore } from '@/lib/store';
import { signOut } from '@/server/actions/auth';
import { MAIN_NAV, MORE_NAV, REVIEW_NAV } from './nav';
import { useOverlays } from './Overlays';
import { ThemeToggle } from './ThemeToggle';

const KEY = 'taskniti_sidebar_collapsed';

export function NavLink({
  href,
  label,
  icon: Icon,
  badge,
  dot,
  onNavigate,
  collapsedAware = true,
}: {
  href: string;
  label: string;
  icon?: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  badge?: number;
  dot?: string;
  onNavigate?: () => void;
  collapsedAware?: boolean;
}) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      title={label}
      className={cn(
        'relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-semibold transition-colors pointer-coarse:h-11',
        active ? 'bg-surface text-ink shadow-xs ring-1 ring-line' : 'text-body hover:bg-surface-hover hover:text-ink',
        collapsedAware && 'justify-center lg:justify-start group-data-[collapsed=true]/sb:lg:justify-center',
      )}
    >
      {Icon && <Icon size={19} strokeWidth={1.5} className={cn('shrink-0', active && 'text-accent')} />}
      {dot && <span className={cn('h-2.5 w-2.5 shrink-0 rounded-full', dot)} />}
      <span className={cn('min-w-0 flex-1 truncate', collapsedAware && 'hidden lg:block group-data-[collapsed=true]/sb:lg:hidden')}>{label}</span>
      {!!badge && badge > 0 && (
        <span
          className={cn(
            'inline-flex min-w-5 items-center justify-center rounded-full bg-danger-bg px-1.5 text-[11px] font-bold leading-5 text-danger-fg',
            collapsedAware && 'absolute right-1 top-1 lg:static group-data-[collapsed=true]/sb:lg:absolute group-data-[collapsed=true]/sb:lg:right-1 group-data-[collapsed=true]/sb:lg:top-1',
          )}
        >
          {badge}
        </span>
      )}
    </Link>
  );
}

export function SidebarBody({ onNavigate, collapsedAware = true }: { onNavigate?: () => void; collapsedAware?: boolean }) {
  const { spaces, tasks, notifications, isManager, me } = useStore();
  const router = useRouter();
  const { setNewSpaceOpen } = useOverlays();
  const unread = notifications.filter((n) => n.userId === me.id && !n.read).length;
  const reviewCount = tasks.filter((t) => t.status === 'review').length;
  const hideLabel = collapsedAware ? 'hidden lg:block group-data-[collapsed=true]/sb:lg:hidden' : '';

  return (
    <>
      <nav aria-label="Main" className="flex flex-col gap-1">
        {MAIN_NAV.map((n) => (
          <NavLink key={n.href} {...n} badge={n.href === '/inbox' ? unread : undefined} onNavigate={onNavigate} collapsedAware={collapsedAware} />
        ))}
        {isManager && <NavLink {...REVIEW_NAV} badge={reviewCount} onNavigate={onNavigate} collapsedAware={collapsedAware} />}
      </nav>

      <div className="mt-6 flex items-center justify-between px-3">
        <span className={cn('text-xs font-bold tracking-wide text-muted', hideLabel)}>Spaces</span>
        {isManager && (
          <button
            type="button"
            aria-label="Create space"
            title="Create space"
            onClick={() => {
              setNewSpaceOpen(true);
              onNavigate?.();
            }}
            className={cn(
              'flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-surface-hover hover:text-ink pointer-coarse:h-9 pointer-coarse:w-9',
              collapsedAware && 'mx-auto lg:mx-0 group-data-[collapsed=true]/sb:lg:mx-auto',
            )}
          >
            <Plus size={16} strokeWidth={1.75} />
          </button>
        )}
      </div>
      <nav aria-label="Spaces" className="mt-1 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto">
        {spaces
          .filter((s) => !s.archived)
          .map((s) => (
            <NavLink key={s.id} href={`/spaces/${s.id}`} label={s.name} dot={SPACE_COLORS[s.color]} onNavigate={onNavigate} collapsedAware={collapsedAware} />
          ))}
      </nav>

      <nav aria-label="Workspace" className="mt-4 flex flex-col gap-1 border-t border-line pt-3">
        {MORE_NAV.map((n) => (
          <NavLink key={n.href} {...n} onNavigate={onNavigate} collapsedAware={collapsedAware} />
        ))}
        <button
          type="button"
          aria-label="Log out"
          title="Log out"
          onClick={async () => {
            await signOut();
            router.replace('/login');
          }}
          className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-semibold text-body hover:bg-surface-hover hover:text-ink"
        >
          <LogOut size={18} strokeWidth={1.5} className="shrink-0" />
          <span className={hideLabel}>Log out</span>
        </button>
      </nav>
    </>
  );
}

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only value, readable only after hydration
      setCollapsed(localStorage.getItem(KEY) === '1');
    } catch {
      /* ignore */
    }
  }, []);
  const toggle = () => {
    setCollapsed((c) => {
      try {
        localStorage.setItem(KEY, c ? '0' : '1');
      } catch {
        /* ignore */
      }
      return !c;
    });
  };

  return (
    <aside
      data-collapsed={collapsed}
      className="group/sb sticky top-0 hidden h-dvh w-[76px] shrink-0 flex-col border-r border-line bg-canvas-subtle px-3 pb-4 pt-4 md:flex lg:w-64 data-[collapsed=true]:lg:w-[76px]"
    >
      <Link href="/home" aria-label="TaskNiti home" className="mb-5 flex h-10 items-center justify-center px-1 lg:justify-start group-data-[collapsed=true]/sb:lg:justify-center">
        <span className="lg:hidden group-data-[collapsed=true]/sb:lg:block">
          <BrandIcon className="h-9 w-9" />
        </span>
        <span className="hidden lg:block group-data-[collapsed=true]/sb:lg:hidden">
          <BrandLogo />
        </span>
      </Link>
      <SidebarBody />
      <div className="mt-3 hidden items-center justify-between lg:flex group-data-[collapsed=true]/sb:lg:flex-col group-data-[collapsed=true]/sb:lg:gap-2">
        <ThemeToggle />
        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-surface-hover hover:text-ink"
        >
          {collapsed ? <PanelLeftOpen size={18} strokeWidth={1.5} /> : <PanelLeftClose size={18} strokeWidth={1.5} />}
        </button>
      </div>
      <div className="mt-3 flex justify-center lg:hidden">
        <ThemeToggle />
      </div>
    </aside>
  );
}
