'use client';

import { Paperclip, ListChecks, MessageSquare } from 'lucide-react';
import { useOverlays } from '@/components/shell/Overlays';
import { Avatar } from '@/components/ui/Avatar';
import { useStore } from '@/lib/store';
import { useTaskActions } from '@/lib/use-task-actions';
import { cn, SPACE_COLORS } from '@/lib/utils';
import type { Task } from '@/lib/types';
import { AssigneePicker, DuePicker, PriorityPicker } from './pickers';
import { DueLabel, NoAssigneeIcon, PriorityLabel, StatusIcon } from './parts';

export function SubtaskBadge({ task }: { task: Task }) {
  if (!task.subtasks.length) return null;
  const done = task.subtasks.filter((s) => s.done).length;
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold tabular-nums text-muted">
      <ListChecks size={14} strokeWidth={1.5} />
      {done}/{task.subtasks.length}
    </span>
  );
}

export function CommentBadge({ task }: { task: Task }) {
  if (!task.comments.length) return null;
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold tabular-nums text-muted">
      <MessageSquare size={14} strokeWidth={1.5} />
      {task.comments.length}
    </span>
  );
}

export function TaskRow({ task, showSpace }: { task: Task; showSpace?: boolean }) {
  const { getSpace, getMember, updateTask } = useStore();
  const { openTask } = useOverlays();
  const { toggleDone } = useTaskActions();
  const space = getSpace(task.spaceId);
  const assignee = getMember(task.assigneeId);
  const done = task.status === 'done';

  return (
    <div className="group relative flex items-start gap-3 border-b border-line px-3 py-3 transition-colors last:border-b-0 hover:bg-surface-hover sm:px-4 md:items-center md:py-2">
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={done ? `Reopen ${task.title}` : `Complete ${task.title}`}
        onClick={() => toggleDone(task)}
        className="relative z-10 -m-2 mt-0 flex h-9 w-9 shrink-0 items-center justify-center rounded-full pointer-coarse:h-11 pointer-coarse:w-11 md:mt-0"
      >
        <StatusIcon status={task.status} />
      </button>

      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={() => openTask(task.id)}
          className={cn(
            'block max-w-full truncate text-left text-[15px] font-semibold text-ink before:absolute before:inset-0 before:content-[""] focus-visible:outline-offset-[-2px]',
            done && 'text-muted line-through decoration-1',
          )}
        >
          {task.title}
        </button>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 md:hidden">
          <DueLabel date={task.dueDate} done={done} />
          <PriorityLabel priority={task.priority} showNone={false} />
          <SubtaskBadge task={task} />
          {showSpace && space && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
              <span className={cn('h-2 w-2 rounded-full', SPACE_COLORS[space.color])} />
              {space.name}
            </span>
          )}
        </div>
      </div>

      {/* Desktop and tablet columns */}
      <div className="relative z-10 hidden items-center gap-1 md:flex">
        {showSpace && space && (
          <span className="mr-2 hidden max-w-[150px] items-center gap-1.5 truncate text-xs font-medium text-muted xl:inline-flex">
            <span className={cn('h-2 w-2 shrink-0 rounded-full', SPACE_COLORS[space.color])} />
            <span className="truncate">{space.name}</span>
          </span>
        )}
        <span className="mr-1 flex w-12 justify-end gap-2">
          <CommentBadge task={task} />
          <SubtaskBadge task={task} />
        </span>
        <span className="hidden w-[118px] lg:block">
          <PriorityPicker value={task.priority} onChange={(priority) => updateTask(task.id, { priority })} />
        </span>
        <span className="w-[112px]">
          <DuePicker value={task.dueDate} done={done} onChange={(dueDate) => updateTask(task.id, { dueDate })} />
        </span>
        <AssigneePicker compact value={task.assigneeId} onChange={(assigneeId) => updateTask(task.id, { assigneeId })} />
      </div>

      <span className="md:hidden">{assignee ? <Avatar name={assignee.name} /> : <NoAssigneeIcon />}</span>
    </div>
  );
}

export { Paperclip };
