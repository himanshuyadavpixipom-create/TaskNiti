import { describe, expect, it } from 'vitest';
import { devFixedOtp } from './dev-otp';

describe('devFixedOtp', () => {
  it('returns the code in development', () => {
    expect(devFixedOtp({ DEV_FIXED_OTP: '123456', NODE_ENV: 'development' })).toBe('123456');
  });

  it('throws on a production server', () => {
    expect(() => devFixedOtp({ DEV_FIXED_OTP: '123456', NODE_ENV: 'production' })).toThrow();
  });

  it('is off when empty', () => {
    expect(devFixedOtp({ DEV_FIXED_OTP: '', NODE_ENV: 'production' })).toBeUndefined();
  });
});
