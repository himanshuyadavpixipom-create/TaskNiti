'use server';

import { createHash, randomBytes } from 'crypto';
import { headers } from 'next/headers';
import { unstable_rethrow } from 'next/navigation';
import { after } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { user } from '@/db/schema';
import { scoped } from '@/db/scoped';
import { ActionError, requireMember } from '@/lib/access';
import { auth } from '@/lib/auth';
import { sendMail } from '@/lib/mail';
import { canChangeRole, canDeleteTask, canLeaveOwnerRole, canManageSpace, canManageTeam, canRemoveMember, canReview, resolveMove } from '@/lib/permissions';
import { allowRequest } from '@/lib/rate-limit';
import type { Role, Status } from '@/lib/types';
import { loadWorkspaceData } from '@/server/workspace-data';

type Ctx = Awaited<ReturnType<typeof requireMember>>;
export type ActionResult = { ok: true } | { ok: false; error: string };

const id = z.string().uuid();
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable();
const status = z.enum(['todo', 'in_progress', 'review', 'done']);
const priority = z.enum(['urgent', 'high', 'medium', 'low', 'none']);
const color = z.enum(['lime', 'mint', 'teal', 'info', 'warning', 'danger']);
const invitableRole = z.enum(['manager', 'member', 'client']);
const title = z.string().trim().min(1).max(300);

function deny(allowed: boolean) {
  if (!allowed) throw new ActionError('You do not have access to this action.');
}

/** Every action: signed in, right company, valid input. Errors never leak database details. */
async function run(minRole: Role, task: (ctx: Ctx) => Promise<void>): Promise<ActionResult> {
  try {
    await task(await requireMember(minRole));
    return { ok: true };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof ActionError) return { ok: false, error: error.message };
    if (error instanceof z.ZodError) return { ok: false, error: 'Check what you entered and try again.' };
    console.error(error);
    return { ok: false, error: 'Could not save. Your last change was undone.' };
  }
}

interface Alert {
  userId: string;
  taskId: string;
  type: string;
  title: string;
  body: string;
}

/** Emails go out after the response, so a slow mail service never holds up the action. */
function emailLater(ctx: Ctx, alerts: Alert[], pref: 'assigned' | 'review') {
  if (!alerts.length) return;
  after(async () => {
    try {
      const s = scoped(ctx.workspaceId);
      const [members, prefs] = await Promise.all([s.listMembers(), s.listPrefs(alerts.map((a) => a.userId))]);
      for (const alert of alerts) {
        const saved = prefs.find((p) => p.userId === alert.userId);
        if (saved && (!saved.email || !saved[pref])) continue;
        const member = members.find((m) => m.id === alert.userId);
        if (!member) continue;
        const url = `${process.env.APP_URL ?? ''}/home?task=${alert.taskId}`;
        await sendMail({ to: member.email, subject: alert.title, heading: alert.title, body: alert.body, action: { label: 'Open task', url } });
      }
    } catch (error) {
      console.error('Notification email failed', error);
    }
  });
}

async function requireVisibleTask(ctx: Ctx, taskId: string) {
  const s = scoped(ctx.workspaceId);
  const task = await s.getTask(taskId);
  if (!task) throw new ActionError('This task no longer exists.');
  if (ctx.role === 'client') deny((await s.listSharedProjectIds(ctx.user.id)).includes(task.projectId));
  return task;
}

async function requireAssignee(ctx: Ctx, assigneeId: string | null | undefined) {
  if (assigneeId) deny(await scoped(ctx.workspaceId).isActiveMember(assigneeId));
}

export async function refreshWorkspace() {
  return loadWorkspaceData(await requireMember());
}

const newTask = z.object({ id, spaceId: id, title, description: z.string().max(20000), status, priority, assigneeId: z.string().nullable(), dueDate: date, position: z.number() });

export async function createTask(input: z.input<typeof newTask>) {
  return run('member', async (ctx) => {
    const { spaceId, ...values } = newTask.parse(input);
    await requireAssignee(ctx, values.assigneeId);
    if (values.status === 'done') deny(canReview(ctx.role));
    const alerts: Alert[] = [];
    await db.transaction(async (tx) => {
      const s = scoped(ctx.workspaceId, tx);
      await s.createTask({ ...values, projectId: spaceId, closedAt: values.status === 'done' ? new Date() : null });
      if (values.assigneeId && values.assigneeId !== ctx.user.id) {
        alerts.push({ userId: values.assigneeId, taskId: values.id, type: 'assigned', title: 'Task assigned', body: `You were assigned "${values.title}".` });
      }
      await s.createNotifications(alerts);
    });
    emailLater(ctx, alerts, 'assigned');
  });
}

