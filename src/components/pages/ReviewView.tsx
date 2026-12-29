'use client';

import { CheckCircle2, RotateCcw, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Page, PageHeader } from '@/components/ui/PageHeader';
import { Sheet } from '@/components/ui/Sheet';
import { useToast } from '@/components/ui/Toast';
import { useOverlays } from '@/components/shell/Overlays';
import { DueLabel, PriorityLabel } from '@/components/tasks/parts';
import { useStore } from '@/lib/store';
import { cn, SPACE_COLORS } from '@/lib/utils';
import type { Task } from '@/lib/types';
import { Gate } from './Gate';

export function ReviewView() {
  return (
    <Gate>
      <Inner />
    </Gate>
  );
}

function Inner() {
  const { tasks, isManager, approve, requestChanges, getMember, getSpace } = useStore();
  const { openTask } = useOverlays();
  const toast = useToast();
  const [target, setTarget] = useState<Task | null>(null);
  const [reason, setReason] = useState('');
  const queue = tasks.filter((t) => t.status === 'review');

  if (!isManager) {
    return (
      <Page>
        <EmptyState icon={<ShieldCheck size={22} strokeWidth={1.5} />} title="Only managers can review tasks" hint="Ask a manager to approve your work." />
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader title="Needs review" subtitle={queue.length ? `${queue.length} ${queue.length === 1 ? 'task is' : 'tasks are'} waiting for you` : 'Nothing is waiting for you'} />
      {queue.length === 0 ? (
        <EmptyState className="mt-6 rounded-xl border border-line bg-surface" icon={<CheckCircle2 size={22} strokeWidth={1.5} />} title="Review queue is empty" hint="When a teammate sends work for review, it shows up here." />
      ) : (
        <ul className="mt-5 grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {queue.map((t) => {
            const who = getMember(t.assigneeId);
            const space = getSpace(t.spaceId);
            return (
              <li key={t.id} className="flex flex-col rounded-xl border border-line bg-surface p-4 shadow-xs">
                <button type="button" onClick={() => openTask(t.id)} className="text-left text-base font-bold leading-snug text-ink hover:underline">
                  {t.title}
                </button>
                {space && (
                  <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                    <span className={cn('h-2 w-2 rounded-full', SPACE_COLORS[space.color])} /> {space.name}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <span className="inline-flex items-center gap-2 text-sm text-body">
                    {who && <Avatar name={who.name} />} {who?.name ?? 'Unassigned'}
                  </span>
                  <DueLabel date={t.dueDate} />
                  <PriorityLabel priority={t.priority} showNone={false} />
                </div>
                <div className="mt-4 flex gap-2 pt-1">
                  <Button
                    variant="primary"
                    className="flex-1"
                    onClick={() => {
                      approve(t.id);
                      toast.show('Task approved.');
                    }}
                  >
                    <CheckCircle2 size={16} strokeWidth={1.75} /> Approve
                  </Button>
                  <Button className="flex-1" onClick={() => { setTarget(t); setReason(''); }}>
                    <RotateCcw size={16} strokeWidth={1.5} /> Request changes
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Sheet open={!!target} onOpenChange={(o) => !o && setTarget(null)} title="Request changes" description={target?.title}>
        <form
          className="px-5 py-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!target || !reason.trim()) return;
            requestChanges(target.id, reason);
            toast.show('Changes requested.', { tone: 'info' });
            setTarget(null);
          }}
        >
          <label htmlFor="why" className="mb-1 block text-sm font-semibold text-ink">
            What needs to change?
          </label>
          <textarea id="why" autoFocus rows={4} value={reason} onChange={(e) => setReason(e.target.value)} className="w-full rounded-lg border border-line-control bg-surface p-3 text-ink" />
          <div className="mt-4 flex justify-end gap-2">
            <Button onClick={() => setTarget(null)}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={!reason.trim()}>
              Send request
            </Button>
          </div>
        </form>
      </Sheet>
    </Page>
  );
}
