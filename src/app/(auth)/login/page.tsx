import type { Metadata } from 'next';
import { eq } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { LoginFlow } from '@/components/marketing/AuthForm';
import { db } from '@/db';
import { workspaces } from '@/db/schema';
import { COMPANY_COOKIE } from '@/lib/access';

export const metadata: Metadata = { title: 'Log in' };

export default async function Page() {
  const slug = (await cookies()).get(COMPANY_COOKIE)?.value;
  const [company] = slug ? await db.select({ name: workspaces.name }).from(workspaces).where(eq(workspaces.slug, slug)) : [];
  return <LoginFlow savedCompany={company?.name ?? ''} />;
}
