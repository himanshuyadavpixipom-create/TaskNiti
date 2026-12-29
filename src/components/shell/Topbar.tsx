'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut, Plus, Search, Settings } from 'lucide-react';
import { BrandLogo } from '@/components/brand/Logo';
import { Avatar } from '@/components/ui/Avatar';
import { Button, IconButton } from '@/components/ui/Button';
import { Popover, Option } from '@/components/ui/Popover';
import { useStore } from '@/lib/store';
import { signOut } from '@/server/actions/auth';
import { BellButton } from './Notifications';
import { useOverlays } from './Overlays';
import { ThemeToggle } from './ThemeToggle';

function UserMenu() {
  const { me } = useStore();
  const router = useRouter();
  return (
    <Popover
      align="end"
      className="w-64"
      triggerLabel="Account menu"
      trigger={
        <button type="button" aria-label="Account menu" className="rounded-full p-0.5 transition-shadow hover:ring-2 hover:ring-line">
          <Avatar name={me.name} className="h-8 w-8 text-xs" />
        </button>
      }
    >
      <div className="px-2.5 pb-2 pt-1.5">
        <p className="truncate text-sm font-bold text-ink">{me.name}</p>
        <p className="truncate text-xs text-muted">{me.email}</p>
      </div>
      <div className="border-t border-line pt-1.5">
        <Option onSelect={() => router.push('/settings')}>
          <Settings size={16} strokeWidth={1.5} /> Settings
        </Option>
        <Option
          onSelect={async () => {
            await signOut();
            router.replace('/login');
          }}
        >
          <LogOut size={16} strokeWidth={1.5} /> Log out
        </Option>
      </div>
    </Popover>
  );
}

export function Topbar() {
  const { openQuickAdd, setPaletteOpen } = useOverlays();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/90 pt-[var(--safe-top)] backdrop-blur">
      <div className="flex h-14 items-center gap-2 px-4 sm:px-6 lg:px-8">
        <Link href="/home" aria-label="TaskNiti home" className="md:hidden">
          <BrandLogo size="sm" />
        </Link>

        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          aria-label="Search or jump to"
          className="ml-auto hidden h-10 w-full max-w-md items-center gap-2.5 rounded-lg border border-line bg-surface px-3 text-sm text-muted transition-colors hover:border-line-control md:ml-0 md:flex"
        >
          <Search size={16} strokeWidth={1.5} />
          <span className="flex-1 text-left">Search tasks, spaces and people</span>
          <kbd className="hidden rounded border border-line bg-canvas-subtle px-1.5 py-0.5 font-sans text-[11px] font-semibold text-muted lg:inline">Ctrl K</kbd>
        </button>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <IconButton label="Search" className="md:hidden" onClick={() => setPaletteOpen(true)}>
            <Search size={19} strokeWidth={1.5} />
          </IconButton>
          <Button variant="primary" size="md" className="max-md:hidden" onClick={() => openQuickAdd()}>
            <Plus size={16} strokeWidth={2} /> <span>New task</span>
          </Button>
          <span className="hidden md:block">
            <BellButton />
          </span>
          <span className="md:hidden">
            <ThemeToggle />
          </span>
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
