import Link from 'next/link';
import { ArrowRight, BellRing, Check, Keyboard, LayoutList, ShieldCheck, Smartphone, Users } from 'lucide-react';
import { BrandIcon } from '@/components/brand/Logo';
import { SiteFooter, SiteHeader } from './SiteChrome';

const FEATURES = [
  { icon: LayoutList, title: 'List and board, one click apart', body: 'See work as a clean list or drag cards across a board. Your choice is remembered.' },
  { icon: ShieldCheck, title: 'A review step built in', body: 'Teammates send work for review. You approve or ask for changes with a reason.' },
  { icon: BellRing, title: 'Updates that matter', body: 'Get notified when something is assigned, sent for review or commented on. Nothing else.' },
  { icon: Keyboard, title: 'Fast from the keyboard', body: 'Press C to add a task, Ctrl K to search or jump anywhere. Mouse optional.' },
  { icon: Smartphone, title: 'Works on every screen', body: 'Phone, tablet, laptop or a big monitor. The layout adapts and stays easy to tap.' },
  { icon: Users, title: 'Made for teams of 5 to 50', body: 'Roles for owners, managers, members and clients, without enterprise complexity.' },
];

const STEPS = [
  { n: '1', title: 'Create a space', body: 'One space for each project or client.' },
  { n: '2', title: 'Add and assign tasks', body: 'Set a date, a priority and an owner in a few taps.' },
  { n: '3', title: 'Review and finish', body: 'Approve the work and watch progress fill up.' },
];

function Preview() {
  const cols = [
    { name: 'To do', dot: 'bg-todo', cards: [['Build the pricing page', 'High'], ['Set up analytics events', 'Low']] },
    { name: 'In progress', dot: 'bg-progress', cards: [['Design the onboarding flow', 'High'], ['Set up the Neon database', 'Urgent']] },
    { name: 'In review', dot: 'bg-review', cards: [['Write launch copy', 'Medium']] },
    { name: 'Done', dot: 'bg-done', cards: [['Fix checkout bug on Safari', 'Urgent']] },
  ];
  return (
    <div aria-hidden="true" className="mx-auto mt-14 w-full max-w-5xl overflow-hidden rounded-2xl border border-line bg-canvas-subtle shadow-lg">
      <div className="flex h-11 items-center gap-2 border-b border-line bg-surface px-4">
        <span className="h-3 w-3 rounded-full bg-line" />
        <span className="h-3 w-3 rounded-full bg-line" />
        <span className="h-3 w-3 rounded-full bg-line" />
        <span className="ml-3 hidden h-6 w-56 rounded-md border border-line bg-canvas-subtle sm:block" />
      </div>
      <div className="flex gap-3 overflow-hidden p-3 sm:p-4">
        {cols.map((c, i) => (
          <div key={c.name} className={`w-56 shrink-0 rounded-xl bg-canvas-subtle p-2 ring-1 ring-line sm:w-auto sm:flex-1 ${i > 2 ? 'hidden lg:block' : ''}`}>
            <div className="flex items-center gap-2 px-2 py-1.5 text-xs font-bold text-ink">
              <span className={`h-2.5 w-2.5 rounded-full ${c.dot}`} /> {c.name}
            </div>
            <div className="space-y-2">
              {c.cards.map(([t, p]) => (
                <div key={t} className="rounded-lg border border-line bg-surface p-3 text-left shadow-xs">
                  <p className="text-[13px] font-semibold leading-snug text-ink">{t}</p>
                  <div className="mt-2 flex items-center justify-between text-[11px] font-semibold text-muted">
                    <span>{p}</span>
                    <span className="h-5 w-5 rounded-full bg-mint-300" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Landing() {
  return (
    <div className="min-h-dvh bg-canvas">
      <SiteHeader />

      <main>
        <section className="relative overflow-hidden bg-canvas-subtle px-4 pb-16 pt-14 sm:px-6 sm:pb-24 sm:pt-20 lg:px-8">
          <div className="mx-auto max-w-7xl text-center">
            <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-[13px] font-semibold text-accent">
              <BrandIcon className="h-5 w-5" /> Task management for growing teams
            </p>
            <h1 className="mx-auto mt-6 max-w-4xl text-balance text-4xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl md:text-6xl 3xl:text-7xl">
              Manage work. <span className="text-accent">Not meetings.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-balance text-lg text-body sm:text-xl">
              Plan projects, assign tasks and track progress in one simple workspace, priced for growing teams.
            </p>
            <div className="mt-9 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
              <Link href="/signup" className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-primary px-7 text-[15px] font-semibold text-primary-fg transition-colors hover:bg-primary-hover">
                Sign up free <ArrowRight size={16} strokeWidth={2} />
              </Link>
              <Link href="/login" className="inline-flex h-12 items-center justify-center rounded-lg border border-line bg-surface px-7 text-[15px] font-semibold text-ink transition-colors hover:bg-surface-hover">
                Log in
              </Link>
            </div>
            <Preview />
          </div>
        </section>

        <section id="features" className="scroll-mt-20 px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <h2 className="mx-auto max-w-2xl text-balance text-center text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Everything your team needs. Nothing it doesn&apos;t.</h2>
            <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
              {FEATURES.map(({ icon: Icon, title, body }) => (
                <li key={title} className="rounded-2xl border border-line bg-surface p-6 shadow-sm transition-shadow hover:shadow-md">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-mint-100 text-teal-800 dark:bg-surface-hover dark:text-mint-300">
                    <Icon size={22} strokeWidth={1.5} />
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-ink">{title}</h3>
                  <p className="mt-1.5 text-[15px] text-body">{body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="how" className="scroll-mt-20 bg-canvas-subtle px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <h2 className="text-center text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Up and running in minutes</h2>
            <ol className="mt-12 grid gap-4 md:grid-cols-3 lg:gap-6">
              {STEPS.map((s) => (
                <li key={s.n} className="rounded-2xl border border-line bg-surface p-6">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-base font-extrabold text-primary-fg">{s.n}</span>
                  <h3 className="mt-4 text-lg font-bold text-ink">{s.title}</h3>
                  <p className="mt-1 text-[15px] text-body">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="bg-teal-900 px-4 py-16 text-center sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto max-w-2xl">
            <h2 className="text-balance text-3xl font-extrabold tracking-tight text-white sm:text-4xl">The right way to work starts today</h2>
            <ul className="mx-auto mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-semibold text-teal-100">
              {['Free to start', 'Affordable plans in ₹', 'No credit card'].map((t) => (
                <li key={t} className="inline-flex items-center gap-1.5">
                  <Check size={16} strokeWidth={2.5} className="text-lime-500" /> {t}
                </li>
              ))}
            </ul>
            <Link href="/signup" className="mt-8 inline-flex h-12 items-center justify-center rounded-lg bg-primary px-7 text-[15px] font-semibold text-primary-fg transition-colors hover:bg-primary-hover">
              Sign up free
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