const taskPatch = z.object({ title, description: z.string().max(20000), priority, assigneeId: z.string().nullable(), dueDate: date, spaceId: id }).partial();

export async function updateTask(taskId: string, patch: z.input<typeof taskPatch>) {
  return run('member', async (ctx) => {
    const { spaceId, ...values } = taskPatch.parse(patch);
    const task = await requireVisibleTask(ctx, id.parse(taskId));
    await requireAssignee(ctx, values.assigneeId);
    const alerts: Alert[] = [];
    await db.transaction(async (tx) => {
      const s = scoped(ctx.workspaceId, tx);
      await s.updateTask(task.id, { ...values, ...(spaceId ? { projectId: spaceId } : {}) });
      if (values.assigneeId && values.assigneeId !== task.assigneeId && values.assigneeId !== ctx.user.id) {
        alerts.push({ userId: values.assigneeId, taskId: task.id, type: 'assigned', title: 'Task assigned', body: `You were assigned "${values.title ?? task.title}".` });
      }
      await s.createNotifications(alerts);
    });
    emailLater(ctx, alerts, 'assigned');
  });
}

export async function moveTask(input: { id: string; status: Status; position: number }) {
  return run('member', async (ctx) => {
    const parsed = z.object({ id, status, position: z.number() }).parse(input);
    const task = await requireVisibleTask(ctx, parsed.id);
    deny(resolveMove(ctx.role, task.status, parsed.status) === parsed.status);
    const alerts: Alert[] = [];
    await db.transaction(async (tx) => {
      const s = scoped(ctx.workspaceId, tx);
      await s.updateTask(task.id, { status: parsed.status, position: parsed.position, closedAt: parsed.status === 'done' ? (task.closedAt ?? new Date()) : null });
      if (parsed.status === 'review' && task.status !== 'review') {
        for (const m of await s.listMembers()) {
          if ((m.role === 'owner' || m.role === 'manager') && m.id !== ctx.user.id) {
            alerts.push({ userId: m.id, taskId: task.id, type: 'review_requested', title: 'Review requested', body: `"${task.title}" is ready for review.` });
          }
        }
      }
      await s.createNotifications(alerts);
    });
    emailLater(ctx, alerts, 'review');
  });
}

export async function deleteTask(taskId: string) {
  return run('member', async (ctx) => {
    deny(canDeleteTask(ctx.role));
    await scoped(ctx.workspaceId).deleteTask(id.parse(taskId));
  });
}

export async function restoreTask(taskId: string) {
  return run('member', async (ctx) => {
    deny(canDeleteTask(ctx.role));
    await scoped(ctx.workspaceId).restoreTask(id.parse(taskId));
  });
}

export async function createSubtask(input: { id: string; taskId: string; title: string; position: number }) {
  return run('member', async (ctx) => {
    const values = z.object({ id, taskId: id, title, position: z.number() }).parse(input);
    await requireVisibleTask(ctx, values.taskId);
    await scoped(ctx.workspaceId).createSubtask(values);
  });
}

export async function setSubtaskDone(subtaskId: string, done: boolean) {
  return run('member', async (ctx) => {
    await scoped(ctx.workspaceId).setSubtaskDone(id.parse(subtaskId), z.boolean().parse(done));
  });
}

export async function deleteSubtask(subtaskId: string) {
  return run('member', async (ctx) => {
    await scoped(ctx.workspaceId).deleteSubtask(id.parse(subtaskId));
  });
}

export async function addComment(input: { id: string; taskId: string; body: string }) {
  return run('client', async (ctx) => {
    const values = z.object({ id, taskId: id, body: z.string().trim().min(1).max(5000) }).parse(input);
    const task = await requireVisibleTask(ctx, values.taskId);
    const alerts: Alert[] = [];
    await db.transaction(async (tx) => {
      const s = scoped(ctx.workspaceId, tx);
      await s.createComment({ ...values, authorId: ctx.user.id });
      if (task.assigneeId && task.assigneeId !== ctx.user.id) {
        alerts.push({ userId: task.assigneeId, taskId: task.id, type: 'comment', title: 'New comment', body: `${ctx.user.name} commented on "${task.title}".` });
      }
      await s.createNotifications(alerts);
    });
  });
}

