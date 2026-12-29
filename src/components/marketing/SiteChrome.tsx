import Link from 'next/link';
import { BrandLogo } from '@/components/brand/Logo';
import { ThemeToggle } from '@/components/shell/ThemeToggle';

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 bg-header pt-[var(--safe-top)] text-header-text">
      <div className="mx-auto flex h-[68px] w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="TaskNiti home">
          <BrandLogo onDark />
        </Link>
        <nav aria-label="Site" className="hidden items-center gap-8 text-sm font-semibold md:flex">
          <Link href="/#features" className="hover:text-white">Features</Link>
          <Link href="/#how" className="hover:text-white">How it works</Link>
          <Link href="/pricing" className="hover:text-white">Pricing</Link>
        </nav>
        <div className="flex items-center gap-1 sm:gap-3">
          <ThemeToggle className="text-header-text hover:bg-header-active" />
          <Link href="/login" className="inline-flex h-10 items-center rounded-lg px-3 text-sm font-semibold hover:text-white">
            Log in
          </Link>
          <Link href="/signup" className="inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-fg transition-colors hover:bg-primary-hover">
            Sign up free
          </Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-header px-4 pb-[calc(var(--safe-bottom)+24px)] pt-10 text-header-text sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
        <div>
          <BrandLogo onDark />
          <p className="mt-2 text-sm">The right way to work.</p>
        </div>
        <nav aria-label="Legal" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <Link href="/pricing" className="hover:text-white">Pricing</Link>
          <Link href="/terms" className="hover:text-white">Terms</Link>
          <Link href="/privacy" className="hover:text-white">Privacy</Link>
          <Link href="/refund" className="hover:text-white">Refunds</Link>
          <span>© {new Date().getFullYear()} TaskNiti</span>
        </nav>
      </div>
    </footer>
  );
}

export function MarketingPage({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
