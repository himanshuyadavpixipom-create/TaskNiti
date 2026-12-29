import type { Metadata } from 'next';
import { ForgotPasswordForm } from '@/components/marketing/AuthForm';

export const metadata: Metadata = { title: 'Forgot password' };
export default function Page() {
  return <ForgotPasswordForm />;
}
