/** Fixed login code for development. Refuses to run on a live server, where it would open every account. */
export function devFixedOtp(env: Record<string, string | undefined> = process.env) {
  const otp = env.DEV_FIXED_OTP || undefined;
  if (otp && env.NODE_ENV === 'production' && env.NEXT_PHASE !== 'phase-production-build') {
    throw new Error('DEV_FIXED_OTP must be empty in production.');
  }
  return otp;
}
