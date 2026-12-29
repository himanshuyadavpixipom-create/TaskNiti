'use server';

import { hashPassword, verifyPassword } from 'better-auth/crypto';
import { createHash } from 'crypto';
import { and, eq, isNull, gt, sql } from 'drizzle-orm';
import { cookies, headers } from 'next/headers';
import { z } from 'zod';
import { db } from '@/db';
import { account, invitations, memberships, user, workspaces } from '@/db/schema';
import { COMPANY_COOKIE } from '@/lib/access';
import { auth } from '@/lib/auth';
import { companySlug } from '@/lib/company';
import { allowRequest } from '@/lib/rate-limit';

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const BUSY = 'Too many attempts. Wait a few minutes and try again.';
const BAD_LOGIN = 'Email or password is incorrect.';

const email = z.string().trim().toLowerCase().email().max(254);
const password = z.string().min(10).max(128);

async function clientIp() {
  return (await headers()).get('x-forwarded-for')?.split(',')[0].trim() ?? 'local';
}

export async function findCompany(name: string): Promise<Result<{ name: string; slug: string }>> {
  if (!(await allowRequest(`company:${await clientIp()}`, 20, 60))) return { ok: false, error: BUSY };
  const slug = companySlug(name);
  const [company] = slug
    ? await db.select({ name: workspaces.name, slug: workspaces.slug }).from(workspaces).where(and(eq(workspaces.slug, slug), eq(workspaces.status, 'active')))
    : [];
  if (!company) return { ok: false, error: 'Company not found. Check the name or create an account.' };
  return { ok: true, ...company };
}

export async function signInWithPassword(input: { slug: string; email: string; password: string }): Promise<Result<{ otp: boolean }>> {
  const parsed = z.object({ slug: z.string().min(1), email, password: z.string().min(1).max(128) }).safeParse(input);
  if (!parsed.success) return { ok: false, error: BAD_LOGIN };
  const { slug, email: address, password: secret } = parsed.data;
  if (!(await allowRequest(`signin:${await clientIp()}`, 20, 60)) || !(await allowRequest(`signin:${address}`, 5, 60))) return { ok: false, error: BUSY };

  const [member] = await db
    .select({ id: memberships.id })
    .from(memberships)
    .innerJoin(workspaces, eq(workspaces.id, memberships.workspaceId))
    .innerJoin(user, eq(user.id, memberships.userId))
    .where(and(eq(workspaces.slug, slug), eq(workspaces.status, 'active'), eq(memberships.status, 'active'), eq(sql`lower(${user.email})`, address)));

  if (!member) {
    await hashPassword(secret); // same work as a real check, so timing does not reveal who is a member
    return { ok: false, error: BAD_LOGIN };
  }

  try {
    const result = await auth.api.signInEmail({ body: { email: address, password: secret }, headers: await headers() });
    (await cookies()).set(COMPANY_COOKIE, slug, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 30 });
    return { ok: true, otp: 'twoFactorRedirect' in result };
  } catch {
    return { ok: false, error: BAD_LOGIN };
  }
}

export async function sendLoginCode(): Promise<Result> {
  const pending = (await cookies()).getAll().find((c) => c.name.endsWith('two_factor'))?.value;
  if (!pending) return { ok: false, error: 'Your login timed out. Start again.' };
  if (!(await allowRequest(`otp-send:${pending}`, 1, 60))) return { ok: false, error: 'Wait a minute before asking for a new code.' };
  try {
    await auth.api.sendTwoFactorOTP({ headers: await headers(), body: {} });
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not send the code. Try again.' };
  }
}

export async function verifyLoginCode(input: { code: string; trustDevice: boolean }): Promise<Result> {
  const parsed = z.object({ code: z.string().regex(/^\d{6}$/), trustDevice: z.boolean() }).safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Enter the 6 digit code.' };
  if (!(await allowRequest(`otp-verify:${await clientIp()}`, 20, 60))) return { ok: false, error: BUSY };
  try {
    await auth.api.verifyTwoFactorOTP({ body: parsed.data, headers: await headers() });
    return { ok: true };
  } catch {
    return { ok: false, error: 'That code is wrong or has expired. Check it or send a new one.' };
  }
}

const signUpInput = z.object({ name: z.string().trim().min(2).max(100), email, password, company: z.string().trim().min(2).max(100) });

/** A new name creates the company. An existing name only asks to join: typing a name must never grant access. */
export async function createAccount(input: z.input<typeof signUpInput>): Promise<Result<{ joined: 'created' | 'requested'; company: string }>> {
  const parsed = signUpInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Check your details. The password needs at least 10 characters.' };
  if (!(await allowRequest(`signup:${await clientIp()}`, 5, 60))) return { ok: false, error: BUSY };
  const { name, email: address, password: secret, company } = parsed.data;
  const slug = companySlug(company);
  if (!slug) return { ok: false, error: 'Enter a company name with letters or numbers.' };

  let userId: string;
  try {
    const result = await auth.api.signUpEmail({ body: { name, email: address, password: secret } });
    userId = result.user.id;
  } catch {
    return { ok: false, error: 'Could not create the account. If you already have one, log in.' };
  }

  try {
    const [existing] = await db.select().from(workspaces).where(eq(workspaces.slug, slug));
    if (existing) {
      await db.insert(memberships).values({ workspaceId: existing.id, userId, role: 'member', status: 'pending' });
      return { ok: true, joined: 'requested', company: existing.name };
    }
    await db.transaction(async (tx) => {
      const [workspace] = await tx.insert(workspaces).values({ name: company, slug, contactEmail: address }).returning();
      await tx.insert(memberships).values({ workspaceId: workspace.id, userId, role: 'owner' });
    });
    return { ok: true, joined: 'created', company };
  } catch {
    await db.delete(user).where(eq(user.id, userId));
    return { ok: false, error: 'Could not create the company. Try again.' };
  }
}

