import type { Metadata } from 'next';
import { ReviewView } from '@/components/pages/ReviewView';

export const metadata: Metadata = { title: 'Needs review' };
export default function Page() {
  return <ReviewView />;
}
