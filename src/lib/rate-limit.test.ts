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
    expect(await allowRequest(key, 2, 1)).toBe(true);
    expect(await allowRequest(key, 2, 1)).toBe(true);
    expect(await allowRequest(key, 2, 1)).toBe(false);
    await new Promise((r) => setTimeout(r, 1200));
    expect(await allowRequest(key, 2, 1)).toBe(true);
  });
});
