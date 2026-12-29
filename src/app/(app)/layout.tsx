import { AppShell } from '@/components/shell/AppShell';
import { requireMember } from '@/lib/access';
import { loadWorkspaceData } from '@/server/workspace-data';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const initial = await loadWorkspaceData(await requireMember());
  return <AppShell initial={initial}>{children}</AppShell>;
}
