'use client';

/**
 * App data store. The server sends the company's data, every action updates the
 * screen at once and then saves through a Server Action. If a save fails, the
 * store reloads the truth from the server and shows an error.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import * as api from '@/server/actions/workspace';
import { canReview } from './permissions';
import type { Comment, Member, NotificationPrefs, Priority, Role, Space, SpaceColor, Status, Task, WorkspaceData } from './types';

const REFRESH_MS = 20_000;
const SAVE_DELAY_MS = 500;
const GAP = 1000;

export interface NewTaskInput {
  title: string;
  spaceId: string;
  status?: Status;
  priority?: Priority;
  assigneeId?: string | null;
  dueDate?: string | null;
  description?: string;
}

type TaskPatch = Partial<Pick<Task, 'title' | 'description' | 'priority' | 'assigneeId' | 'dueDate' | 'spaceId'>>;
type SpacePatch = Partial<Pick<Space, 'name' | 'description' | 'color' | 'archived'>>;

interface Store extends WorkspaceData {
  ready: boolean;
  isManager: boolean;
  getTask: (id: string) => Task | undefined;
  getMember: (id: string | null | undefined) => Member | undefined;
  getSpace: (id: string) => Space | undefined;
  addTask: (input: NewTaskInput) => Task;
  updateTask: (id: string, patch: TaskPatch) => void;
  deleteTask: (id: string) => Task | undefined;
  restoreTask: (task: Task) => void;
  moveTask: (id: string, status: Status, beforeId?: string | null) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  addSubtask: (taskId: string, title: string) => void;
  removeSubtask: (taskId: string, subtaskId: string) => void;
  addComment: (taskId: string, body: string) => void;
  approve: (taskId: string) => void;
  requestChanges: (taskId: string, reason: string) => void;
  addSpace: (name: string, color: SpaceColor, description?: string) => Space;
  updateSpace: (id: string, patch: SpacePatch) => void;
  deleteSpace: (id: string) => void;
  setSpaceShared: (spaceId: string, userId: string, shared: boolean) => void;
  inviteMember: (name: string, email: string, role: Role, designation: string) => Promise<boolean>;
  cancelInvite: (id: string) => void;
  approveRequest: (membershipId: string) => void;
  rejectRequest: (membershipId: string) => void;
  setMemberRole: (id: string, role: Role) => void;
  removeMember: (id: string) => void;
  markNotificationsRead: (ids?: string[]) => void;
  savePrefs: (prefs: NotificationPrefs) => void;
  reload: () => Promise<void>;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ initial, children }: { initial: WorkspaceData; children: React.ReactNode }) {
  const [data, setData] = useState(initial);
  const toast = useToast();
  const saving = useRef(0);
  const changes = useRef(0);
  const queued = useRef(new Map<string, { patch: TaskPatch; timer: ReturnType<typeof setTimeout> }>());

  const reload = useCallback(async () => {
    if (saving.current > 0 || queued.current.size > 0) return;
    const seen = changes.current;
    try {
      const fresh = await api.refreshWorkspace();
      if (seen === changes.current && saving.current === 0 && queued.current.size === 0) setData(fresh);
    } catch {
      /* offline: keep what is on screen and try again on the next tick */
    }
  }, []);

  const save = useCallback(
    async (task: () => Promise<api.ActionResult>) => {
      saving.current += 1;
      changes.current += 1;
      let error = '';
      try {
        const result = await task();
        if (!result.ok) error = result.error;
      } catch {
        error = 'Could not save. Check your connection.';
      }
      saving.current -= 1;
      if (error) {
        toast.show(error, { tone: 'error' });
        changes.current += 1;
      }
      await reload();
      return !error;
    },
    [reload, toast],
  );

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === 'visible') void reload();
    };
    const timer = setInterval(tick, REFRESH_MS);
    window.addEventListener('focus', tick);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', tick);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [reload]);

  const isManager = canReview(data.me.role);
  const myId = data.me.id;

  const patchTask = useCallback((taskId: string, fn: (t: Task) => Task) => {
    setData((d) => ({ ...d, tasks: d.tasks.map((t) => (t.id === taskId ? fn(t) : t)) }));
  }, []);

  const addTask = useCallback<Store['addTask']>(
    (input) => {
      const status = input.status ?? 'todo';
      const column = data.tasks.filter((t) => t.spaceId === input.spaceId && t.status === status);
      const task: Task = {
        id: crypto.randomUUID(),
        spaceId: input.spaceId,
        title: input.title.trim(),
        description: input.description ?? '',
        status,
        priority: input.priority ?? 'none',
        assigneeId: input.assigneeId ?? null,
        dueDate: input.dueDate ?? null,
        position: Math.min(GAP * 2, ...column.map((t) => t.position)) - GAP,
        subtasks: [],
        comments: [],
        createdAt: new Date().toISOString(),
        closedAt: null,
      };
      setData((d) => ({ ...d, tasks: [task, ...d.tasks] }));
      void save(() =>
        api.createTask({ id: task.id, spaceId: task.spaceId, title: task.title, description: task.description, status: task.status, priority: task.priority, assigneeId: task.assigneeId, dueDate: task.dueDate, position: task.position }),
      );
      return task;
    },
    [data.tasks, save],
  );

  // Title and description fire on every keystroke, so edits are grouped before saving.
  const updateTask = useCallback<Store['updateTask']>(
    (id, patch) => {
      changes.current += 1;
      patchTask(id, (t) => ({ ...t, ...patch }));
      const entry = queued.current.get(id);
      if (entry) clearTimeout(entry.timer);
      const merged = { ...entry?.patch, ...patch };
      const timer = setTimeout(() => {
        queued.current.delete(id);
        void save(() => api.updateTask(id, merged));
      }, SAVE_DELAY_MS);
      queued.current.set(id, { patch: merged, timer });
    },
    [patchTask, save],
  );

  const deleteTask = useCallback<Store['deleteTask']>(
    (id) => {
      const removed = data.tasks.find((t) => t.id === id);
      setData((d) => ({ ...d, tasks: d.tasks.filter((t) => t.id !== id) }));
      void save(() => api.deleteTask(id));
      return removed;
    },
    [data.tasks, save],
  );

  const restoreTask = useCallback<Store['restoreTask']>(
    (task) => {
      setData((d) => (d.tasks.some((t) => t.id === task.id) ? d : { ...d, tasks: [task, ...d.tasks] }));
      void save(() => api.restoreTask(task.id));
    },
    [save],
  );

  const moveTask = useCallback<Store['moveTask']>(
    (id, status, beforeId) => {
      const task = data.tasks.find((t) => t.id === id);
      if (!task) return;
      const column = data.tasks.filter((t) => t.id !== id && t.status === status && t.spaceId === task.spaceId).sort((a, b) => a.position - b.position);
      const index = beforeId ? column.findIndex((t) => t.id === beforeId) : -1;
      const next = index === -1 ? undefined : column[index];
      const prev = index === -1 ? column[column.length - 1] : column[index - 1];
      const position = prev && next ? (prev.position + next.position) / 2 : prev ? prev.position + GAP : next ? next.position - GAP : GAP;
      const closedAt = status === 'done' ? (task.closedAt ?? new Date().toISOString()) : null;
      setData((d) => ({ ...d, tasks: d.tasks.map((t) => (t.id === id ? { ...t, status, position, closedAt } : t)).sort((a, b) => a.position - b.position) }));
      void save(() => api.moveTask({ id, status, position }));
    },
    [data.tasks, save],
  );

  const toggleSubtask = useCallback<Store['toggleSubtask']>(
    (taskId, subtaskId) => {
      const done = !data.tasks.find((t) => t.id === taskId)?.subtasks.find((s) => s.id === subtaskId)?.done;
      patchTask(taskId, (t) => ({ ...t, subtasks: t.subtasks.map((s) => (s.id === subtaskId ? { ...s, done } : s)) }));
      void save(() => api.setSubtaskDone(subtaskId, done));
    },
    [data.tasks, patchTask, save],
  );

  const addSubtask = useCallback<Store['addSubtask']>(
    (taskId, title) => {
      const subtask = { id: crypto.randomUUID(), title: title.trim(), done: false };
      const position = ((data.tasks.find((t) => t.id === taskId)?.subtasks.length ?? 0) + 1) * GAP;
      patchTask(taskId, (t) => ({ ...t, subtasks: [...t.subtasks, subtask] }));
      void save(() => api.createSubtask({ id: subtask.id, taskId, title: subtask.title, position }));
    },
    [data.tasks, patchTask, save],
  );

  const removeSubtask = useCallback<Store['removeSubtask']>(
    (taskId, subtaskId) => {
      patchTask(taskId, (t) => ({ ...t, subtasks: t.subtasks.filter((s) => s.id !== subtaskId) }));
      void save(() => api.deleteSubtask(subtaskId));
    },
    [patchTask, save],
  );

  const addComment = useCallback<Store['addComment']>(
    (taskId, body) => {
      const comment: Comment = { id: crypto.randomUUID(), authorId: myId, body: body.trim(), createdAt: new Date().toISOString() };
      patchTask(taskId, (t) => ({ ...t, comments: [...t.comments, comment] }));
      void save(() => api.addComment({ id: comment.id, taskId, body: comment.body }));
    },
    [myId, patchTask, save],
  );

  const approve = useCallback<Store['approve']>(
    (taskId) => {
      patchTask(taskId, (t) => ({ ...t, status: 'done', closedAt: new Date().toISOString() }));
      void save(() => api.approveTask(taskId));
    },
    [patchTask, save],
  );

  const requestChanges = useCallback<Store['requestChanges']>(
    (taskId, reason) => {
      const comment: Comment = { id: crypto.randomUUID(), authorId: myId, body: `Changes requested: ${reason.trim()}`, createdAt: new Date().toISOString() };
      patchTask(taskId, (t) => ({ ...t, status: 'in_progress', closedAt: null, comments: [...t.comments, comment] }));
      void save(() => api.requestTaskChanges({ taskId, commentId: comment.id, reason }));
    },
    [myId, patchTask, save],
  );

  const addSpace = useCallback<Store['addSpace']>(
    (name, color, description = '') => {
      const space: Space = { id: crypto.randomUUID(), name: name.trim(), description, color, archived: false, sharedWith: [] };
      setData((d) => ({ ...d, spaces: [...d.spaces, space] }));
      void save(() => api.createSpace({ id: space.id, name: space.name, color, description }));
      return space;
    },
    [save],
  );

  const updateSpace = useCallback<Store['updateSpace']>(
    (id, patch) => {
      setData((d) => ({ ...d, spaces: d.spaces.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
      void save(() => api.updateSpace(id, patch));
    },
    [save],
  );

  const deleteSpace = useCallback<Store['deleteSpace']>(
    (id) => {
      setData((d) => ({ ...d, spaces: d.spaces.filter((s) => s.id !== id), tasks: d.tasks.filter((t) => t.spaceId !== id) }));
      void save(() => api.deleteSpace(id));
    },
    [save],
  );

  const setSpaceShared = useCallback<Store['setSpaceShared']>(
    (spaceId, userId, shared) => {
      setData((d) => ({
        ...d,
        spaces: d.spaces.map((s) => (s.id === spaceId ? { ...s, sharedWith: shared ? [...s.sharedWith, userId] : s.sharedWith.filter((u) => u !== userId) } : s)),
      }));
      void save(() => api.setSpaceShared({ spaceId, userId, shared }));
    },
    [save],
  );

  const inviteMember = useCallback<Store['inviteMember']>((name, email, role, designation) => save(() => api.inviteMember({ name, email, role, designation })), [save]);

  const cancelInvite = useCallback<Store['cancelInvite']>(
    (id) => {
      setData((d) => ({ ...d, invites: d.invites.filter((i) => i.id !== id) }));
      void save(() => api.cancelInvite(id));
    },
    [save],
  );

  const approveRequest = useCallback<Store['approveRequest']>(
    (membershipId) => {
      setData((d) => ({ ...d, requests: d.requests.filter((r) => r.membershipId !== membershipId) }));
      void save(() => api.approveRequest(membershipId));
    },
    [save],
  );

  const rejectRequest = useCallback<Store['rejectRequest']>(
    (membershipId) => {
      setData((d) => ({ ...d, requests: d.requests.filter((r) => r.membershipId !== membershipId) }));
      void save(() => api.rejectRequest(membershipId));
    },
    [save],
  );

  const setMemberRole = useCallback<Store['setMemberRole']>(
    (id, role) => {
      setData((d) => ({ ...d, members: d.members.map((m) => (m.id === id ? { ...m, role } : m)) }));
      void save(() => api.setMemberRole(id, role));
    },
    [save],
  );

  const removeMember = useCallback<Store['removeMember']>(
    (id) => {
      setData((d) => ({
        ...d,
        members: d.members.filter((m) => m.id !== id),
        tasks: d.tasks.map((t) => (t.assigneeId === id ? { ...t, assigneeId: null } : t)),
      }));
      void save(() => api.removeMember(id));
    },
    [save],
  );

  const markNotificationsRead = useCallback<Store['markNotificationsRead']>(
    (ids) => {
      setData((d) => ({ ...d, notifications: d.notifications.map((n) => (!ids || ids.includes(n.id) ? { ...n, read: true } : n)) }));
      void save(() => api.markNotificationsRead(ids));
    },
    [save],
  );

  const savePrefs = useCallback<Store['savePrefs']>(
    (prefs) => {
      setData((d) => ({ ...d, prefs }));
      void save(() => api.saveNotificationPrefs(prefs));
    },
    [save],
  );

  const value = useMemo<Store>(
    () => ({
      ...data,
      ready: true,
      isManager,
      getTask: (id) => data.tasks.find((t) => t.id === id),
      getMember: (id) => (id ? data.members.find((m) => m.id === id) : undefined),
      getSpace: (id) => data.spaces.find((s) => s.id === id),
      addTask,
      updateTask,
      deleteTask,
      restoreTask,
      moveTask,
      toggleSubtask,
      addSubtask,
      removeSubtask,
      addComment,
      approve,
      requestChanges,
      addSpace,
      updateSpace,
      deleteSpace,
      setSpaceShared,
      inviteMember,
      cancelInvite,
      approveRequest,
      rejectRequest,
      setMemberRole,
      removeMember,
      markNotificationsRead,
      savePrefs,
      reload,
    }),
    [data, isManager, addTask, updateTask, deleteTask, restoreTask, moveTask, toggleSubtask, addSubtask, removeSubtask, addComment, approve, requestChanges, addSpace, updateSpace, deleteSpace, setSpaceShared, inviteMember, cancelInvite, approveRequest, rejectRequest, setMemberRole, removeMember, markNotificationsRead, savePrefs, reload],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
}
