/** Fixed login code for development only; never allow it in a production build or server. */
export function devFixedOtp(env: Record<string, string | undefined> = process.env) {
  const otp = env.DEV_FIXED_OTP || undefined;
  if (otp && env.NODE_ENV === 'production') {
    throw new Error('DEV_FIXED_OTP must be empty in production.');
  }
  if (otp && !/^\d{6}$/.test(otp)) {
    throw new Error('DEV_FIXED_OTP must be exactly six digits.');
  }
  return otp;
}
