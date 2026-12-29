'use client';

import { Page, Skeleton } from '@/components/ui/PageHeader';
import { useStore } from '@/lib/store';

/** Shows a skeleton until the local store has loaded (avoids a flash of empty content). */
export function Gate({ children }: { children: React.ReactNode }) {
  const { ready } = useStore();
  if (!ready) {
    return (
      <Page>
        <Skeleton className="h-9 w-56" />
        <Skeleton className="mt-3 h-5 w-80 max-w-full" />
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="mt-6 h-72 w-full" />
      </Page>
    );
  }
  return <>{children}</>;
}
