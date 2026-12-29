import { and, asc, desc, eq, gt, inArray, isNull, sql } from 'drizzle-orm';
import { db } from './index';
import { comments, invitations, memberships, notificationPrefs, notifications, projects, spaceMembers, subtasks, tasks, user } from './schema';

type NewProject = Omit<typeof projects.$inferInsert, 'workspaceId'>;
type NewTask = Omit<typeof tasks.$inferInsert, 'workspaceId'>;
type NewComment = Omit<typeof comments.$inferInsert, 'workspaceId'>;
type NewSubtask = Omit<typeof subtasks.$inferInsert, 'workspaceId'>;
type NewNotification = Omit<typeof notifications.$inferInsert, 'workspaceId'>;
type NewInvitation = Omit<typeof invitations.$inferInsert, 'workspaceId'>;
type NewPrefs = Omit<typeof notificationPrefs.$inferInsert, 'workspaceId'>;
type ProjectPatch = Partial<Omit<NewProject, 'id'>>;
type TaskPatch = Partial<Omit<NewTask, 'id'>>;
type Role = (typeof memberships.$inferSelect)['role'];
type Connection = Pick<typeof db, 'select' | 'insert' | 'update' | 'delete'>;

/**
 * The only door to business tables. Every query filters on workspaceId, and the
 * composite foreign keys stop a row from pointing at another company's data.
 * Pass a transaction as `conn` to group several writes.
 */
