import 'dotenv/config';
import { configureTestDatabase } from '@/lib/test-database';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

type Role = 'owner' | 'manager' | 'member' | 'client';

const session = vi.hoisted(() => ({ role: 'member' as Role, workspaceId: '', userId: '' }));

vi.mock('next/server', async (original) => ({ ...(await original<object>()), after: () => undefined }));
vi.mock('next/headers', () => ({ headers: async () => new Headers(), cookies: async () => ({ get: () => undefined }) }));
vi.mock('@/lib/auth', () => ({ auth: { api: {} } }));
vi.mock('@/lib/access', async () => {
  const { hasRole } = await import('@/lib/permissions');
  class ActionError extends Error {}
  return {
    ActionError,
    requireMember: async (minRole: Role = 'client') => {
      if (!hasRole(session.role, minRole)) throw new ActionError('You do not have access to this action.');
      return { workspaceId: session.workspaceId, workspaceName: 'Test', role: session.role, user: { id: session.userId, name: 'Tester' } };
    },
  };
});

describe.skipIf(!configureTestDatabase())('server actions enforce the rules', () => {
  const stamp = crypto.randomUUID();
  const ownerId = `test-owner-${stamp}`;
  const memberId = `test-member-${stamp}`;
  const clientId = `test-client-${stamp}`;
  let actions: typeof import('./workspace');
  let data: typeof import('@/server/workspace-data');
  let helpers: typeof import('@/db/scoped');
  let cleanup: () => Promise<void>;
  let workspaceId: string;
  let otherWorkspaceId: string;
  let projectId: string;
  let hiddenProjectId: string;
  let taskId: string;

  const as = (role: Role, userId: string) => {
    session.role = role;
    session.userId = userId;
  };

  beforeAll(async () => {
    actions = await import('./workspace');
    data = await import('@/server/workspace-data');
    helpers = await import('@/db/scoped');
    const { db, pool } = await import('@/db');
    const { memberships, user, workspaces } = await import('@/db/schema');
    const { inArray } = await import('drizzle-orm');
    const [a, b] = await db
      .insert(workspaces)
      .values([
        { name: 'Rules A', slug: `rules-a-${stamp}` },
        { name: 'Rules B', slug: `rules-b-${stamp}` },
      ])
      .returning();
    workspaceId = a.id;
    otherWorkspaceId = b.id;
    session.workspaceId = workspaceId;
    await db.insert(user).values([ownerId, memberId, clientId].map((id) => ({ id, name: id, email: `${id}@example.test` })));
    await db.insert(memberships).values([
      { workspaceId, userId: ownerId, role: 'owner' },
      { workspaceId, userId: memberId, role: 'member' },
      { workspaceId, userId: clientId, role: 'client' },
    ]);
    const s = helpers.scoped(workspaceId);
    projectId = (await s.createProject({ name: 'Shared' })).id;
    hiddenProjectId = (await s.createProject({ name: 'Hidden' })).id;
    await s.shareProject(projectId, clientId);
    cleanup = async () => {
      await db.delete(workspaces).where(inArray(workspaces.id, [a.id, b.id]));
      await db.delete(user).where(inArray(user.id, [ownerId, memberId, clientId]));
      await pool.end();
    };
  });

  beforeEach(async () => {
    session.workspaceId = workspaceId;
    as('owner', ownerId);
    taskId = crypto.randomUUID();
    await helpers.scoped(workspaceId).createTask({ id: taskId, projectId, title: 'Rule task', status: 'in_progress', assigneeId: memberId });
  });

  afterAll(() => cleanup?.());

  const statusOf = async (id: string) => (await helpers.scoped(workspaceId).getTask(id))?.status;

  it('stops a member marking a task done', async () => {
    as('member', memberId);
    expect((await actions.moveTask({ id: taskId, status: 'done', position: 1 })).ok).toBe(false);
    expect(await statusOf(taskId)).toBe('in_progress');
  });

  it('lets a member send to review and notifies the owner', async () => {
    as('member', memberId);
    expect((await actions.moveTask({ id: taskId, status: 'review', position: 1 })).ok).toBe(true);
    const inbox = await helpers.scoped(workspaceId).listNotifications(ownerId);
    expect(inbox.some((n) => n.taskId === taskId && n.type === 'review_requested')).toBe(true);
  });

  it('stops a member reopening a done task', async () => {
    await actions.moveTask({ id: taskId, status: 'done', position: 1 });
    as('member', memberId);
    expect((await actions.moveTask({ id: taskId, status: 'todo', position: 1 })).ok).toBe(false);
    expect(await statusOf(taskId)).toBe('done');
  });

  it('allows only managers to approve, and only from review', async () => {
    as('member', memberId);
    await actions.moveTask({ id: taskId, status: 'review', position: 1 });
    expect((await actions.approveTask(taskId)).ok).toBe(false);
    as('owner', ownerId);
    expect((await actions.approveTask(taskId)).ok).toBe(true);
    expect(await statusOf(taskId)).toBe('done');
    expect((await actions.approveTask(taskId)).ok).toBe(false);
  });

  it('request changes needs a reason, returns the task and tells the assignee', async () => {
    await actions.moveTask({ id: taskId, status: 'review', position: 1 });
    const commentId = crypto.randomUUID();
    expect((await actions.requestTaskChanges({ taskId, commentId, reason: '  ' })).ok).toBe(false);
    expect((await actions.requestTaskChanges({ taskId, commentId, reason: 'Fix the title' })).ok).toBe(true);
    expect(await statusOf(taskId)).toBe('in_progress');
    const inbox = await helpers.scoped(workspaceId).listNotifications(memberId);
    expect(inbox.some((n) => n.taskId === taskId && n.type === 'changes_requested')).toBe(true);
  });

  it('stops a member deleting a task, and undo works for a manager', async () => {
    as('member', memberId);
    expect((await actions.deleteTask(taskId)).ok).toBe(false);
    as('owner', ownerId);
    await actions.deleteTask(taskId);
    expect(await statusOf(taskId)).toBeUndefined();
    await actions.restoreTask(taskId);
    expect(await statusOf(taskId)).toBe('in_progress');
  });

  it('stops a member managing spaces or the team', async () => {
    as('member', memberId);
    expect((await actions.createSpace({ id: crypto.randomUUID(), name: 'Nope', color: 'lime', description: '' })).ok).toBe(false);
    expect((await actions.deleteSpace(projectId)).ok).toBe(false);
    expect((await actions.removeMember(clientId)).ok).toBe(false);
    expect((await actions.setMemberRole(clientId, 'manager')).ok).toBe(false);
  });

  it('stops a manager changing roles or inviting a manager', async () => {
    as('manager', ownerId);
    expect((await actions.setMemberRole(memberId, 'manager')).ok).toBe(false);
    expect((await actions.inviteMember({ name: 'New Person', email: `${stamp}@example.test`, role: 'manager', designation: '' })).ok).toBe(false);
  });

  it('keeps the last owner', async () => {
    expect((await actions.setMemberRole(ownerId, 'member')).ok).toBe(false);
    as('manager', memberId);
    expect((await actions.removeMember(ownerId)).ok).toBe(false);
  });

  it('never lets a company touch another company task', async () => {
    session.workspaceId = otherWorkspaceId;
    expect((await actions.updateTask(taskId, { title: 'Hacked' })).ok).toBe(false);
    expect((await actions.moveTask({ id: taskId, status: 'done', position: 1 })).ok).toBe(false);
    expect((await actions.addComment({ id: crypto.randomUUID(), taskId, body: 'Hacked' })).ok).toBe(false);
    session.workspaceId = workspaceId;
    expect((await helpers.scoped(workspaceId).getTask(taskId))?.title).toBe('Rule task');
  });

  it('refuses an assignee from outside the company', async () => {
    expect((await actions.updateTask(taskId, { assigneeId: 'someone-else' })).ok).toBe(false);
  });

  it('shows a client only shared spaces, and blocks comments elsewhere', async () => {
    const s = helpers.scoped(workspaceId);
    const hiddenTask = crypto.randomUUID();
    await s.createTask({ id: hiddenTask, projectId: hiddenProjectId, title: 'Hidden task' });
    const view = await data.loadWorkspaceData({ workspaceId, workspaceName: 'Test', role: 'client', user: { id: clientId } } as Parameters<typeof data.loadWorkspaceData>[0]);
    expect(view.spaces.map((x) => x.id)).toEqual([projectId]);
    expect(view.tasks.some((t) => t.id === hiddenTask)).toBe(false);
    as('client', clientId);
    expect((await actions.addComment({ id: crypto.randomUUID(), taskId: hiddenTask, body: 'Peek' })).ok).toBe(false);
    expect((await actions.addComment({ id: crypto.randomUUID(), taskId, body: 'Looks good' })).ok).toBe(true);
    expect((await actions.moveTask({ id: taskId, status: 'review', position: 1 })).ok).toBe(false);
  });
});
