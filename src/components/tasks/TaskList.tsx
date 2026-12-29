'use client';

import { ChevronDown, Plus, SearchX } from 'lucide-react';
import { useState } from 'react';
import { useOverlays } from '@/components/shell/Overlays';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn, STATUS_META, STATUS_ORDER } from '@/lib/utils';
import type { Task } from '@/lib/types';
import { StatusIcon } from './parts';
import { TaskRow } from './TaskRow';

export function TaskList({ tasks, spaceId, showSpace, filtered, hideEmptyGroups = true }: { tasks: Task[]; spaceId?: string; showSpace?: boolean; filtered?: boolean; hideEmptyGroups?: boolean }) {
  const { openQuickAdd } = useOverlays();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({ done: true });

  if (!tasks.length) {
    return (
      <EmptyState
        icon={<SearchX size={22} strokeWidth={1.5} />}
        title={filtered ? 'No tasks match these filters' : 'No tasks yet'}
        hint={filtered ? 'Clear a filter or try a different word.' : 'Create the first task to get this space moving.'}
        action={
          !filtered && (
            <button type="button" onClick={() => openQuickAdd({ spaceId })} className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-fg hover:bg-primary-hover">
              <Plus size={16} strokeWidth={2} /> Create task
            </button>
          )
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      {STATUS_ORDER.map((status) => {
        const group = tasks.filter((t) => t.status === status);
        if (!group.length && hideEmptyGroups) return null;
        const isCollapsed = collapsed[status] && group.length > 0;
        return (
          <section key={status} aria-label={STATUS_META[status].label} className="overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
            <header className="flex items-center gap-2 border-b border-line bg-canvas-subtle px-3 py-2 sm:px-4">
              <button
                type="button"
                aria-expanded={!isCollapsed}
                onClick={() => setCollapsed((c) => ({ ...c, [status]: !c[status] }))}
                className="flex min-h-9 flex-1 items-center gap-2.5 text-left pointer-coarse:min-h-11"
              >
                <ChevronDown size={16} strokeWidth={1.75} className={cn('text-muted transition-transform', isCollapsed && '-rotate-90')} />
                <StatusIcon status={status} />
                <span className="text-sm font-bold text-ink">{STATUS_META[status].label}</span>
                <span className="rounded-full bg-surface-hover px-2 text-xs font-bold tabular-nums leading-5 text-muted">{group.length}</span>
              </button>
              <button
                type="button"
                aria-label={`Add task to ${STATUS_META[status].label}`}
                title="Add task"
                onClick={() => openQuickAdd({ spaceId, status })}
                className="flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-surface-hover hover:text-ink pointer-coarse:h-10 pointer-coarse:w-10"
              >
                <Plus size={16} strokeWidth={1.75} />
              </button>
            </header>
            {!isCollapsed && (
              <div>
                {group.length ? (
                  group.map((t) => <TaskRow key={t.id} task={t} showSpace={showSpace} />)
                ) : (
                  <p className="px-4 py-4 text-sm text-muted">Nothing here yet.</p>
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
