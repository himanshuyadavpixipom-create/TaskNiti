'use client';

import { CheckCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Page, PageHeader } from '@/components/ui/PageHeader';
import { NotificationList } from '@/components/shell/Notifications';
import { useStore } from '@/lib/store';
import { Gate } from './Gate';

export function InboxView() {
  return (
    <Gate>
      <Inner />
    </Gate>
  );
}

function Inner() {
  const { notifications, me, markNotificationsRead } = useStore();
  const unread = notifications.filter((n) => n.userId === me.id && !n.read).length;
  return (
    <Page>
      <PageHeader
        title="Inbox"
        subtitle={unread ? `${unread} unread` : 'Nothing new'}
        actions={
          unread > 0 && (
            <Button onClick={() => markNotificationsRead()}>
              <CheckCheck size={16} strokeWidth={1.5} /> Mark all as read
            </Button>
          )
        }
      />
      <div className="mt-5 overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
        <NotificationList />
      </div>
    </Page>
  );
}
