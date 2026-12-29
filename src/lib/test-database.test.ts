import { describe, expect, it } from 'vitest';
import { configureTestDatabase } from './test-database';

describe('configureTestDatabase', () => {
  it('never opts in using the application database alone', () => {
    const env = { DATABASE_URL: 'postgres://app' };
    expect(configureTestDatabase(env)).toBeUndefined();
    expect(env.DATABASE_URL).toBe('postgres://app');
  });
  it('refuses the same application and test database', () => {
    expect(() => configureTestDatabase({ DATABASE_URL: 'postgres://app', TASKNITI_TEST_DATABASE_URL: 'postgres://app' })).toThrow();
  });
  it('uses only an explicitly configured separate database', () => {
    const env = { DATABASE_URL: 'postgres://app', TASKNITI_TEST_DATABASE_URL: 'postgres://test' };
    expect(configureTestDatabase(env)).toBe('postgres://test');
    expect(env.DATABASE_URL).toBe('postgres://test');
  });
});
