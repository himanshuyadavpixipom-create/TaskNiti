import 'dotenv/config';
import { configureTestDatabase } from '@/lib/test-database';
import { afterAll, describe, expect, it, vi } from 'vitest';

vi.mock('@/db', () => import('../db/index'));
vi.mock('@/db/schema', () => import('../db/schema'));

describe.skipIf(!configureTestDatabase())('allowRequest', () => {
  const key = `test:${crypto.randomUUID()}`;

  afterAll(async () => {
    const { db, pool } = await import('../db/index');
    const { rateLimits } = await import('../db/schema');
    const { eq } = await import('drizzle-orm');
    await db.delete(rateLimits).where(eq(rateLimits.key, key));
    await pool.end();
  });

  it('blocks after the limit and resets after the window', async () => {
    const { allowRequest } = await import('./rate-limit');
    const { db } = await import('../db/index');
    const { rateLimits } = await import('../db/schema');
    const { eq, sql } = await import('drizzle-orm');
    // Use a realistic window so network latency cannot expire it mid-test.
    expect(await allowRequest(key, 2, 60)).toBe(true);
    expect(await allowRequest(key, 2, 60)).toBe(true);
    expect(await allowRequest(key, 2, 60)).toBe(false);
    // Expire only our synthetic record using the database clock.
    await db.update(rateLimits).set({ resetAt: sql`now() - interval '1 second'` }).where(eq(rateLimits.key, key));
    expect(await allowRequest(key, 2, 60)).toBe(true);
  });
});
