'use client';

import { useCallback } from 'react';
import type { Priority, Status, Task } from './types';
import { resolveMove } from './permissions';
import { useStore } from './store';
import { useToast } from '@/components/ui/Toast';

/** Task actions with the permission rules and user feedback in one place. */
export function useTaskActions() {
  const store = useStore();
  const toast = useToast();
  const { me, updateTask, moveTask, deleteTask, restoreTask } = store;

  const move = useCallback(
    (task: Task, status: Status, beforeId?: string | null) => {
      const target = resolveMove(me.role, task.status, status);
      if (!target) {
        toast.show('Only a manager can make this change.', { tone: 'error' });
        return;
      }
      if (target !== status) {
        moveTask(task.id, target, null);
        toast.show('Sent for review. A manager will approve it.', { tone: 'info' });
        return;
      }
      moveTask(task.id, status, beforeId);
      if (status === 'done' && task.status !== 'done') toast.show('Task completed.');
    },
    [me.role, moveTask, toast],
  );

  const setStatus = useCallback(
    (task: Task, status: Status) => {
      if (status !== task.status) move(task, status);
    },
    [move],
  );

  const toggleDone = useCallback(
    (task: Task) => setStatus(task, task.status === 'done' ? 'todo' : 'done'),
    [setStatus],
  );

  const setPriority = useCallback((task: Task, priority: Priority) => updateTask(task.id, { priority }), [updateTask]);

  const remove = useCallback(
    (task: Task) => {
      const removed = deleteTask(task.id) ?? task;
      toast.show('Task deleted.', { action: { label: 'Undo', onClick: () => restoreTask(removed) } });
    },
    [deleteTask, restoreTask, toast],
  );

  return { move, setStatus, toggleDone, setPriority, remove };
}
