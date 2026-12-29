import Link from 'next/link';
import { BrandLogo } from '@/components/brand/Logo';

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <BrandLogo size="lg" />
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-ink">We could not find that page</h1>
        <p className="mt-2 text-muted">The link may be old or mistyped.</p>
      </div>
      <Link href="/home" className="inline-flex h-11 items-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-fg hover:bg-primary-hover">
        Go to home
      </Link>
    </main>
  );
}
