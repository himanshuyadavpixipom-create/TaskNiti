'use client';

import { LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Page, PageHeader } from '@/components/ui/PageHeader';
import { useToast } from '@/components/ui/Toast';
import { ThemeToggle } from '@/components/shell/ThemeToggle';
import { useStore } from '@/lib/store';
import type { NotificationPrefs } from '@/lib/types';
import { cn } from '@/lib/utils';
import { signOut } from '@/server/actions/auth';
import { changePassword, updateProfile } from '@/server/actions/workspace';
import { Gate } from './Gate';

const INPUT = 'h-11 w-full rounded-lg border border-line-control bg-surface px-3 text-ink';

function Row({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-4 last:border-b-0 sm:px-5">
      <div className="min-w-0 flex-1 basis-56">
        <p className="text-[15px] font-bold text-ink">{title}</p>
        {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn('relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors', checked ? 'bg-primary' : 'bg-line-control/60')}
    >
      <span className={cn('inline-block h-5 w-5 rounded-full bg-white shadow-sm ring-1 ring-black/10 transition-transform', checked ? 'translate-x-[24px]' : 'translate-x-1')} />
    </button>
  );
}

function Field({ id, label, ...props }: { id: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-ink">
        {label}
      </label>
      <input id={id} name={id} className={INPUT} {...props} />
    </div>
  );
}

export function SettingsView() {
  return (
    <Gate>
      <Inner />
    </Gate>
  );
}

function ProfileForm() {
  const { me, reload } = useStore();
  const toast = useToast();

  const submit = async (form: FormData) => {
    const result = await updateProfile({ name: String(form.get('name')), designation: String(form.get('designation')) });
    if (result.ok) {
      toast.show('Profile saved.');
      await reload();
    } else {
      toast.show(result.error, { tone: 'error' });
    }
  };

  return (
    <form action={submit} className="grid gap-3 border-t border-line p-4 sm:grid-cols-2 sm:p-5">
      <Field id="name" label="Full name" defaultValue={me.name} required minLength={2} autoComplete="name" />
      <Field id="designation" label="Job title" defaultValue={me.designation} autoComplete="organization-title" />
      <div className="sm:col-span-2">
        <Button type="submit">Save changes</Button>
      </div>
    </form>
  );
}

function PasswordForm() {
  const toast = useToast();
  const [key, setKey] = useState(0);

  const submit = async (form: FormData) => {
    const result = await changePassword({ current: String(form.get('current')), next: String(form.get('next')) });
    if (result.ok) {
      toast.show('Password changed.');
      setKey((k) => k + 1);
    } else {
      toast.show(result.error, { tone: 'error' });
    }
  };

  return (
    <form key={key} action={submit} className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
      <Field id="current" label="Current password" type="password" required autoComplete="current-password" />
      <Field id="next" label="New password" type="password" required minLength={10} autoComplete="new-password" placeholder="At least 10 characters" />
      <div className="sm:col-span-2">
        <Button type="submit">Change password</Button>
      </div>
    </form>
  );
}

function Inner() {
  const { me, prefs, savePrefs, workspaceName } = useStore();
  const router = useRouter();
  const setPref = (k: keyof NotificationPrefs, v: boolean) => savePrefs({ ...prefs, [k]: v });

  return (
    <Page>
      <PageHeader title="Settings" subtitle="Your profile, notifications and appearance" />

      <div className="mt-6 space-y-6">
        <section aria-labelledby="profile-h">
          <h2 id="profile-h" className="mb-2 text-sm font-bold text-muted">Profile</h2>
          <div className="rounded-xl border border-line bg-surface shadow-xs">
            <div className="flex items-center gap-4 p-4 sm:p-5">
              <Avatar name={me.name} className="h-14 w-14 text-lg" />
              <div className="min-w-0">
                <p className="truncate text-lg font-bold text-ink">{me.name}</p>
                <p className="truncate text-sm text-muted">
                  {workspaceName} · {me.email}
                </p>
              </div>
            </div>
            <ProfileForm />
          </div>
        </section>

        <section aria-labelledby="password-h">
          <h2 id="password-h" className="mb-2 text-sm font-bold text-muted">Password</h2>
          <div className="rounded-xl border border-line bg-surface shadow-xs">
            <PasswordForm />
          </div>
        </section>

        <section aria-labelledby="notif-h">
          <h2 id="notif-h" className="mb-2 text-sm font-bold text-muted">Notifications</h2>
          <div className="rounded-xl border border-line bg-surface shadow-xs">
            <Row title="Email notifications" hint="Get an email for the events below.">
              <Switch label="Email notifications" checked={prefs.email} onChange={(v) => setPref('email', v)} />
            </Row>
            <Row title="Task assigned to me">
              <Switch label="Task assigned to me" checked={prefs.assigned} onChange={(v) => setPref('assigned', v)} />
            </Row>
            <Row title="Review updates">
              <Switch label="Review updates" checked={prefs.review} onChange={(v) => setPref('review', v)} />
            </Row>
          </div>
        </section>

        <section aria-labelledby="look-h">
          <h2 id="look-h" className="mb-2 text-sm font-bold text-muted">Appearance</h2>
          <div className="rounded-xl border border-line bg-surface shadow-xs">
            <Row title="Theme" hint="Switch between light and dark.">
              <ThemeToggle className="border border-line" />
            </Row>
          </div>
        </section>

        <section aria-labelledby="account-h">
          <h2 id="account-h" className="mb-2 text-sm font-bold text-muted">Account</h2>
          <div className="rounded-xl border border-line bg-surface shadow-xs">
            <Row title="Log out" hint="End your session on this device.">
              <Button
                onClick={async () => {
                  await signOut();
                  router.replace('/login');
                }}
              >
                <LogOut size={16} strokeWidth={1.5} /> Log out
              </Button>
            </Row>
          </div>
        </section>
      </div>
    </Page>
  );
}
