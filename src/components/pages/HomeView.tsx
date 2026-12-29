'use client';

import Link from 'next/link';
import { ArrowRight, PartyPopper, Plus } from 'lucide-react';
import { useMemo } from 'react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Page, PageHeader } from '@/components/ui/PageHeader';
import { useOverlays } from '@/components/shell/Overlays';
import { TaskRow } from '@/components/tasks/TaskRow';
import { useStore } from '@/lib/store';
import { cn, SPACE_COLORS, todayISO } from '@/lib/utils';
import { Gate } from './Gate';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

function Stat({ label, value, tone, href }: { label: string; value: number; tone: string; href?: string }) {
  const body = (
    <div className="rounded-xl border border-line bg-surface p-4 shadow-xs transition-shadow hover:shadow-sm">
      <p className="text-[13px] font-semibold text-muted">{label}</p>
      <p className={cn('mt-1 text-3xl font-extrabold tabular-nums leading-none', tone)}>{value}</p>
    </div>
  );
  return href ? (
    <Link href={href} className="block rounded-xl">
      {body}
    </Link>
  ) : (
    body
  );
}

export function HomeView() {
  return (
    <Gate>
      <Home />
    </Gate>
  );
}

function Home() {
  const { me, tasks, spaces, isManager } = useStore();
  const { openQuickAdd } = useOverlays();
  const today = todayISO();

  const mine = useMemo(() => tasks.filter((t) => t.assigneeId === me.id && t.status !== 'done'), [tasks, me.id]);
  const overdue = mine.filter((t) => t.dueDate && t.dueDate < today);
  const dueToday = mine.filter((t) => t.dueDate === today);
  const focus = useMemo(() => {
    const rank = (t: (typeof mine)[number]) => (t.dueDate && t.dueDate < today ? 0 : t.dueDate === today ? 1 : t.dueDate ? 2 : 3);
    return [...mine].sort((a, b) => rank(a) - rank(b) || (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9')).slice(0, 8);
  }, [mine, today]);
  const reviewCount = tasks.filter((t) => t.status === 'review').length;

  return (
    <Page>
      <PageHeader
        title={`${greeting()}, ${me.name.split(' ')[0]}`}
        subtitle={new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())}
      />

      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Due today" value={dueToday.length} tone="text-ink" href="/tasks" />
        <Stat label="Overdue" value={overdue.length} tone={overdue.length ? 'text-danger-fg' : 'text-ink'} href="/tasks" />
        <Stat label="Open tasks" value={mine.length} tone="text-ink" href="/tasks" />
        {isManager ? <Stat label="Needs your review" value={reviewCount} tone={reviewCount ? 'text-warning-fg' : 'text-ink'} href="/review" /> : <Stat label="In review" value={tasks.filter((t) => t.assigneeId === me.id && t.status === 'review').length} tone="text-ink" />}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] 3xl:grid-cols-[minmax(0,1fr)_400px]">
        <section aria-labelledby="focus-h">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="focus-h" className="text-lg font-bold text-ink">
              Your focus
            </h2>
            <Link href="/tasks" className="inline-flex items-center gap-1 text-sm font-semibold text-accent hover:underline">
              All my tasks <ArrowRight size={14} strokeWidth={1.75} />
            </Link>
          </div>
          <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
            {focus.length ? (
              focus.map((t) => <TaskRow key={t.id} task={t} showSpace />)
            ) : (
              <EmptyState
                icon={<PartyPopper size={22} strokeWidth={1.5} />}
                title="Sab tasks done. Aaj ka din aapka."
                hint="Nothing is assigned to you right now."
                action={
                  <Button variant="primary" onClick={() => openQuickAdd()}>
                    <Plus size={16} strokeWidth={2} /> Create task
                  </Button>
                }
              />
            )}
          </div>
        </section>

        <section aria-labelledby="spaces-h">
          <h2 id="spaces-h" className="mb-3 text-lg font-bold text-ink">
            Spaces
          </h2>
          <ul className="space-y-3">
            {spaces
              .filter((s) => !s.archived)
              .map((s) => {
                const all = tasks.filter((t) => t.spaceId === s.id);
                const done = all.filter((t) => t.status === 'done').length;
                const pct = all.length ? Math.round((done / all.length) * 100) : 0;
                return (
                  <li key={s.id}>
                    <Link href={`/spaces/${s.id}`} className="block rounded-xl border border-line bg-surface p-4 shadow-xs transition-shadow hover:shadow-sm">
                      <div className="flex items-center gap-2.5">
                        <span className={cn('h-3 w-3 rounded-full', SPACE_COLORS[s.color])} />
                        <p className="min-w-0 flex-1 truncate text-[15px] font-bold text-ink">{s.name}</p>
                        <span className="text-sm font-semibold tabular-nums text-muted">{pct}%</span>
                      </div>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-hover" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${s.name} progress`}>
                        <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="mt-2 text-xs text-muted">
                        {done} of {all.length} tasks done
                      </p>
                    </Link>
                  </li>
                );
              })}
          </ul>
        </section>
      </div>
    </Page>
  );
}
