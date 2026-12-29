'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { Command } from 'cmdk';
import { useRouter } from 'next/navigation';
import { BarChart3, CheckSquare, Home, Inbox, Moon, Plus, Settings, ShieldCheck, Users, FolderKanban } from 'lucide-react';
import { useStore } from '@/lib/store';
import { cn, SPACE_COLORS } from '@/lib/utils';
import { StatusIcon } from '@/components/tasks/parts';
import { useOverlays } from './Overlays';

const itemCls =
  'flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-body data-[selected=true]:bg-surface-hover data-[selected=true]:text-ink pointer-coarse:py-3.5';
const headingCls = '[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:text-muted';

export function CommandPalette() {
  const { paletteOpen, setPaletteOpen, openTask, openQuickAdd, setNewSpaceOpen } = useOverlays();
  const { tasks, spaces, members, isManager } = useStore();
  const router = useRouter();

  const go = (href: string) => {
    setPaletteOpen(false);
    router.push(href);
  };
  const toggleTheme = () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('taskniti_theme', next);
    } catch {
      /* ignore */
    }
    setPaletteOpen(false);
  };

  return (
    <Dialog.Root open={paletteOpen} onOpenChange={setPaletteOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[80] animate-fade-in bg-teal-950/55" />
        <Dialog.Content
          className="fixed left-1/2 top-[max(var(--safe-top),12px)] z-[80] w-[calc(100vw-24px)] max-w-xl -translate-x-1/2 animate-pop overflow-hidden rounded-2xl border border-line bg-surface shadow-lg focus:outline-none sm:top-[12vh]"
          aria-describedby={undefined}
        >
          <Dialog.Title className="sr-only">Search and commands</Dialog.Title>
          <Command label="Search and commands" loop>
            <div className="border-b border-line">
              <Command.Input
                autoFocus
                placeholder="Search tasks, spaces, people or type a command"
                className="h-14 w-full bg-transparent px-5 text-base text-ink outline-none placeholder:text-faint"
              />
            </div>
            <Command.List className={cn('max-h-[min(60dvh,420px)] overflow-y-auto p-2', headingCls)}>
              <Command.Empty className="px-4 py-10 text-center text-sm text-muted">No results. Try a different word.</Command.Empty>

              <Command.Group heading="Actions">
                <Command.Item className={itemCls} onSelect={() => { setPaletteOpen(false); openQuickAdd(); }}>
                  <Plus size={17} strokeWidth={1.5} /> Create task
                  <span className="ml-auto text-xs text-muted">C</span>
                </Command.Item>
                {isManager && (
                  <Command.Item className={itemCls} onSelect={() => { setPaletteOpen(false); setNewSpaceOpen(true); }}>
                    <FolderKanban size={17} strokeWidth={1.5} /> Create space
                  </Command.Item>
                )}
                <Command.Item className={itemCls} onSelect={toggleTheme} keywords={['dark', 'light', 'theme']}>
                  <Moon size={17} strokeWidth={1.5} /> Switch theme
                </Command.Item>
              </Command.Group>

              <Command.Group heading="Go to">
                {[
                  { href: '/home', label: 'Home', icon: Home },
                  { href: '/tasks', label: 'My tasks', icon: CheckSquare },
                  { href: '/inbox', label: 'Inbox', icon: Inbox },
                  ...(isManager ? [{ href: '/review', label: 'Needs review', icon: ShieldCheck }] : []),
                  { href: '/team', label: 'Team', icon: Users },
                  { href: '/reports', label: 'Reports', icon: BarChart3 },
                  { href: '/settings', label: 'Settings', icon: Settings },
                ].map(({ href, label, icon: Icon }) => (
                  <Command.Item key={href} className={itemCls} onSelect={() => go(href)}>
                    <Icon size={17} strokeWidth={1.5} /> {label}
                  </Command.Item>
                ))}
              </Command.Group>

              <Command.Group heading="Spaces">
                {spaces.map((s) => (
                  <Command.Item key={s.id} className={itemCls} value={`space ${s.name}`} onSelect={() => go(`/spaces/${s.id}`)}>
                    <span className={cn('h-2.5 w-2.5 rounded-full', SPACE_COLORS[s.color])} /> {s.name}
                  </Command.Item>
                ))}
              </Command.Group>

              <Command.Group heading="Tasks">
                {tasks.slice(0, 60).map((t) => (
                  <Command.Item
                    key={t.id}
                    className={itemCls}
                    value={`task ${t.title} ${t.id}`}
                    onSelect={() => {
                      setPaletteOpen(false);
                      openTask(t.id);
                    }}
                  >
                    <StatusIcon status={t.status} />
                    <span className="min-w-0 flex-1 truncate">{t.title}</span>
                  </Command.Item>
                ))}
              </Command.Group>

              <Command.Group heading="People">
                {members.map((m) => (
                  <Command.Item key={m.id} className={itemCls} value={`person ${m.name} ${m.designation}`} onSelect={() => go('/team')}>
                    <Users size={17} strokeWidth={1.5} /> {m.name}
                    <span className="ml-auto text-xs text-muted">{m.designation}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            </Command.List>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
