'use client';

import { useMemo } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Page, PageHeader } from '@/components/ui/PageHeader';
import { useStore } from '@/lib/store';
import { addDaysISO, cn, SPACE_COLORS, STATUS_META, STATUS_ORDER, todayISO } from '@/lib/utils';
import { Gate } from './Gate';

function Card({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-xl border border-line bg-surface p-4 shadow-xs sm:p-5', className)}>
      <h2 className="mb-4 text-base font-bold text-ink">{title}</h2>
      {children}
    </section>
  );
}

export function ReportsView() {
  return (
    <Gate>
      <Inner />
    </Gate>
  );
}

function Inner() {
  const { tasks, members, spaces } = useStore();
  const today = todayISO();

  const total = tasks.length;
  const done = tasks.filter((t) => t.status === 'done').length;
  const overdue = tasks.filter((t) => t.status !== 'done' && t.dueDate && t.dueDate < today).length;
  const rate = total ? Math.round((done / total) * 100) : 0;

  const week = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => addDaysISO(i - 6));
    const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return days.map((d) => ({
      key: d,
      label: names[new Date(`${d}T00:00:00`).getDay()],
      count: tasks.filter((t) => t.closedAt && t.closedAt.slice(0, 10) === d).length,
    }));
  }, [tasks]);
  const maxDay = Math.max(1, ...week.map((d) => d.count));

  const load = members
    .filter((m) => m.role !== 'client')
    .map((m) => ({ m, open: tasks.filter((t) => t.assigneeId === m.id && t.status !== 'done').length }))
    .sort((a, b) => b.open - a.open);
  const maxLoad = Math.max(1, ...load.map((l) => l.open));

  return (
    <Page>
      <PageHeader title="Reports" subtitle="How your team is doing this week" />

      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[
          { label: 'Total tasks', value: String(total), tone: 'text-ink' },
          { label: 'Completed', value: `${rate}%`, tone: 'text-success-fg' },
          { label: 'Overdue', value: String(overdue), tone: overdue ? 'text-danger-fg' : 'text-ink' },
          { label: 'In review', value: String(tasks.filter((t) => t.status === 'review').length), tone: 'text-warning-fg' },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-line bg-surface p-4 shadow-xs">
            <p className="text-[13px] font-semibold text-muted">{s.label}</p>
            <p className={cn('mt-1 text-3xl font-extrabold tabular-nums leading-none', s.tone)}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card title="Tasks completed, last 7 days">
          <div className="flex h-44 items-end gap-2 sm:gap-3" role="img" aria-label={`Completed per day: ${week.map((d) => `${d.label} ${d.count}`).join(', ')}`}>
            {week.map((d) => (
              <div key={d.key} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <span className="text-xs font-bold tabular-nums text-ink">{d.count}</span>
                <div className={cn('w-full rounded-t-md', d.count ? 'bg-primary' : 'bg-surface-hover')} style={{ height: `${Math.max(6, (d.count / maxDay) * 100)}%` }} />
                <span className="text-xs font-semibold text-muted">{d.label}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Tasks by status">
          <div className="flex h-4 overflow-hidden rounded-full bg-surface-hover" role="img" aria-label={STATUS_ORDER.map((s) => `${STATUS_META[s].label} ${tasks.filter((t) => t.status === s).length}`).join(', ')}>
            {STATUS_ORDER.map((s) => {
              const n = tasks.filter((t) => t.status === s).length;
              return n ? <div key={s} className={STATUS_META[s].dot} style={{ width: `${(n / total) * 100}%` }} /> : null;
            })}
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-3">
            {STATUS_ORDER.map((s) => (
              <li key={s} className="flex items-center gap-2 text-sm">
                <span className={cn('h-2.5 w-2.5 rounded-full', STATUS_META[s].dot)} />
                <span className="text-body">{STATUS_META[s].label}</span>
                <span className="ml-auto font-bold tabular-nums text-ink">{tasks.filter((t) => t.status === s).length}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Workload by person">
          <ul className="space-y-3">
            {load.map(({ m, open }) => (
              <li key={m.id} className="flex items-center gap-3">
                <Avatar name={m.name} />
                <span className="w-28 shrink-0 truncate text-sm text-body sm:w-36">{m.name}</span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-hover">
                  <div className="h-full rounded-full bg-teal-500" style={{ width: `${(open / maxLoad) * 100}%` }} />
                </div>
                <span className="w-6 text-right text-sm font-bold tabular-nums text-ink">{open}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Progress by space">
          <ul className="space-y-4">
            {spaces.map((s) => {
              const all = tasks.filter((t) => t.spaceId === s.id);
              const d = all.filter((t) => t.status === 'done').length;
              const pct = all.length ? Math.round((d / all.length) * 100) : 0;
              return (
                <li key={s.id}>
                  <div className="mb-1.5 flex items-center gap-2 text-sm">
                    <span className={cn('h-2.5 w-2.5 rounded-full', SPACE_COLORS[s.color])} />
                    <span className="flex-1 truncate font-semibold text-ink">{s.name}</span>
                    <span className="tabular-nums text-muted">
                      {d}/{all.length}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-surface-hover">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </Page>
  );
}
