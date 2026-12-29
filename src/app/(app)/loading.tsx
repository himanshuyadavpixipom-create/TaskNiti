import { Page, Skeleton } from '@/components/ui/PageHeader';

export default function Loading() {
  return (
    <Page>
      <Skeleton className="h-9 w-56" />
      <Skeleton className="mt-6 h-64 w-full" />
    </Page>
  );
}
