'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { Sheet } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { useOverlays } from '@/components/shell/Overlays';
import { useStore } from '@/lib/store';
import type { Priority } from '@/lib/types';
import { AssigneePicker, DuePicker, PriorityPicker, SpacePicker } from './pickers';

function Form({ onClose, defaults }: { onClose: () => void; defaults: { spaceId?: string; status?: import('@/lib/types').Status; assigneeId?: string | null } }) {
  const { spaces, addTask, me } = useStore();
  const { openTask } = useOverlays();
  const toast = useToast();
  const pathname = usePathname();
  const routeSpace = pathname.startsWith('/spaces/') ? pathname.split('/')[2] : undefined;
  const [title, setTitle] = useState('');
  const [spaceId, setSpaceId] = useState(defaults.spaceId ?? routeSpace ?? spaces[0]?.id ?? '');
  const [assigneeId, setAssigneeId] = useState<string | null>(defaults.assigneeId ?? (pathname === '/tasks' ? me.id : null));
  const [priority, setPriority] = useState<Priority>('none');
  const [dueDate, setDueDate] = useState<string | null>(null);

  const canSave = title.trim().length > 0 && !!spaceId;
  const submit = () => {
    if (!canSave) return;
    const task = addTask({ title, spaceId, assigneeId, priority, dueDate, status: defaults.status ?? 'todo' });
    toast.show('Task created.', { action: { label: 'Open', onClick: () => openTask(task.id) } });
    onClose();
  };

  if (!spaces.length) {
    return <p className="px-5 py-6 text-sm text-body">Create a space first, then add tasks to it.</p>;
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="px-5 pt-4">
        <label htmlFor="qa-title" className="sr-only">
          Task title
        </label>
        <input
          id="qa-title"
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What needs to be done?"
          autoComplete="off"
          className="h-12 w-full rounded-lg bg-transparent text-lg font-bold text-ink outline-none placeholder:font-medium placeholder:text-faint"
        />
      </div>
      <div className="flex flex-wrap items-center gap-1 px-4 pb-4 pt-1">
        <SpacePicker value={spaceId} onChange={setSpaceId} bordered />
        <AssigneePicker value={assigneeId} onChange={setAssigneeId} bordered />
        <PriorityPicker value={priority} onChange={setPriority} bordered />
        <DuePicker value={dueDate} onChange={setDueDate} bordered />
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-line px-5 py-3">
        <span className="hidden text-xs text-muted sm:block">Press Enter to create</span>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={!canSave}>
            Create task
          </Button>
        </div>
      </div>
    </form>
  );
}

export function QuickAdd() {
  const { quickAdd, closeQuickAdd } = useOverlays();
  return (
    <Sheet open={!!quickAdd} onOpenChange={(o) => !o && closeQuickAdd()} title="New task" className="max-w-xl" hideTitle>
      {quickAdd && <Form onClose={closeQuickAdd} defaults={quickAdd} />}
    </Sheet>
  );
}
