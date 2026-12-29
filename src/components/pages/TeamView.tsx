'use client';

import { Check, ChevronDown, Trash2, UserPlus, X } from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Button, IconButton } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Page, PageHeader } from '@/components/ui/PageHeader';
import { Option, Popover } from '@/components/ui/Popover';
import { Sheet } from '@/components/ui/Sheet';
import { useToast } from '@/components/ui/Toast';
import { canChangeRole, canRemoveMember } from '@/lib/permissions';
import { useStore } from '@/lib/store';
import type { Member, Role } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Gate } from './Gate';

const ROLE_LABEL: Record<Role, string> = { owner: 'Owner', manager: 'Manager', member: 'Employee', client: 'Client' };
const ROLE_HELP: Record<Role, string> = {
  owner: 'Full access',
  manager: 'Creates spaces, reviews and approves',
  member: 'Works on assigned tasks',
  client: 'Sees only shared spaces',
};

export function TeamView() {
  return (
    <Gate>
      <Inner />
    </Gate>
  );
}

function Inner() {
  const { members, tasks, me, isManager, requests, invites, setMemberRole, removeMember, inviteMember, cancelInvite, approveRequest, rejectRequest } = useStore();
  const toast = useToast();
  const [invite, setInvite] = useState(false);
  const [removing, setRemoving] = useState<Member | null>(null);
  const [form, setForm] = useState({ name: '', email: '', designation: '', role: 'member' as Role });
  const [sending, setSending] = useState(false);
  const roleChoices: Role[] = canChangeRole(me.role) ? ['manager', 'member', 'client'] : ['member', 'client'];

  return (
    <Page>
      <PageHeader
        title="Team"
        subtitle={`${members.length} people in your company`}
        actions={
          isManager && (
            <Button variant="primary" onClick={() => setInvite(true)}>
              <UserPlus size={16} strokeWidth={1.75} /> Invite teammate
            </Button>
          )
        }
      />

      {isManager && requests.length > 0 && (
        <section aria-labelledby="requests-h" className="mt-5">
          <h2 id="requests-h" className="mb-2 text-sm font-bold text-muted">Join requests</h2>
          <ul className="overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
            {requests.map((r) => (
              <li key={r.membershipId} className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 last:border-b-0">
                <Avatar name={r.name} className="h-10 w-10 text-sm" />
                <div className="min-w-0 flex-1 basis-40">
                  <p className="truncate text-[15px] font-bold text-ink">{r.name}</p>
                  <p className="truncate text-sm text-muted">{r.email}</p>
                </div>
                <Button onClick={() => rejectRequest(r.membershipId)}>
                  <X size={16} strokeWidth={1.5} /> Decline
                </Button>
                <Button variant="primary" onClick={() => approveRequest(r.membershipId)}>
                  <Check size={16} strokeWidth={1.75} /> Approve
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {isManager && invites.length > 0 && (
        <section aria-labelledby="invites-h" className="mt-5">
          <h2 id="invites-h" className="mb-2 text-sm font-bold text-muted">Pending invites</h2>
          <ul className="overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
            {invites.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 last:border-b-0">
                <div className="min-w-0 flex-1 basis-40">
                  <p className="truncate text-[15px] font-bold text-ink">{i.name || i.email}</p>
                  <p className="truncate text-sm text-muted">
                    {ROLE_LABEL[i.role]} · {i.email}
                  </p>
                </div>
                <Button onClick={() => cancelInvite(i.id)}>Cancel invite</Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ul className="mt-5 overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
        {members.map((m) => {
          const open = tasks.filter((t) => t.assigneeId === m.id && t.status !== 'done').length;
          const isMe = m.id === me.id;
          return (
            <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-4 py-3 last:border-b-0 sm:flex-nowrap">
              <Avatar name={m.name} className="h-10 w-10 text-sm" />
              <div className="min-w-0 flex-1 basis-40">
                <p className="truncate text-[15px] font-bold text-ink">
                  {m.name}
                  {isMe && <span className="ml-2 rounded-md bg-mint-100 px-1.5 py-0.5 text-xs font-semibold text-teal-800 dark:bg-surface-hover dark:text-mint-300">You</span>}
                </p>
                <p className="truncate text-sm text-muted">
                  {m.designation} · {m.email}
                </p>
              </div>
              <p className="hidden w-24 text-sm tabular-nums text-muted sm:block">{open} open</p>
              {canChangeRole(me.role) && !isMe && m.role !== 'owner' ? (
                <Popover
                  align="end"
                  className="w-72"
                  triggerLabel={`Role: ${ROLE_LABEL[m.role]}`}
                  trigger={
                    <button type="button" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-[13px] font-semibold text-body hover:bg-surface-hover pointer-coarse:h-11">
                      {ROLE_LABEL[m.role]} <ChevronDown size={14} strokeWidth={1.5} />
                    </button>
                  }
                >
                  {(['manager', 'member', 'client'] as Role[]).map((r) => (
                    <Option key={r} selected={m.role === r} onSelect={() => setMemberRole(m.id, r)}>
                      <span>
                        <span className="block">{ROLE_LABEL[r]}</span>
                        <span className="block text-xs font-normal text-muted">{ROLE_HELP[r]}</span>
                      </span>
                    </Option>
                  ))}
                </Popover>
              ) : (
                <span className="inline-flex h-9 items-center rounded-lg bg-surface-hover px-3 text-[13px] font-semibold text-body">{ROLE_LABEL[m.role]}</span>
              )}
              {canRemoveMember(me.role, m.role) && !isMe && m.role !== 'owner' ? (
                <IconButton label={`Remove ${m.name}`} onClick={() => setRemoving(m)}>
                  <Trash2 size={17} strokeWidth={1.5} />
                </IconButton>
              ) : (
                <span className="hidden w-9 sm:block" />
              )}
            </li>
          );
        })}
      </ul>

      <Sheet open={invite} onOpenChange={setInvite} title="Invite teammate" description="They get an email with a link to join.">
        <form
          className="space-y-4 px-5 py-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setSending(true);
            const sent = await inviteMember(form.name, form.email, form.role, form.designation);
            setSending(false);
            if (!sent) return;
            toast.show(`Invite sent to ${form.email}.`);
            setForm({ name: '', email: '', designation: '', role: 'member' });
            setInvite(false);
          }}
        >
          {([
            ['name', 'Full name', 'text'],
            ['email', 'Work email', 'email'],
            ['designation', 'Job title', 'text'],
          ] as const).map(([key, label, type]) => (
            <div key={key}>
              <label htmlFor={`inv-${key}`} className="mb-1 block text-sm font-semibold text-ink">
                {label}
              </label>
              <input id={`inv-${key}`} type={type} required={key !== 'designation'} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className="h-11 w-full rounded-lg border border-line-control bg-surface px-3 text-ink" />
            </div>
          ))}
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-ink">Role</legend>
            <div className="grid gap-2">
              {roleChoices.map((r) => (
                <label key={r} className={cn('flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors', form.role === r ? 'border-line-control bg-surface-hover' : 'border-line hover:bg-surface-hover')}>
                  <input type="radio" name="role" checked={form.role === r} onChange={() => setForm({ ...form, role: r })} className="mt-1 accent-[var(--accent)]" />
                  <span>
                    <span className="block text-sm font-bold text-ink">{ROLE_LABEL[r]}</span>
                    <span className="block text-xs text-muted">{ROLE_HELP[r]}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex justify-end gap-2 pt-1">
            <Button onClick={() => setInvite(false)}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={sending || !form.name.trim() || !form.email.trim()}>
              Send invite
            </Button>
          </div>
        </form>
      </Sheet>

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(o) => !o && setRemoving(null)}
        title={`Remove ${removing?.name ?? ''}?`}
        description="Their tasks become unassigned. They lose access immediately."
        confirmLabel="Remove"
        onConfirm={() => {
          if (removing) removeMember(removing.id);
          toast.show('Teammate removed.', { tone: 'info' });
        }}
      />
    </Page>
  );
}
