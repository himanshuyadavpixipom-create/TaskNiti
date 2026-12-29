import type { Metadata } from 'next';
import { MyTasksView } from '@/components/pages/MyTasksView';

export const metadata: Metadata = { title: 'My tasks' };
export default function Page() {
  return <MyTasksView />;
}
