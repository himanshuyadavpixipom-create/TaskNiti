'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { MoreHorizontal, Pencil, Share2, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button, IconButton } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Page, PageHeader } from '@/components/ui/PageHeader';
import { Option, Popover } from '@/components/ui/Popover';
import { Sheet } from '@/components/ui/Sheet';
import { useToast } from '@/components/ui/Toast';
import { TaskViews } from '@/components/tasks/TaskViews';
import { useStore } from '@/lib/store';
import { cn, SPACE_COLORS } from '@/lib/utils';
import { Gate } from './Gate';

export function SpaceView({ id }: { id: string }) {
  return (
    <Gate>
      <Inner id={id} />
    </Gate>
  );
}

function Inner({ id }: { id: string }) {
  const { getSpace, tasks, members, isManager, updateSpace, deleteSpace, setSpaceShared } = useStore();
  const clients = members.filter((m) => m.role === 'client');
  const router = useRouter();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const [editing, setEditing] = useState(false);
  const space = getSpace(id);
  const spaceTasks = useMemo(() => tasks.filter((t) => t.spaceId === id), [tasks, id]);
  const [name, setName] = useState(space?.name ?? '');

  if (!space) {
    return (
      <Page>
        <EmptyState
          icon={<Trash2 size={22} strokeWidth={1.5} />}
          title="This space no longer exists"
          hint="It may have been deleted."
          action={
            <Link href="/home" className="inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-fg hover:bg-primary-hover">
              Go to home
            </Link>
          }
        />
      </Page>
    );
  }

  const done = spaceTasks.filter((t) => t.status === 'done').length;
  const pct = spaceTasks.length ? Math.round((done / spaceTasks.length) * 100) : 0;

  return (
    <Page wide>
      <PageHeader
        leading={<span className={cn('h-4 w-4 shrink-0 rounded-full', SPACE_COLORS[space.color])} aria-hidden="true" />}
        title={space.name}
        subtitle={space.description || `${spaceTasks.length} tasks, ${pct}% done`}
        actions={
          <>
            {isManager && clients.length > 0 && (
              <Popover
                align="end"
                className="w-64"
                triggerLabel="Share space"
                trigger={
                  <Button>
                    <Share2 size={16} strokeWidth={1.5} /> Share
                  </Button>
                }
              >
                {clients.map((c) => (
                  <Option key={c.id} selected={space.sharedWith.includes(c.id)} onSelect={() => setSpaceShared(id, c.id, !space.sharedWith.includes(c.id))}>
                    {c.name}
                  </Option>
                ))}
              </Popover>
            )}
            {isManager && (
              <Popover
                align="end"
                className="w-52"
                triggerLabel="Space options"
                trigger={
                  <IconButton label="Space options" variant="outline">
                    <MoreHorizontal size={18} strokeWidth={1.5} />
                  </IconButton>
                }
              >
                <Option onSelect={() => { setName(space.name); setEditing(true); }}>
                  <Pencil size={16} strokeWidth={1.5} /> Rename space
                </Option>
                <Option onSelect={() => setConfirm(true)} className="text-danger-fg">
                  <Trash2 size={16} strokeWidth={1.5} /> Delete space
                </Option>
              </Popover>
            )}
          </>
        }
      />

      {spaceTasks.length > 0 && (
        <div className="mt-4 flex items-center gap-3">
          <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-surface-hover" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Space progress">
            <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${pct}%` }} />
          </div>
          <span className="whitespace-nowrap text-sm font-semibold tabular-nums text-muted">
            {done}/{spaceTasks.length} done
          </span>
        </div>
      )}

      <div className="mt-5">
        <TaskViews key={id} tasks={spaceTasks} storageKey={`space`} spaceId={id} />
      </div>

      <Sheet open={editing} onOpenChange={setEditing} title="Rename space">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) updateSpace(id, { name: name.trim() });
            setEditing(false);
          }}
          className="px-5 py-4"
        >
          <label htmlFor="rename" className="mb-1 block text-sm font-semibold text-ink">
            Space name
          </label>
          <input id="rename" autoFocus value={name} onChange={(e) => setName(e.target.value)} className="h-11 w-full rounded-lg border border-line-control bg-surface px-3 text-ink" />
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditing(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={!name.trim()}>
              Save changes
            </Button>
          </div>
        </form>
      </Sheet>

      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Delete this space?"
        description={`This also deletes its ${spaceTasks.length} tasks. This can't be undone.`}
        confirmLabel="Delete space"
        onConfirm={() => {
          deleteSpace(id);
          toast.show('Space deleted.', { tone: 'info' });
          router.push('/home');
        }}
      />
    </Page>
  );
}