export async function approveTask(taskId: string) {
  return run('manager', async (ctx) => {
    deny(canReview(ctx.role));
    const task = await requireVisibleTask(ctx, id.parse(taskId));
    if (task.status !== 'review') throw new ActionError('This task is no longer in review.');
    const alerts: Alert[] = [];
    await db.transaction(async (tx) => {
      const s = scoped(ctx.workspaceId, tx);
      await s.updateTask(task.id, { status: 'done', closedAt: new Date() });
      if (task.assigneeId && task.assigneeId !== ctx.user.id) {
        alerts.push({ userId: task.assigneeId, taskId: task.id, type: 'approved', title: 'Task approved', body: `"${task.title}" was approved.` });
      }
      await s.createNotifications(alerts);
    });
    emailLater(ctx, alerts, 'review');
  });
}

export async function requestTaskChanges(input: { taskId: string; commentId: string; reason: string }) {
  return run('manager', async (ctx) => {
    const values = z.object({ taskId: id, commentId: id, reason: z.string().trim().min(1).max(5000) }).parse(input);
    const task = await requireVisibleTask(ctx, values.taskId);
    if (task.status !== 'review') throw new ActionError('This task is no longer in review.');
    const alerts: Alert[] = [];
    await db.transaction(async (tx) => {
      const s = scoped(ctx.workspaceId, tx);
      await s.updateTask(task.id, { status: 'in_progress', closedAt: null });
      await s.createComment({ id: values.commentId, taskId: task.id, authorId: ctx.user.id, body: `Changes requested: ${values.reason}` });
      if (task.assigneeId && task.assigneeId !== ctx.user.id) {
        alerts.push({ userId: task.assigneeId, taskId: task.id, type: 'changes_requested', title: 'Changes requested', body: `"${task.title}" needs changes.` });
      }
      await s.createNotifications(alerts);
    });
    emailLater(ctx, alerts, 'review');
  });
}

const spaceName = z.string().trim().min(1).max(120);

export async function createSpace(input: { id: string; name: string; color: string; description: string }) {
  return run('manager', async (ctx) => {
    deny(canManageSpace(ctx.role));
    const values = z.object({ id, name: spaceName, color, description: z.string().max(1000) }).parse(input);
    await scoped(ctx.workspaceId).createProject(values);
  });
}

export async function updateSpace(spaceId: string, patch: { name?: string; description?: string; color?: string; archived?: boolean }) {
  return run('manager', async (ctx) => {
    deny(canManageSpace(ctx.role));
    const values = z.object({ name: spaceName, description: z.string().max(1000), color, archived: z.boolean() }).partial().parse(patch);
    await scoped(ctx.workspaceId).updateProject(id.parse(spaceId), values);
  });
}

export async function deleteSpace(spaceId: string) {
  return run('manager', async (ctx) => {
    deny(canManageSpace(ctx.role));
    await scoped(ctx.workspaceId).deleteProject(id.parse(spaceId));
  });
}

export async function setSpaceShared(input: { spaceId: string; userId: string; shared: boolean }) {
  return run('manager', async (ctx) => {
    deny(canManageSpace(ctx.role));
    const values = z.object({ spaceId: id, userId: z.string().min(1), shared: z.boolean() }).parse(input);
    const s = scoped(ctx.workspaceId);
    deny(await s.isActiveMember(values.userId));
    if (values.shared) await s.shareProject(values.spaceId, values.userId);
    else await s.unshareProject(values.spaceId, values.userId);
  });
}

