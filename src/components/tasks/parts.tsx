'use client';

import { Check, Flag, CalendarDays, CircleDashed } from 'lucide-react';
import { cn, dueInfo, PRIORITY_META, STATUS_META, type DueTone } from '@/lib/utils';
import type { Priority, Status } from '@/lib/types';

/** Round status control. Done = lime fill with a teal check (the brand's hero shape). */
export function StatusIcon({ status, className }: { status: Status; className?: string }) {
  const size = 'h-5 w-5';
  if (status === 'done') {
    return (
      <span className={cn(size, 'inline-flex shrink-0 items-center justify-center rounded-full bg-primary text-primary-fg', className)}>
        <Check size={13} strokeWidth={3} className="animate-[check-pop_240ms_ease-out]" />
      </span>
    );
  }
  const ring = status === 'review' ? 'border-review' : status === 'in_progress' ? 'border-progress' : 'border-line-control';
  return (
    <span className={cn(size, 'relative inline-flex shrink-0 rounded-full border-2', ring, className)}>
      {status === 'in_progress' && <span className="absolute inset-[3px] rounded-full bg-progress [clip-path:inset(0_50%_0_0)]" />}
      {status === 'review' && <span className="absolute inset-[3px] rounded-full bg-review" />}
    </span>
  );
}

export function StatusChip({ status, className }: { status: Status; className?: string }) {
  const m = STATUS_META[status];
  return (
    <span className={cn('inline-flex h-7 items-center gap-2 rounded-full px-2.5 text-xs font-semibold', m.chip, className)}>
      <span className={cn('h-2 w-2 rounded-full', m.dot)} />
      {m.label}
    </span>
  );
}

export function PriorityLabel({ priority, className, showNone = true }: { priority: Priority; className?: string; showNone?: boolean }) {
  const m = PRIORITY_META[priority];
  if (priority === 'none' && !showNone) return null;
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-[13px] font-semibold', m.text, className)}>
      <Flag size={14} strokeWidth={1.75} fill={priority === 'none' ? 'none' : 'currentColor'} />
      {m.label}
    </span>
  );
}

const DUE_TONE: Record<DueTone, string> = {
  overdue: 'text-danger-fg',
  today: 'text-warning-fg',
  soon: 'text-body',
  later: 'text-muted',
  none: 'text-muted',
};

export function DueLabel({ date, done, className }: { date: string | null; done?: boolean; className?: string }) {
  const { label, tone } = dueInfo(date, done);
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-medium', DUE_TONE[tone], className)}>
      <CalendarDays size={14} strokeWidth={1.5} />
      {label}
      {tone === 'overdue' && <span className="sr-only">(overdue)</span>}
    </span>
  );
}

export function NoAssigneeIcon({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex h-7 w-7 items-center justify-center rounded-full border border-dashed border-line-control text-muted', className)}>
      <CircleDashed size={14} strokeWidth={1.5} />
    </span>
  );
}