const inviteHash = (token: string) => createHash('sha256').update(token).digest('hex');

async function openInvite(token: string) {
  const [row] = await db
    .select({ invite: invitations, company: workspaces.name, companySlug: workspaces.slug })
    .from(invitations)
    .innerJoin(workspaces, eq(workspaces.id, invitations.workspaceId))
    .where(and(eq(invitations.tokenHash, inviteHash(token)), isNull(invitations.acceptedAt), gt(invitations.expiresAt, new Date()), eq(workspaces.status, 'active')));
  return row;
}

export async function lookupInvite(token: string): Promise<Result<{ company: string; email: string; name: string; hasAccount: boolean }>> {
  if (!(await allowRequest(`invite-open:${await clientIp()}`, 20, 60))) return { ok: false, error: BUSY };
  const row = await openInvite(token);
  if (!row) return { ok: false, error: 'This invite has expired or was already used. Ask for a new one.' };
  const [existing] = await db.select({ id: user.id }).from(user).where(eq(sql`lower(${user.email})`, row.invite.email));
  return { ok: true, company: row.company, email: row.invite.email, name: row.invite.name, hasAccount: !!existing };
}

export async function acceptInvite(input: { token: string; name: string; password: string }): Promise<Result<{ company: string }>> {
  const parsed = z.object({ token: z.string().min(1), name: z.string().trim().min(2).max(100), password: z.string().min(1).max(128) }).safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Check your details and try again.' };
  if (!(await allowRequest(`invite:${await clientIp()}`, 10, 60))) return { ok: false, error: BUSY };
  const { token, name, password: secret } = parsed.data;
  const row = await openInvite(token);
  if (!row) return { ok: false, error: 'This invite has expired or was already used. Ask for a new one.' };
  const { invite } = row;

  const [existing] = await db.select({ id: user.id }).from(user).where(eq(sql`lower(${user.email})`, invite.email));
  let userId = existing?.id;
  if (userId) {
    // An existing account joins only after proving it owns that account.
    const [credential] = await db.select({ password: account.password }).from(account).where(and(eq(account.userId, userId), eq(account.providerId, 'credential')));
    const matches = !!credential?.password && (await verifyPassword({ hash: credential.password, password: secret }));
    if (!matches) return { ok: false, error: BAD_LOGIN };
  } else {
    if (secret.length < 10) return { ok: false, error: 'The password needs at least 10 characters.' };
    const created = await auth.api.signUpEmail({ body: { name, email: invite.email, password: secret } });
    userId = created.user.id;
  }

  const joined = await db.transaction(async (tx) => {
    // Claiming the invite inside the transaction makes a link usable only once.
    const claimed = await tx.update(invitations).set({ acceptedAt: new Date() }).where(and(eq(invitations.id, invite.id), isNull(invitations.acceptedAt), gt(invitations.expiresAt, new Date()))).returning({ id: invitations.id });
    if (!claimed.length) return false;
    await tx
      .insert(memberships)
      .values({ workspaceId: invite.workspaceId, userId, role: invite.role, designation: invite.designation })
      .onConflictDoUpdate({ target: [memberships.workspaceId, memberships.userId], set: { status: 'active', role: invite.role, designation: invite.designation }, setWhere: eq(memberships.status, 'pending') });
    await tx.update(user).set({ emailVerified: true }).where(eq(user.id, userId));
    return true;
  });
  if (!joined) return { ok: false, error: 'This invite has expired or was already used.' };
  return { ok: true, company: row.company };
}

export async function requestPasswordReset(input: string): Promise<Result> {
  const parsed = email.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Enter a valid email.' };
  if (!(await allowRequest(`reset:${await clientIp()}`, 5, 60)) || !(await allowRequest(`reset:${parsed.data}`, 3, 3600))) return { ok: false, error: BUSY };
  await auth.api.requestPasswordReset({ body: { email: parsed.data, redirectTo: '/reset-password' } });
  return { ok: true };
}

export async function resetPassword(input: { token: string; password: string }): Promise<Result> {
  const parsed = z.object({ token: z.string().min(1), password }).safeParse(input);
  if (!parsed.success) return { ok: false, error: 'The password needs at least 10 characters.' };
  try {
    await auth.api.resetPassword({ body: { token: parsed.data.token, newPassword: parsed.data.password } });
    return { ok: true };
  } catch {
    return { ok: false, error: 'This link has expired. Ask for a new one.' };
  }
}

export async function signOut() {
  await auth.api.signOut({ headers: await headers() });
}