export async function inviteMember(input: { name: string; email: string; role: string; designation: string }) {
  return run('manager', async (ctx) => {
    deny(canManageTeam(ctx.role));
    const values = z.object({ name: z.string().trim().min(2).max(100), email: z.string().trim().toLowerCase().email(), role: invitableRole, designation: z.string().trim().max(100) }).parse(input);
    deny(values.role !== 'manager' || canChangeRole(ctx.role));
    if (!(await allowRequest(`invite:${ctx.workspaceId}`, 20, 3600))) throw new ActionError('Too many invites. Try again later.');
    const s = scoped(ctx.workspaceId);
    if ((await s.listMembers()).some((m) => m.email.toLowerCase() === values.email)) throw new ActionError('This person is already in your company.');
    const token = randomBytes(32).toString('base64url');
    await s.createInvitation({ ...values, tokenHash: createHash('sha256').update(token).digest('hex'), expiresAt: new Date(Date.now() + 7 * 86_400_000) });
    await sendMail({
      to: values.email,
      subject: `Join ${ctx.workspaceName} on TaskNiti`,
      heading: `${ctx.user.name} invited you to ${ctx.workspaceName}`,
      body: 'This link works for 7 days.',
      action: { label: 'Accept invite', url: `${process.env.APP_URL ?? ''}/accept-invite?token=${token}` },
    });
  });
}

export async function cancelInvite(inviteId: string) {
  return run('manager', async (ctx) => {
    deny(canManageTeam(ctx.role));
    await scoped(ctx.workspaceId).cancelInvitation(id.parse(inviteId));
  });
}

export async function approveRequest(membershipId: string) {
  return run('manager', async (ctx) => {
    deny(canManageTeam(ctx.role));
    await scoped(ctx.workspaceId).approveMember(id.parse(membershipId));
  });
}

export async function rejectRequest(membershipId: string) {
  return run('manager', async (ctx) => {
    deny(canManageTeam(ctx.role));
    await scoped(ctx.workspaceId).rejectMember(id.parse(membershipId));
  });
}

export async function setMemberRole(userId: string, role: string) {
  return run('owner', async (ctx) => {
    deny(canChangeRole(ctx.role));
    const next = invitableRole.parse(role);
    const s = scoped(ctx.workspaceId);
    const target = await s.getMembership(z.string().min(1).parse(userId));
    if (!target) throw new ActionError('This person is no longer in your company.');
    if (target.role === 'owner' && !canLeaveOwnerRole(await s.countOwners())) throw new ActionError('A company must keep one owner.');
    await s.setMemberRole(target.userId, next);
  });
}

export async function removeMember(userId: string) {
  return run('manager', async (ctx) => {
    const s = scoped(ctx.workspaceId);
    const target = await s.getMembership(z.string().min(1).parse(userId));
    if (!target) return;
    deny(canRemoveMember(ctx.role, target.role));
    if (target.userId === ctx.user.id) throw new ActionError('You cannot remove yourself.');
    if (target.role === 'owner' && !canLeaveOwnerRole(await s.countOwners())) throw new ActionError('A company must keep one owner.');
    await db.transaction((tx) => scoped(ctx.workspaceId, tx).removeMember(target.userId));
  });
}

export async function markNotificationsRead(ids?: string[]) {
  return run('client', async (ctx) => {
    await scoped(ctx.workspaceId).markNotificationsRead(ctx.user.id, ids ? z.array(id).parse(ids) : undefined);
  });
}

export async function saveNotificationPrefs(input: { email: boolean; assigned: boolean; review: boolean }) {
  return run('client', async (ctx) => {
    const values = z.object({ email: z.boolean(), assigned: z.boolean(), review: z.boolean() }).parse(input);
    await scoped(ctx.workspaceId).savePrefs({ ...values, userId: ctx.user.id });
  });
}

export async function updateProfile(input: { name: string; designation: string }) {
  return run('client', async (ctx) => {
    const values = z.object({ name: z.string().trim().min(2).max(100), designation: z.string().trim().max(100) }).parse(input);
    await db.update(user).set({ name: values.name }).where(eq(user.id, ctx.user.id));
    await scoped(ctx.workspaceId).setDesignation(ctx.user.id, values.designation);
  });
}

export async function changePassword(input: { current: string; next: string }) {
  return run('client', async () => {
    const values = z.object({ current: z.string().min(1).max(128), next: z.string().min(10).max(128) }).parse(input);
    try {
      await auth.api.changePassword({ body: { currentPassword: values.current, newPassword: values.next, revokeOtherSessions: true }, headers: await headers() });
    } catch {
      throw new ActionError('Your current password is not correct.');
    }
  });
}
