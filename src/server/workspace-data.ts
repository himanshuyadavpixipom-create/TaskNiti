import { scoped } from '@/db/scoped';
import type { requireMember } from '@/lib/access';
import type { WorkspaceData } from '@/lib/types';

type Member = Awaited<ReturnType<typeof requireMember>>;

/** Everything the app screens need. A client sees only the spaces shared with them. */
export async function loadWorkspaceData(ctx: Member): Promise<WorkspaceData> {
  const s = scoped(ctx.workspaceId);
  const manager = ctx.role === 'owner' || ctx.role === 'manager';
  const [members, allProjects, allTasks, subtasks, comments, notifications, prefs, shared, spaceMembers, requests, invites] = await Promise.all([
    s.listMembers(),
    s.listProjects(),
    s.listTasks(),
    s.listSubtasks(),
    s.listComments(),
    s.listNotifications(ctx.user.id),
    s.getPrefs(ctx.user.id),
    ctx.role === 'client' ? s.listSharedProjectIds(ctx.user.id) : Promise.resolve([]),
    manager ? s.listSpaceMembers() : Promise.resolve([]),
    manager ? s.listMembers('pending') : Promise.resolve([]),
    manager ? s.listOpenInvites() : Promise.resolve([]),
  ]);

  const projects = ctx.role === 'client' ? allProjects.filter((p) => shared.includes(p.id)) : allProjects;
  const visible = new Set(projects.map((p) => p.id));
  const tasks = allTasks.filter((t) => visible.has(t.projectId));
  const me = members.find((m) => m.id === ctx.user.id);
  if (!me) throw new Error('Membership not found.');

  return {
    workspaceName: ctx.workspaceName,
    me: { id: me.id, name: me.name, email: me.email, role: me.role, designation: me.designation },
    members: members.map((m) => ({ id: m.id, name: m.name, email: m.email, role: m.role, designation: m.designation })),
    spaces: projects.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      color: p.color,
      archived: p.archived,
      sharedWith: spaceMembers.filter((x) => x.projectId === p.id).map((x) => x.userId),
    })),
    tasks: tasks.map((t) => ({
      id: t.id,
      spaceId: t.projectId,
      title: t.title,
      description: t.description,
      status: t.status,
      priority: t.priority,
      assigneeId: t.assigneeId,
      dueDate: t.dueDate,
      position: t.position,
      subtasks: subtasks.filter((x) => x.taskId === t.id).map((x) => ({ id: x.id, title: x.title, done: x.completed })),
      comments: comments.filter((x) => x.taskId === t.id).map((x) => ({ id: x.id, authorId: x.authorId, body: x.body, createdAt: x.createdAt.toISOString() })),
      createdAt: t.createdAt.toISOString(),
      closedAt: t.closedAt?.toISOString() ?? null,
    })),
    notifications: notifications.map((n) => ({ id: n.id, userId: n.userId, taskId: n.taskId, title: n.title, body: n.body, createdAt: n.createdAt.toISOString(), read: !!n.readAt })),
    prefs: { email: prefs?.email ?? true, assigned: prefs?.assigned ?? true, review: prefs?.review ?? true },
    requests: requests.map((r) => ({ membershipId: r.membershipId, name: r.name, email: r.email, createdAt: r.createdAt.toISOString() })),
    invites: invites.map((i) => ({ id: i.id, name: i.name, email: i.email, role: i.role })),
  };
}
