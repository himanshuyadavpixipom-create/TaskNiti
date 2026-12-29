'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { BrandLogo } from '@/components/brand/Logo';
import { Button } from '@/components/ui/Button';
import { acceptInvite, createAccount, findCompany, lookupInvite, requestPasswordReset, resetPassword, sendLoginCode, signInWithPassword, verifyLoginCode } from '@/server/actions/auth';

const INPUT = 'h-12 w-full rounded-lg border border-line-control bg-surface px-3.5 text-ink placeholder:text-faint';

function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-5 pb-[calc(var(--safe-bottom)+24px)] pt-[calc(var(--safe-top)+24px)] sm:px-10">
        <Link href="/" aria-label="TaskNiti home" className="self-start">
          <BrandLogo />
        </Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="text-3xl font-extrabold tracking-tight text-ink">{title}</h1>
          <p className="mt-1.5 text-body">{subtitle}</p>
          {children}
        </div>
      </div>

      <aside className="relative hidden overflow-hidden bg-teal-900 lg:flex lg:flex-col lg:justify-center lg:px-16">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-teal-800" aria-hidden="true" />
        <div className="relative max-w-md">
          <p className="text-4xl font-extrabold leading-tight tracking-tight text-white">The right way to work.</p>
          <p className="mt-4 text-lg text-teal-100">Plan, assign and finish work with a team that always knows what comes next.</p>
          <ul className="mt-8 space-y-3 text-teal-100">
            {['List and board views', 'Built-in review step', 'Fast on phone, tablet and desktop'].map((t) => (
              <li key={t} className="flex items-center gap-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-fg">
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 8.5 6.5 12 13 4.5" />
                  </svg>
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}

interface FieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
}

function Field({ id, label, ...props }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">
        {label}
      </label>
      <input id={id} name={id} required className={INPUT} {...props} />
    </div>
  );
}

function PasswordField({ label = 'Password', ...props }: { label?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        <input id="password" name="password" type={show ? 'text' : 'password'} required className={`${INPUT} pr-12`} {...props} />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-muted hover:text-ink">
          {show ? <EyeOff size={18} strokeWidth={1.5} /> : <Eye size={18} strokeWidth={1.5} />}
        </button>
      </div>
    </div>
  );
}

function FormError({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg bg-danger-bg p-3 text-sm text-danger-fg">
      {message}
    </p>
  );
}

function Done({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-8 rounded-lg bg-success-bg p-4 text-success-fg">
      <CheckCircle2 size={20} strokeWidth={1.5} className="mb-2" />
      {children}
    </div>
  );
}

