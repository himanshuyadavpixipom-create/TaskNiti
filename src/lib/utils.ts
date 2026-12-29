import { twMerge } from 'tailwind-merge';
import type { Priority, SpaceColor, Status } from './types';

export function cn(...parts: Array<string | false | null | undefined>) {
  return twMerge(parts.filter(Boolean).join(' '));
}

export function uid(prefix = 'id') {
  const rnd = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${rnd}`;
}

export function toISODate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayISO() {
  return toISODate(new Date());
}

export function addDaysISO(days: number, from = new Date()) {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

function parseISO(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "4 Nov" (same year) or "4 Nov 2027". Matches the brand date format. */
export function formatDate(iso: string) {
  const d = parseISO(iso);
  const base = `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return d.getFullYear() === new Date().getFullYear() ? base : `${base} ${d.getFullYear()}`;
}

export type DueTone = 'overdue' | 'today' | 'soon' | 'later' | 'none';

export function dueInfo(iso: string | null, done = false): { label: string; tone: DueTone } {
  if (!iso) return { label: 'No date', tone: 'none' };
  const diff = Math.round((parseISO(iso).getTime() - parseISO(todayISO()).getTime()) / 86_400_000);
  if (done) return { label: formatDate(iso), tone: 'later' };
  if (diff < 0) return { label: diff === -1 ? 'Yesterday' : formatDate(iso), tone: 'overdue' };
  if (diff === 0) return { label: 'Today', tone: 'today' };
  if (diff === 1) return { label: 'Tomorrow', tone: 'soon' };
  if (diff < 7) return { label: formatDate(iso), tone: 'soon' };
  return { label: formatDate(iso), tone: 'later' };
}

export function relativeTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60_000);
  if (min < 1) return 'Just now';
  if (min < 60) return `${min} min ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} hr ago`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day} day${day > 1 ? 's' : ''} ago`;
  return formatDate(iso.slice(0, 10));
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase() || '?';
}

export const STATUS_ORDER: Status[] = ['todo', 'in_progress', 'review', 'done'];

export const STATUS_META: Record<Status, { label: string; dot: string; chip: string }> = {
  todo: { label: 'To do', dot: 'bg-todo', chip: 'bg-surface-hover text-body' },
  in_progress: { label: 'In progress', dot: 'bg-progress', chip: 'bg-info-bg text-info-fg' },
  review: { label: 'In review', dot: 'bg-review', chip: 'bg-warning-bg text-warning-fg' },
  done: { label: 'Done', dot: 'bg-done', chip: 'bg-success-bg text-success-fg' },
};

export const PRIORITY_ORDER: Priority[] = ['urgent', 'high', 'medium', 'low', 'none'];

export const PRIORITY_META: Record<Priority, { label: string; text: string; rank: number }> = {
  urgent: { label: 'Urgent', text: 'text-priority-urgent', rank: 0 },
  high: { label: 'High', text: 'text-priority-high', rank: 1 },
  medium: { label: 'Medium', text: 'text-priority-medium', rank: 2 },
  low: { label: 'Low', text: 'text-priority-low', rank: 3 },
  none: { label: 'No priority', text: 'text-faint', rank: 4 },
};

export const SPACE_COLORS: Record<SpaceColor, string> = {
  lime: 'bg-lime-500',
  mint: 'bg-mint-400',
  teal: 'bg-teal-500',
  info: 'bg-priority-low',
  warning: 'bg-priority-medium',
  danger: 'bg-priority-urgent',
};

export const SPACE_COLOR_KEYS = Object.keys(SPACE_COLORS) as SpaceColor[];
