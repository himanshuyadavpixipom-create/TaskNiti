'use client';

import { useMemo, useState } from 'react';
import { useStore } from '@/lib/store';
import { usePersistentState } from '@/lib/use-persistent';
import { applyFilters, DEFAULT_FILTERS, isFiltered, type TaskFilters } from '@/lib/filters';
import type { Task } from '@/lib/types';
import { TaskBoard } from './TaskBoard';
import { TaskList } from './TaskList';
import { TaskToolbar, type View } from './TaskToolbar';

/** Toolbar + list/board over any set of tasks. The chosen view is remembered per page. */
export function TaskViews({ tasks, storageKey, spaceId, showSpace, hideAssignee }: { tasks: Task[]; storageKey: string; spaceId?: string; showSpace?: boolean; hideAssignee?: boolean }) {
  const [view, setView] = usePersistentState<View>(`taskniti_view_${storageKey}`, 'list');
  const { me } = useStore();
  const [filters, setFilters] = useState<TaskFilters>(DEFAULT_FILTERS);
  const visible = useMemo(() => applyFilters(tasks, filters, me.id), [tasks, filters, me.id]);

  return (
    <div className="space-y-4">
      <TaskToolbar filters={filters} onChange={setFilters} view={view} onView={setView} hideAssignee={hideAssignee} />
      {view === 'list' ? (
        <TaskList tasks={visible} spaceId={spaceId} showSpace={showSpace} filtered={isFiltered(filters)} />
      ) : (
        <TaskBoard tasks={visible} spaceId={spaceId} showSpace={showSpace} />
      )}
    </div>
  );
}