export function LoginFlow({ savedCompany }: { savedCompany: string }) {
  const router = useRouter();
  const [step, setStep] = useState<'company' | 'password' | 'otp'>('company');
  const [company, setCompany] = useState({ name: savedCompany, slug: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await task();
    } catch {
      setError('Something went wrong. Check your connection and try again.');
    }
    setBusy(false);
  };

  const submitCompany = (form: FormData) =>
    run(async () => {
      const result = await findCompany(String(form.get('company')));
      if (!result.ok) return setError(result.error);
      setCompany({ name: result.name, slug: result.slug });
      setStep('password');
    });

  const submitPassword = (form: FormData) =>
    run(async () => {
      const result = await signInWithPassword({ slug: company.slug, email: String(form.get('email')), password: String(form.get('password')) });
      if (!result.ok) return setError(result.error);
      if (!result.otp) return router.replace('/home');
      const sent = await sendLoginCode();
      if (!sent.ok) return setError(sent.error);
      setStep('otp');
    });

  const submitCode = (form: FormData) =>
    run(async () => {
      const result = await verifyLoginCode({ code: String(form.get('code')).trim(), trustDevice: form.get('trust') === 'on' });
      if (!result.ok) return setError(result.error);
      router.replace('/home');
    });

  const resend = () =>
    run(async () => {
      const sent = await sendLoginCode();
      if (!sent.ok) setError(sent.error);
    });

  const back = () => {
    setError('');
    setStep('company');
  };

  if (step === 'company') {
    return (
      <AuthLayout title="Welcome back" subtitle="Enter your company name to continue.">
        <form action={submitCompany} className="mt-8 space-y-4">
          <FormError message={error} />
          <Field id="company" label="Company name" type="text" autoComplete="organization" placeholder="Your company" defaultValue={company.name} autoFocus />
          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={busy}>
            Continue
          </Button>
        </form>
        <p className="mt-6 text-sm text-body">
          New to TaskNiti?{' '}
          <Link href="/signup" className="font-bold text-accent underline underline-offset-4">
            Create an account
          </Link>
        </p>
      </AuthLayout>
    );
  }

  if (step === 'password') {
    return (
      <AuthLayout title={company.name} subtitle="Log in with your email and password.">
        <form action={submitPassword} className="mt-8 space-y-4">
          <FormError message={error} />
          <Field id="email" label="Work email" type="email" autoComplete="email" placeholder="you@company.com" autoFocus />
          <PasswordField autoComplete="current-password" placeholder="Your password" />
          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={busy}>
            Continue
          </Button>
        </form>
        <div className="mt-6 flex items-center justify-between text-sm">
          <button type="button" onClick={back} className="font-bold text-accent underline underline-offset-4">
            Change company
          </button>
          <Link href="/forgot-password" className="font-bold text-accent underline underline-offset-4">
            Forgot password
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Check your email" subtitle="Enter the 6 digit code we sent you. It works for 5 minutes.">
      <form action={submitCode} className="mt-8 space-y-4">
        <FormError message={error} />
        <Field id="code" label="Login code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} placeholder="6 digit code" autoFocus />
        <label className="flex items-center gap-2 text-sm text-body">
          <input type="checkbox" name="trust" className="h-4 w-4 accent-[var(--accent)]" />
          Remember this device for 30 days
        </label>
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={busy}>
          Log in
        </Button>
      </form>
      <button type="button" onClick={resend} disabled={busy} className="mt-6 self-start text-sm font-bold text-accent underline underline-offset-4">
        Send a new code
      </button>
    </AuthLayout>
  );
}

export function SignupForm() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ joined: 'created' | 'requested'; company: string } | null>(null);

  const submit = async (form: FormData) => {
    setBusy(true);
    setError('');
    try {
      const result = await createAccount({ name: String(form.get('name')), email: String(form.get('email')), password: String(form.get('password')), company: String(form.get('company')) });
      if (result.ok) setDone({ joined: result.joined, company: result.company });
      else setError(result.error);
    } catch {
      setError('Something went wrong. Check your connection and try again.');
    }
    setBusy(false);
  };

  if (done) {
    return (
      <AuthLayout title="Account created" subtitle={done.joined === 'created' ? 'Your company is ready.' : 'Your request has been sent.'}>
        <Done>
          {done.joined === 'created' ? (
            <p>
              You own <strong>{done.company}</strong>. Log in with this company name to get started.
            </p>
          ) : (
            <p>
              <strong>{done.company}</strong> already exists, so we asked the company to approve you. You can log in once they do.
            </p>
          )}
        </Done>
        <Link href="/login" className="mt-6 text-sm font-bold text-accent underline underline-offset-4">
          Go to log in
        </Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Create your account" subtitle="Free to start. No credit card needed.">
      <form action={submit} className="mt-8 space-y-4">
        <FormError message={error} />
        <Field id="name" label="Full name" type="text" autoComplete="name" placeholder="Your full name" minLength={2} autoFocus />
        <Field id="company" label="Company name" type="text" autoComplete="organization" placeholder="Your company" minLength={2} />
        <Field id="email" label="Work email" type="email" autoComplete="email" placeholder="you@company.com" />
        <PasswordField autoComplete="new-password" minLength={10} placeholder="At least 10 characters" />
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={busy}>
          Create account
        </Button>
      </form>
      <p className="mt-6 text-sm text-body">
        Already have an account?{' '}
        <Link href="/login" className="font-bold text-accent underline underline-offset-4">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const submit = async (form: FormData) => {
    const result = await requestPasswordReset(String(form.get('email')));
    if (result.ok) setSent(true);
    else setError(result.error);
  };

  return (
    <AuthLayout title="Forgot password" subtitle="We will email you a link to set a new one.">
      {sent ? (
        <Done>
          <p>If that email has an account, the link is on its way.</p>
        </Done>
      ) : (
        <form action={submit} className="mt-8 space-y-4">
          <FormError message={error} />
          <Field id="email" label="Work email" type="email" autoComplete="email" placeholder="you@company.com" autoFocus />
          <Button type="submit" variant="primary" size="lg" className="w-full">
            Send reset link
          </Button>
        </form>
      )}
      <Link href="/login" className="mt-6 text-sm font-bold text-accent underline underline-offset-4">
        Back to log in
      </Link>
    </AuthLayout>
  );
}

export function ResetPasswordForm() {
  const token = useSearchParams().get('token') ?? '';
  const [done, setDone] = useState(false);
  const [error, setError] = useState(token ? '' : 'This link is not valid. Ask for a new one.');

  const submit = async (form: FormData) => {
    const result = await resetPassword({ token, password: String(form.get('password')) });
    if (result.ok) setDone(true);
    else setError(result.error);
  };

  return (
    <AuthLayout title="Set a new password" subtitle="Use at least 10 characters.">
      {done ? (
        <Done>
          <p>Your password has been changed.</p>
        </Done>
      ) : (
        <form action={submit} className="mt-8 space-y-4">
          <FormError message={error} />
          <PasswordField label="New password" autoComplete="new-password" minLength={10} placeholder="At least 10 characters" />
          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={!token}>
            Save password
          </Button>
        </form>
      )}
      <Link href="/login" className="mt-6 text-sm font-bold text-accent underline underline-offset-4">
        Back to log in
      </Link>
    </AuthLayout>
  );
}

export function AcceptInviteForm() {
  const token = useSearchParams().get('token') ?? '';
  const [invite, setInvite] = useState<{ company: string; email: string; name: string; hasAccount: boolean } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [joined, setJoined] = useState('');

  useEffect(() => {
    void lookupInvite(token).then((result) => {
      if (result.ok) setInvite(result);
      else setError(result.error);
    });
  }, [token]);

  const submit = async (form: FormData) => {
    setBusy(true);
    setError('');
    const result = await acceptInvite({ token, name: String(form.get('name')), password: String(form.get('password')) });
    if (result.ok) setJoined(result.company);
    else setError(result.error);
    setBusy(false);
  };

  if (joined) {
    return (
      <AuthLayout title="You are in" subtitle={`You have joined ${joined}.`}>
        <Link href="/login" className="mt-6 text-sm font-bold text-accent underline underline-offset-4">
          Go to log in
        </Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title={invite ? `Join ${invite.company}` : 'Accept invite'} subtitle={invite ? invite.email : 'Checking your invite.'}>
      <div className="mt-8 space-y-4">
        <FormError message={error} />
        {invite && (
          <form action={submit} className="space-y-4">
            <Field id="name" label="Full name" type="text" autoComplete="name" defaultValue={invite.name} minLength={2} />
            <PasswordField
              label={invite.hasAccount ? 'Your TaskNiti password' : 'Create a password'}
              autoComplete={invite.hasAccount ? 'current-password' : 'new-password'}
              minLength={invite.hasAccount ? undefined : 10}
              placeholder={invite.hasAccount ? 'Your password' : 'At least 10 characters'}
            />
            <Button type="submit" variant="primary" size="lg" className="w-full" disabled={busy}>
              Join company
            </Button>
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
