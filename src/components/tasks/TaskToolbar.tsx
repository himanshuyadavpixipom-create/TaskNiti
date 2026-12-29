'use client';

import { ArrowDownUp, Filter, LayoutGrid, List, Search, X } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Popover, Option } from '@/components/ui/Popover';
import { useStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { isFiltered, type DueFilter, type SortKey, type TaskFilters } from '@/lib/filters';
import { ChipButton } from './pickers';

export type View = 'list' | 'board';

const DUE_LABEL: Record<DueFilter, string> = { all: 'Any date', overdue: 'Overdue', today: 'Due today', week: 'Next 7 days', none: 'No date' };
const SORT_LABEL: Record<SortKey, string> = { manual: 'Manual', due: 'Due date', priority: 'Priority', newest: 'Newest' };

export function ViewToggle({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  const items: Array<{ v: View; label: string; icon: typeof List }> = [
    { v: 'list', label: 'List', icon: List },
    { v: 'board', label: 'Board', icon: LayoutGrid },
  ];
  return (
    <div role="radiogroup" aria-label="View" className="inline-flex rounded-lg border border-line bg-canvas-subtle p-0.5">
      {items.map(({ v, label, icon: Icon }) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={view === v}
          onClick={() => onChange(v)}
          className={cn(
            'inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[13px] font-semibold transition-colors pointer-coarse:h-10',
            view === v ? 'bg-surface text-ink shadow-xs ring-1 ring-line' : 'text-muted hover:text-ink',
          )}
        >
          <Icon size={15} strokeWidth={1.75} /> {label}
        </button>
      ))}
    </div>
  );
}

export function TaskToolbar({
  filters,
  onChange,
  view,
  onView,
  hideAssignee,
}: {
  filters: TaskFilters;
  onChange: (f: TaskFilters) => void;
  view: View;
  onView: (v: View) => void;
  hideAssignee?: boolean;
}) {
  const { members, getMember, me } = useStore();
  const set = (patch: Partial<TaskFilters>) => onChange({ ...filters, ...patch });
  const assigneeLabel = filters.assignee === 'all' ? 'Anyone' : filters.assignee === 'me' ? 'Assigned to me' : filters.assignee === 'none' ? 'Unassigned' : getMember(filters.assignee)?.name ?? 'Anyone';

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-0 flex-1 basis-full sm:basis-60 sm:max-w-sm">
        <Search size={16} strokeWidth={1.5} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={filters.q}
          onChange={(e) => set({ q: e.target.value })}
          aria-label="Search tasks"
          placeholder="Search tasks"
          className="h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-ink placeholder:text-faint hover:border-line-control [&::-webkit-search-cancel-button]:appearance-none"
        />
      </div>

      {!hideAssignee && (
        <Popover
          triggerLabel={`Assignee filter: ${assigneeLabel}`}
          trigger={
            <ChipButton className="h-10 border-line bg-surface">
              <Filter size={14} strokeWidth={1.5} /> {assigneeLabel}
            </ChipButton>
          }
        >
          <div role="listbox" aria-label="Assignee filter">
            <Option selected={filters.assignee === 'all'} onSelect={() => set({ assignee: 'all' })}>Anyone</Option>
            <Option selected={filters.assignee === 'me'} onSelect={() => set({ assignee: 'me' })}>Assigned to me</Option>
            <Option selected={filters.assignee === 'none'} onSelect={() => set({ assignee: 'none' })}>Unassigned</Option>
            {members.filter((m) => m.id !== me.id && m.role !== 'client').map((m) => (
              <Option key={m.id} selected={filters.assignee === m.id} onSelect={() => set({ assignee: m.id })}>
                <Avatar name={m.name} /> {m.name}
              </Option>
            ))}
          </div>
        </Popover>
      )}

      <Popover
        triggerLabel={`Date filter: ${DUE_LABEL[filters.due]}`}
        trigger={
          <ChipButton className="h-10 border-line bg-surface">{DUE_LABEL[filters.due]}</ChipButton>
        }
      >
        <div role="listbox" aria-label="Date filter">
          {(Object.keys(DUE_LABEL) as DueFilter[]).map((d) => (
            <Option key={d} selected={filters.due === d} onSelect={() => set({ due: d })}>{DUE_LABEL[d]}</Option>
          ))}
        </div>
      </Popover>

      {view === 'list' && (
        <Popover
          triggerLabel={`Sort: ${SORT_LABEL[filters.sort]}`}
          trigger={
            <ChipButton className="h-10 border-line bg-surface">
              <ArrowDownUp size={14} strokeWidth={1.5} /> {SORT_LABEL[filters.sort]}
            </ChipButton>
          }
        >
          <div role="listbox" aria-label="Sort">
            {(Object.keys(SORT_LABEL) as SortKey[]).map((s) => (
              <Option key={s} selected={filters.sort === s} onSelect={() => set({ sort: s })}>{SORT_LABEL[s]}</Option>
            ))}
          </div>
        </Popover>
      )}

      {isFiltered(filters) && (
        <button type="button" onClick={() => onChange({ ...filters, q: '', assignee: 'all', due: 'all' })} className="inline-flex h-10 items-center gap-1.5 rounded-lg px-2 text-[13px] font-semibold text-accent hover:underline">
          <X size={14} strokeWidth={1.75} /> Clear filters
        </button>
      )}

      <div className="ml-auto">
        <ViewToggle view={view} onChange={onView} />
      </div>
    </div>
  );
}
