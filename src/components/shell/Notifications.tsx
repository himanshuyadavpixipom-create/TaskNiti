'use client';

import { Bell, CheckCheck } from 'lucide-react';
import { useStore } from '@/lib/store';
import { cn, relativeTime } from '@/lib/utils';
import { Popover, usePopoverClose } from '@/components/ui/Popover';
import { IconButton } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { useOverlays } from './Overlays';

export function NotificationList({ onPick }: { onPick?: () => void }) {
  const { notifications, me, markNotificationsRead } = useStore();
  const { openTask } = useOverlays();
  const mine = notifications.filter((n) => n.userId === me.id);

  if (!mine.length) {
    return <EmptyState icon={<Bell size={22} strokeWidth={1.5} />} title="You're all caught up" hint="New assignments and review requests show up here." />;
  }
  return (
    <ul className="divide-y divide-line">
      {mine.map((n) => (
        <li key={n.id}>
          <button
            type="button"
            onClick={() => {
              markNotificationsRead([n.id]);
              if (n.taskId) openTask(n.taskId);
              onPick?.();
            }}
            className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-hover pointer-coarse:py-4"
          >
            <span className={cn('mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-accent')} aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-ink">
                {n.title}
                {!n.read && <span className="sr-only"> (unread)</span>}
              </span>
              <span className="mt-0.5 block text-sm text-body">{n.body}</span>
              <span className="mt-1 block text-xs text-muted">{relativeTime(n.createdAt)}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function BellBody() {
  const close = usePopoverClose();
  const { notifications, me, markNotificationsRead } = useStore();
  const hasUnread = notifications.some((n) => n.userId === me.id && !n.read);
  return (
    <div className="-m-1.5">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <p className="text-sm font-bold text-ink">Notifications</p>
        {hasUnread && (
          <button type="button" onClick={() => markNotificationsRead()} className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline">
            <CheckCheck size={14} strokeWidth={1.5} /> Mark all as read
          </button>
        )}
      </div>
      <div className="max-h-[360px] overflow-y-auto">
        <NotificationList onPick={close} />
      </div>
    </div>
  );
}

export function BellButton() {
  const { notifications, me } = useStore();
  const unread = notifications.filter((n) => n.userId === me.id && !n.read).length;
  return (
    <Popover
      align="end"
      className="w-[min(380px,calc(100vw-24px))] p-1.5"
      triggerLabel={unread ? `Notifications, ${unread} unread` : 'Notifications'}
      trigger={
        <IconButton label={unread ? `Notifications, ${unread} unread` : 'Notifications'} className="relative">
          <Bell size={19} strokeWidth={1.5} />
          {unread > 0 && <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-danger-fg ring-2 ring-canvas dark:bg-priority-urgent" />}
        </IconButton>
      }
    >
      <BellBody />
    </Popover>
  );
}
