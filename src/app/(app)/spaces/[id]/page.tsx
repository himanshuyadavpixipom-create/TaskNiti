import { SpaceView } from '@/components/pages/SpaceView';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SpaceView id={id} />;
}
