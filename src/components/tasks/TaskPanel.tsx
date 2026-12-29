'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { CheckCircle2, MessageSquare, Plus, RotateCcw, Send, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Button, IconButton } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Sheet } from '@/components/ui/Sheet';
import { useToast } from '@/components/ui/Toast';
import { useOverlays } from '@/components/shell/Overlays';
import { useStore } from '@/lib/store';
import { useTaskActions } from '@/lib/use-task-actions';
import { cn, relativeTime } from '@/lib/utils';
import type { Task } from '@/lib/types';
import { AssigneePicker, DuePicker, PriorityPicker, SpacePicker, StatusPicker } from './pickers';

function AutoTextarea({
  value,
  onChange,
  className,
  placeholder,
  label,
  onEnter,
}: {
  value: string;
  onChange: (v: string) => void;
  className?: string;
  placeholder?: string;
  label: string;
  onEnter?: () => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return (
    <textarea
      ref={ref}
      rows={1}
      aria-label={label}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (onEnter && e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          onEnter();
        }
      }}
      className={cn('block w-full resize-none overflow-hidden rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-ink outline-none transition-colors placeholder:text-faint hover:border-line focus:border-line-control focus:bg-surface', className)}
    />
  );
}

function PanelBody({ task }: { task: Task }) {
  const store = useStore();
  const { updateTask, toggleSubtask, addSubtask, removeSubtask, addComment, approve, requestChanges, getMember, isManager, members } = store;
  const { setStatus, remove } = useTaskActions();
  const { closeTask } = useOverlays();
  const toast = useToast();
  const [subtask, setSubtask] = useState('');
  const [comment, setComment] = useState('');
  const [changing, setChanging] = useState(false);
  const [reason, setReason] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const done = task.subtasks.filter((s) => s.done).length;
  const pct = task.subtasks.length ? Math.round((done / task.subtasks.length) * 100) : 0;

  const submitSubtask = () => {
    if (!subtask.trim()) return;
    addSubtask(task.id, subtask);
    setSubtask('');
  };
  const submitComment = () => {
    if (!comment.trim()) return;
    addComment(task.id, comment);
    setComment('');
  };

  return (
    <>
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 pt-3 sm:px-6">
        <SpacePicker value={task.spaceId} onChange={(spaceId) => updateTask(task.id, { spaceId })} />
        <div className="flex items-center gap-1">
          {isManager && (
            <IconButton label="Delete task" onClick={() => setConfirmDelete(true)}>
              <Trash2 size={18} strokeWidth={1.5} />
            </IconButton>
          )}
          <Dialog.Close asChild>
            <IconButton label="Close task">
              <X size={20} strokeWidth={1.5} />
            </IconButton>
          </Dialog.Close>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[calc(var(--safe-bottom)+24px)] pt-5 sm:px-6">
        <AutoTextarea
          label="Task title"
          value={task.title}
          onChange={(title) => updateTask(task.id, { title })}
          placeholder="Task title"
          onEnter={() => (document.activeElement as HTMLElement | null)?.blur()}
          className="-mx-2 text-xl font-extrabold leading-snug tracking-tight sm:text-2xl"
        />

        <div className="-mx-1 mt-3 flex flex-wrap items-center gap-x-1 gap-y-1">
          <StatusPicker value={task.status} onChange={(s) => setStatus(task, s)} bordered />
          <AssigneePicker value={task.assigneeId} onChange={(assigneeId) => updateTask(task.id, { assigneeId })} bordered />
          <DuePicker value={task.dueDate} done={task.status === 'done'} onChange={(dueDate) => updateTask(task.id, { dueDate })} bordered />
          <PriorityPicker value={task.priority} onChange={(priority) => updateTask(task.id, { priority })} bordered />
        </div>

        {task.status === 'review' && isManager && (
          <div className="mt-5 rounded-xl border border-warning-fg/25 bg-warning-bg p-4 text-warning-fg">
            <p className="text-sm font-bold">Waiting for your review</p>
            {!changing ? (
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  variant="primary"
                  onClick={() => {
                    approve(task.id);
                    toast.show('Task approved.');
                  }}
                >
                  <CheckCircle2 size={16} strokeWidth={1.75} /> Approve
                </Button>
                <Button variant="outline" onClick={() => setChanging(true)}>
                  <RotateCcw size={16} strokeWidth={1.5} /> Request changes
                </Button>
              </div>
            ) : (
              <div className="mt-3">
                <label htmlFor="reason" className="mb-1 block text-xs font-semibold">
                  What needs to change?
                </label>
                <textarea
                  id="reason"
                  autoFocus
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-line-control bg-surface p-3 text-ink"
                />
                <div className="mt-2 flex gap-2">
                  <Button
                    variant="primary"
                    disabled={!reason.trim()}
                    onClick={() => {
                      requestChanges(task.id, reason);
                      setChanging(false);
                      setReason('');
                      toast.show('Changes requested.', { tone: 'info' });
                    }}
                  >
                    Send request
                  </Button>
                  <Button variant="outline" onClick={() => setChanging(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        <section className="mt-5">
          <h3 className="mb-1 text-sm font-bold text-ink">Description</h3>
          <AutoTextarea
            label="Description"
            value={task.description}
            onChange={(description) => updateTask(task.id, { description })}
            placeholder="Add details, links or acceptance criteria"
            className="-mx-2 min-h-[72px] text-[15px] leading-relaxed text-body"
          />
        </section>

        <section className="mt-6">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-bold text-ink">Subtasks</h3>
            {task.subtasks.length > 0 && (
              <span className="text-xs font-semibold tabular-nums text-muted">
                {done} of {task.subtasks.length}
              </span>
            )}
          </div>
          {task.subtasks.length > 0 && (
            <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-surface-hover" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Subtask progress">
              <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${pct}%` }} />
            </div>
          )}
          <ul className="-mx-2">
            {task.subtasks.map((s) => (
              <li key={s.id} className="group flex items-center gap-1 rounded-lg px-2 hover:bg-surface-hover">
                <label className="flex min-h-10 flex-1 cursor-pointer items-center gap-3 py-1.5 pointer-coarse:min-h-12">
                  <input type="checkbox" checked={s.done} onChange={() => toggleSubtask(task.id, s.id)} className="peer sr-only" />
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 border-line-control text-transparent transition-colors peer-checked:border-transparent peer-checked:bg-primary peer-checked:text-primary-fg peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring">
                    <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 8.5 6.5 12 13 4.5" />
                    </svg>
                  </span>
                  <span className={cn('text-[15px]', s.done && 'text-muted line-through')}>{s.title}</span>
                </label>
                <IconButton label={`Remove subtask ${s.title}`} className="hover-only h-8 w-8 opacity-0 group-hover:opacity-100 focus-visible:opacity-100" onClick={() => removeSubtask(task.id, s.id)}>
                  <X size={15} strokeWidth={1.5} />
                </IconButton>
              </li>
            ))}
          </ul>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitSubtask();
            }}
            className="mt-1 flex items-center gap-2"
          >
            <Plus size={18} strokeWidth={1.5} className="ml-0.5 shrink-0 text-muted" aria-hidden="true" />
            <input
              value={subtask}
              onChange={(e) => setSubtask(e.target.value)}
              aria-label="Add a subtask"
              placeholder="Add a subtask"
              className="h-10 min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 text-ink outline-none placeholder:text-faint hover:border-line focus:border-line-control"
            />
          </form>
        </section>

        <section className="mt-7">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-ink">
            <MessageSquare size={16} strokeWidth={1.5} /> Comments
            {task.comments.length > 0 && <span className="text-xs font-semibold text-muted">{task.comments.length}</span>}
          </h3>
          <ul className="space-y-4">
            {task.comments.map((c) => {
              const author = getMember(c.authorId);
              return (
                <li key={c.id} className="flex gap-3">
                  <Avatar name={author?.name ?? 'Former member'} className="h-8 w-8 text-xs" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">
                      <span className="font-bold text-ink">{author?.name ?? 'Former member'}</span>
                      <span className="ml-2 text-xs text-muted">{relativeTime(c.createdAt)}</span>
                    </p>
                    <p className="mt-0.5 whitespace-pre-wrap text-[15px] text-body">{c.body}</p>
                  </div>
                </li>
              );
            })}
          </ul>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitComment();
            }}
            className="mt-4 flex items-end gap-2"
          >
            <Avatar name={store.me.name} className="mb-1 h-8 w-8 text-xs" />
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  submitComment();
                }
              }}
              rows={2}
              aria-label="Write a comment"
              placeholder="Write a comment"
              className="min-h-11 min-w-0 flex-1 resize-none rounded-xl border border-line-control bg-surface px-3 py-2 text-ink placeholder:text-faint"
            />
            <Button type="submit" variant="primary" disabled={!comment.trim()} aria-label="Post comment" size="icon" className="mb-0.5">
              <Send size={16} strokeWidth={1.75} />
            </Button>
          </form>
        </section>

        <p className="mt-8 text-xs text-muted">
          Created {relativeTime(task.createdAt)}
          {members.length ? '' : ''}
        </p>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete this task?"
        description="You can undo this right after from the message at the bottom."
        confirmLabel="Delete task"
        onConfirm={() => {
          closeTask();
          remove(task);
        }}
      />
    </>
  );
}

export function TaskPanel() {
  const { taskId, closeTask } = useOverlays();
  const { getTask, ready } = useStore();
  const task = taskId ? getTask(taskId) : undefined;
  const open = !!taskId && (!ready || !!task);

  // The task was deleted or the link is stale
  useEffect(() => {
    if (ready && taskId && !task) closeTask();
  }, [ready, taskId, task, closeTask]);

  return (
    <Sheet open={open && !!task} onOpenChange={(o) => !o && closeTask()} title={task?.title ?? 'Task'} variant="panel" hideTitle>
      {task && <PanelBody task={task} />}
    </Sheet>
  );
}
