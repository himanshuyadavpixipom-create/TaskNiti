'use client';

import { Check, Plus } from 'lucide-react';
import { forwardRef } from 'react';
import { Popover, Option, usePopoverClose } from '@/components/ui/Popover';
import { Avatar } from '@/components/ui/Avatar';
import { cn, addDaysISO, dueInfo, PRIORITY_META, PRIORITY_ORDER, SPACE_COLORS, STATUS_META, STATUS_ORDER, todayISO } from '@/lib/utils';
import type { Priority, Status, Task } from '@/lib/types';
import { useStore } from '@/lib/store';
import { DueLabel, NoAssigneeIcon, PriorityLabel, StatusChip, StatusIcon } from './parts';

const chipBase =
  'inline-flex h-8 items-center gap-2 rounded-lg border border-transparent px-2 text-[13px] font-medium text-body transition-colors hover:border-line hover:bg-surface-hover pointer-coarse:h-10';

export const ChipButton = forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(function ChipButton(
  { className, ...props },
  ref,
) {
  return <button ref={ref} type="button" className={cn(chipBase, className)} {...props} />;
});

export function StatusPicker({ value, onChange, bordered }: { value: Status; onChange: (s: Status) => void; bordered?: boolean }) {
  return (
    <Popover
      triggerLabel={`Status: ${STATUS_META[value].label}`}
      trigger={
        <ChipButton className={cn(bordered && 'border-line bg-surface')}>
          <StatusIcon status={value} />
          {STATUS_META[value].label}
        </ChipButton>
      }
    >
      <div role="listbox" aria-label="Status">
        {STATUS_ORDER.map((s) => (
          <Option key={s} selected={s === value} onSelect={() => onChange(s)}>
            <StatusIcon status={s} />
            <span className="flex-1">{STATUS_META[s].label}</span>
            {s === value && <Check size={16} strokeWidth={1.5} />}
          </Option>
        ))}
      </div>
    </Popover>
  );
}

export function PriorityPicker({ value, onChange, bordered }: { value: Priority; onChange: (p: Priority) => void; bordered?: boolean }) {
  return (
    <Popover
      triggerLabel={`Priority: ${PRIORITY_META[value].label}`}
      trigger={
        <ChipButton className={cn(bordered && 'border-line bg-surface')}>
          <PriorityLabel priority={value} />
        </ChipButton>
      }
    >
      <div role="listbox" aria-label="Priority">
        {PRIORITY_ORDER.map((p) => (
          <Option key={p} selected={p === value} onSelect={() => onChange(p)}>
            <PriorityLabel priority={p} className="flex-1" />
            {p === value && <Check size={16} strokeWidth={1.5} />}
          </Option>
        ))}
      </div>
    </Popover>
  );
}

export function AssigneePicker({
  value,
  onChange,
  bordered,
  compact,
}: {
  value: string | null;
  onChange: (id: string | null) => void;
  bordered?: boolean;
  compact?: boolean;
}) {
  const { members, getMember } = useStore();
  const current = getMember(value);
  return (
    <Popover
      triggerLabel={`Assignee: ${current?.name ?? 'Unassigned'}`}
      trigger={
        <ChipButton className={cn(bordered && 'border-line bg-surface', compact && 'px-1')}>
          {current ? <Avatar name={current.name} /> : <NoAssigneeIcon />}
          {!compact && <span className="max-w-[140px] truncate">{current?.name ?? 'Unassigned'}</span>}
        </ChipButton>
      }
    >
      <div role="listbox" aria-label="Assignee">
        <Option selected={!value} onSelect={() => onChange(null)}>
          <NoAssigneeIcon />
          <span className="flex-1">Unassigned</span>
          {!value && <Check size={16} strokeWidth={1.5} />}
        </Option>
        {members
          .filter((m) => m.role !== 'client')
          .map((m) => (
            <Option key={m.id} selected={m.id === value} onSelect={() => onChange(m.id)}>
              <Avatar name={m.name} />
              <span className="min-w-0 flex-1">
                <span className="block truncate">{m.name}</span>
                <span className="block truncate text-xs font-normal text-muted">{m.designation}</span>
              </span>
              {m.id === value && <Check size={16} strokeWidth={1.5} />}
            </Option>
          ))}
      </div>
    </Popover>
  );
}

function DueBody({ value, onChange }: { value: string | null; onChange: (d: string | null) => void }) {
  const close = usePopoverClose();
  const shortcuts: Array<{ label: string; date: string }> = [
    { label: 'Today', date: todayISO() },
    { label: 'Tomorrow', date: addDaysISO(1) },
    { label: 'Next week', date: addDaysISO(7) },
  ];
  return (
    <div>
      {shortcuts.map((s) => (
        <Option key={s.label} selected={value === s.date} onSelect={() => onChange(s.date)}>
          <span className="flex-1">{s.label}</span>
          <span className="text-xs text-muted">{dueInfo(s.date).label === s.label ? '' : dueInfo(s.date).label}</span>
        </Option>
      ))}
      <div className="px-2.5 pb-1.5 pt-2">
        <label className="mb-1 block text-xs font-semibold text-muted" htmlFor="due-input">
          Pick a date
        </label>
        <input
          id="due-input"
          type="date"
          value={value ?? ''}
          onChange={(e) => {
            onChange(e.target.value || null);
            if (e.target.value) close();
          }}
          className="h-10 w-full rounded-lg border border-line-control bg-surface px-3 text-ink"
        />
      </div>
      {value && (
        <Option onSelect={() => onChange(null)} className="text-muted">
          Clear date
        </Option>
      )}
    </div>
  );
}

export function DuePicker({ value, onChange, done, bordered }: { value: string | null; onChange: (d: string | null) => void; done?: boolean; bordered?: boolean }) {
  return (
    <Popover
      triggerLabel={`Due date: ${dueInfo(value, done).label}`}
      trigger={
        <ChipButton className={cn(bordered && 'border-line bg-surface')}>
          <DueLabel date={value} done={done} />
        </ChipButton>
      }
    >
      <DueBody value={value} onChange={onChange} />
    </Popover>
  );
}

export function SpacePicker({ value, onChange, bordered }: { value: string; onChange: (id: string) => void; bordered?: boolean }) {
  const { spaces, getSpace } = useStore();
  const current = getSpace(value);
  return (
    <Popover
      triggerLabel={`Space: ${current?.name ?? 'None'}`}
      trigger={
        <ChipButton className={cn(bordered && 'border-line bg-surface')}>
          <span className={cn('h-2.5 w-2.5 rounded-full', current ? SPACE_COLORS[current.color] : 'bg-line')} />
          <span className="max-w-[160px] truncate">{current?.name ?? 'Choose space'}</span>
        </ChipButton>
      }
    >
      <div role="listbox" aria-label="Space">
        {spaces.map((s) => (
          <Option key={s.id} selected={s.id === value} onSelect={() => onChange(s.id)}>
            <span className={cn('h-2.5 w-2.5 rounded-full', SPACE_COLORS[s.color])} />
            <span className="flex-1 truncate">{s.name}</span>
            {s.id === value && <Check size={16} strokeWidth={1.5} />}
          </Option>
        ))}
      </div>
    </Popover>
  );
}

export { StatusChip, Plus };
export type { Task };
