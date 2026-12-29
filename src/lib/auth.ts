import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { nextCookies } from 'better-auth/next-js';
import { twoFactor } from 'better-auth/plugins';
import { db } from '@/db';
import * as schema from '@/db/schema';
import { devFixedOtp } from './dev-otp';
import { sendMail } from './mail';

const fixedOtp = devFixedOtp();

export const auth = betterAuth({
  appName: 'TaskNiti',
  database: drizzleAdapter(db, { provider: 'pg', schema }),
  trustedOrigins: process.env.BETTER_AUTH_URL ? [process.env.BETTER_AUTH_URL] : [],
  // Login runs only through src/server/actions/auth.ts, which adds the company check and rate limits.
  disabledPaths: [
    '/sign-up/email',
    '/sign-in/email',
    '/request-password-reset',
    '/reset-password',
    '/two-factor/send-otp',
    '/two-factor/verify-otp',
    '/two-factor/enable',
    '/two-factor/disable',
    '/two-factor/get-totp-uri',
    '/two-factor/verify-totp',
    '/two-factor/generate-backup-codes',
    '/two-factor/verify-backup-code',
  ],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    autoSignIn: false,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await sendMail({
        to: user.email,
        subject: 'Reset your TaskNiti password',
        heading: 'Reset your password',
        body: 'This link works for one hour. Ignore this email if you did not ask for it.',
        action: { label: 'Reset password', url },
      });
    },
  },
  databaseHooks: {
    user: { create: { before: async (user) => ({ data: { ...user, twoFactorEnabled: true } }) } },
  },
  plugins: [
    twoFactor({
      otpOptions: {
        period: 5,
        digits: 6,
        allowedAttempts: 5,
        storeOTP: fixedOtp ? { encrypt: async () => fixedOtp, decrypt: async (value) => value } : 'hashed',
        sendOTP: async ({ user, otp }) => {
          if (fixedOtp) return;
          await sendMail({
            to: user.email,
            subject: `${otp} is your TaskNiti login code`,
            heading: 'Your login code',
            body: `Enter ${otp} to log in. It works for 5 minutes.`,
          });
        },
      },
    }),
    nextCookies(),
  ],
});
