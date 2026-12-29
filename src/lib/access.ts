import { and, eq } from 'drizzle-orm';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { memberships, workspaces } from '@/db/schema';
import { auth } from './auth';
import { hasRole } from './permissions';
import type { Role } from './types';

export const COMPANY_COOKIE = 'tn_company';

/** An error that is safe to show to the user. */
export class ActionError extends Error {}

export async function requireSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect('/login');
  return session;
}

/** The company comes from a cookie, so membership and company status are rechecked on every call. */
export async function requireMember(minRole: Role = 'client') {
  const session = await requireSession();
  const slug = (await cookies()).get(COMPANY_COOKIE)?.value;
  if (!slug) redirect('/login');
  const [row] = await db
    .select({ workspaceId: workspaces.id, workspaceName: workspaces.name, role: memberships.role })
    .from(memberships)
    .innerJoin(workspaces, eq(workspaces.id, memberships.workspaceId))
    .where(and(eq(workspaces.slug, slug), eq(workspaces.status, 'active'), eq(memberships.userId, session.user.id), eq(memberships.status, 'active')));
  if (!row) redirect('/login');
  if (!hasRole(row.role, minRole)) throw new ActionError('You do not have access to this action.');
  return { ...row, user: session.user };
}
