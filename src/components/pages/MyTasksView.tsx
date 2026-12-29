'use client';

import { useMemo } from 'react';
import { Page, PageHeader } from '@/components/ui/PageHeader';
import { TaskViews } from '@/components/tasks/TaskViews';
import { useStore } from '@/lib/store';
import { Gate } from './Gate';

export function MyTasksView() {
  return (
    <Gate>
      <Inner />
    </Gate>
  );
}

function Inner() {
  const { tasks, me } = useStore();
  const mine = useMemo(() => tasks.filter((t) => t.assigneeId === me.id), [tasks, me.id]);
  const open = mine.filter((t) => t.status !== 'done').length;
  return (
    <Page wide>
      <PageHeader
        title="My tasks"
        subtitle={`${open} open ${open === 1 ? 'task' : 'tasks'} assigned to you`}
      />
      <div className="mt-5">
        <TaskViews tasks={mine} storageKey="my" showSpace hideAssignee />
      </div>
    </Page>
  );
}