export function scoped(workspaceId: string, conn: Connection = db) {
  const inWorkspace = eq(tasks.workspaceId, workspaceId);
  const notDeleted = isNull(tasks.deletedAt);

  return {
    listMembers: (status: 'active' | 'pending' = 'active') =>
      conn
        .select({ id: user.id, name: user.name, email: user.email, role: memberships.role, designation: memberships.designation, membershipId: memberships.id, createdAt: memberships.createdAt })
        .from(memberships)
        .innerJoin(user, eq(user.id, memberships.userId))
        .where(and(eq(memberships.workspaceId, workspaceId), eq(memberships.status, status)))
        .orderBy(asc(user.name)),
    isActiveMember: async (userId: string) => {
      const [row] = await conn
        .select({ id: memberships.id })
        .from(memberships)
        .where(and(eq(memberships.workspaceId, workspaceId), eq(memberships.userId, userId), eq(memberships.status, 'active')));
      return !!row;
    },
    getMembership: async (userId: string) => {
      const [row] = await conn.select().from(memberships).where(and(eq(memberships.workspaceId, workspaceId), eq(memberships.userId, userId)));
      return row;
    },
    countOwners: async () => {
      const [row] = await conn
        .select({ n: sql<number>`count(*)::int` })
        .from(memberships)
        .where(and(eq(memberships.workspaceId, workspaceId), eq(memberships.role, 'owner'), eq(memberships.status, 'active')));
      return row.n;
    },
    setMemberRole: (userId: string, role: Role) => conn.update(memberships).set({ role }).where(and(eq(memberships.workspaceId, workspaceId), eq(memberships.userId, userId))),
    setDesignation: (userId: string, designation: string) => conn.update(memberships).set({ designation }).where(and(eq(memberships.workspaceId, workspaceId), eq(memberships.userId, userId))),
    approveMember: async (membershipId: string) => {
      const rows = await conn
        .update(memberships)
        .set({ status: 'active' })
        .where(and(eq(memberships.workspaceId, workspaceId), eq(memberships.id, membershipId), eq(memberships.status, 'pending')))
        .returning({ id: memberships.id });
      return rows.length > 0;
    },
    rejectMember: (membershipId: string) =>
      conn.delete(memberships).where(and(eq(memberships.workspaceId, workspaceId), eq(memberships.id, membershipId), eq(memberships.status, 'pending'))),
    removeMember: async (userId: string) => {
      await conn.update(tasks).set({ assigneeId: null }).where(and(inWorkspace, eq(tasks.assigneeId, userId)));
      await conn.delete(memberships).where(and(eq(memberships.workspaceId, workspaceId), eq(memberships.userId, userId)));
    },

    listProjects: () => conn.select().from(projects).where(eq(projects.workspaceId, workspaceId)).orderBy(asc(projects.createdAt)),
    listSharedProjectIds: async (userId: string) => {
      const rows = await conn
        .select({ projectId: spaceMembers.projectId })
        .from(spaceMembers)
        .where(and(eq(spaceMembers.workspaceId, workspaceId), eq(spaceMembers.userId, userId)));
      return rows.map((r) => r.projectId);
    },
    listSpaceMembers: () => conn.select().from(spaceMembers).where(eq(spaceMembers.workspaceId, workspaceId)),
    shareProject: (projectId: string, userId: string) => conn.insert(spaceMembers).values({ workspaceId, projectId, userId }).onConflictDoNothing(),
    unshareProject: (projectId: string, userId: string) =>
      conn.delete(spaceMembers).where(and(eq(spaceMembers.workspaceId, workspaceId), eq(spaceMembers.projectId, projectId), eq(spaceMembers.userId, userId))),
    getProject: async (id: string) => {
      const [row] = await conn.select().from(projects).where(and(eq(projects.workspaceId, workspaceId), eq(projects.id, id)));
      return row;
    },
    createProject: async (input: NewProject) => {
      const [row] = await conn.insert(projects).values({ ...input, workspaceId }).onConflictDoNothing().returning();
      return row;
    },
    updateProject: async (id: string, patch: ProjectPatch) => {
      const [row] = await conn.update(projects).set(patch).where(and(eq(projects.workspaceId, workspaceId), eq(projects.id, id))).returning();
      return row;
    },
    deleteProject: async (id: string) => {
      const rows = await conn.delete(projects).where(and(eq(projects.workspaceId, workspaceId), eq(projects.id, id))).returning({ id: projects.id });
      return rows.length > 0;
    },

    listTasks: () => conn.select().from(tasks).where(and(inWorkspace, notDeleted)).orderBy(asc(tasks.position)),
    getTask: async (id: string) => {
      const [row] = await conn.select().from(tasks).where(and(inWorkspace, notDeleted, eq(tasks.id, id)));
      return row;
    },
    createTask: async (input: NewTask) => {
      const [row] = await conn.insert(tasks).values({ ...input, workspaceId }).onConflictDoNothing().returning();
      return row;
    },
    updateTask: async (id: string, patch: TaskPatch) => {
      const [row] = await conn.update(tasks).set(patch).where(and(inWorkspace, notDeleted, eq(tasks.id, id))).returning();
      return row;
    },
    /** Deleting only hides the task, so Undo can bring it back with its comments. */
    deleteTask: async (id: string) => {
      const rows = await conn.update(tasks).set({ deletedAt: new Date() }).where(and(inWorkspace, notDeleted, eq(tasks.id, id))).returning({ id: tasks.id });
      return rows.length > 0;
    },
    restoreTask: async (id: string) => {
      const rows = await conn.update(tasks).set({ deletedAt: null }).where(and(inWorkspace, eq(tasks.id, id))).returning({ id: tasks.id });
      return rows.length > 0;
    },

    listSubtasks: () => conn.select().from(subtasks).where(eq(subtasks.workspaceId, workspaceId)).orderBy(asc(subtasks.position)),
    createSubtask: async (input: NewSubtask) => {
      const [row] = await conn.insert(subtasks).values({ ...input, workspaceId }).onConflictDoNothing().returning();
      return row;
    },
    setSubtaskDone: (id: string, completed: boolean) => conn.update(subtasks).set({ completed }).where(and(eq(subtasks.workspaceId, workspaceId), eq(subtasks.id, id))),
    deleteSubtask: (id: string) => conn.delete(subtasks).where(and(eq(subtasks.workspaceId, workspaceId), eq(subtasks.id, id))),

    listComments: () => conn.select().from(comments).where(eq(comments.workspaceId, workspaceId)).orderBy(asc(comments.createdAt)),
    createComment: async (input: NewComment) => {
      const [row] = await conn.insert(comments).values({ ...input, workspaceId }).onConflictDoNothing().returning();
      return row;
    },

    listNotifications: (userId: string) =>
      conn
        .select()
        .from(notifications)
        .where(and(eq(notifications.workspaceId, workspaceId), eq(notifications.userId, userId)))
        .orderBy(desc(notifications.createdAt))
        .limit(100),
    createNotifications: async (rows: NewNotification[]) => {
      if (rows.length) await conn.insert(notifications).values(rows.map((row) => ({ ...row, workspaceId })));
    },
    markNotificationsRead: (userId: string, ids?: string[]) =>
      conn
        .update(notifications)
        .set({ readAt: new Date() })
        .where(and(eq(notifications.workspaceId, workspaceId), eq(notifications.userId, userId), isNull(notifications.readAt), ids ? inArray(notifications.id, ids) : undefined)),

    getPrefs: async (userId: string) => {
      const [row] = await conn.select().from(notificationPrefs).where(and(eq(notificationPrefs.workspaceId, workspaceId), eq(notificationPrefs.userId, userId)));
      return row;
    },
    listPrefs: (userIds: string[]) =>
      userIds.length ? conn.select().from(notificationPrefs).where(and(eq(notificationPrefs.workspaceId, workspaceId), inArray(notificationPrefs.userId, userIds))) : Promise.resolve([]),
    savePrefs: (input: NewPrefs) =>
      conn
        .insert(notificationPrefs)
        .values({ ...input, workspaceId })
        .onConflictDoUpdate({ target: [notificationPrefs.workspaceId, notificationPrefs.userId], set: { email: input.email, assigned: input.assigned, review: input.review } }),

    listOpenInvites: () =>
      conn
        .select()
        .from(invitations)
        .where(and(eq(invitations.workspaceId, workspaceId), isNull(invitations.acceptedAt), gt(invitations.expiresAt, new Date())))
        .orderBy(desc(invitations.createdAt)),
    createInvitation: (input: NewInvitation) => conn.insert(invitations).values({ ...input, workspaceId }),
    cancelInvitation: (id: string) => conn.delete(invitations).where(and(eq(invitations.workspaceId, workspaceId), eq(invitations.id, id), isNull(invitations.acceptedAt))),
  };
}
