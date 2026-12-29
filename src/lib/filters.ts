import type { Task } from './types';
import { PRIORITY_META, addDaysISO, todayISO } from './utils';

export type DueFilter = 'all' | 'overdue' | 'today' | 'week' | 'none';
export type SortKey = 'manual' | 'due' | 'priority' | 'newest';
export interface TaskFilters {
  q: string;
  assignee: 'all' | 'me' | 'none' | string;
  due: DueFilter;
  sort: SortKey;
}

export const DEFAULT_FILTERS: TaskFilters = { q: '', assignee: 'all', due: 'all', sort: 'manual' };

export function applyFilters(tasks: Task[], f: TaskFilters, myId: string): Task[] {
  const today = todayISO();
  const weekEnd = addDaysISO(7);
  const q = f.q.trim().toLowerCase();
  let out = tasks.filter((t) => {
    if (q && !t.title.toLowerCase().includes(q) && !t.description.toLowerCase().includes(q)) return false;
    if (f.assignee === 'me' && t.assigneeId !== myId) return false;
    if (f.assignee === 'none' && t.assigneeId) return false;
    if (f.assignee !== 'all' && f.assignee !== 'me' && f.assignee !== 'none' && t.assigneeId !== f.assignee) return false;
    if (f.due === 'overdue' && !(t.dueDate && t.dueDate < today && t.status !== 'done')) return false;
    if (f.due === 'today' && t.dueDate !== today) return false;
    if (f.due === 'week' && !(t.dueDate && t.dueDate >= today && t.dueDate <= weekEnd)) return false;
    if (f.due === 'none' && t.dueDate) return false;
    return true;
  });
  if (f.sort === 'due') out = [...out].sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'));
  if (f.sort === 'priority') out = [...out].sort((a, b) => PRIORITY_META[a.priority].rank - PRIORITY_META[b.priority].rank);
  if (f.sort === 'newest') out = [...out].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return out;
}

export function isFiltered(f: TaskFilters) {
  return !!f.q.trim() || f.assignee !== 'all' || f.due !== 'all';
}
