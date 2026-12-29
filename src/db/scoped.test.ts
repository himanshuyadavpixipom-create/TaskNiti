import 'dotenv/config';
import { configureTestDatabase } from '@/lib/test-database';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const url = configureTestDatabase();
if (!url) console.warn('Skipping workspace isolation tests: TASKNITI_TEST_DATABASE_URL is missing.');

describe.skipIf(!url)('workspace isolation', () => {
  let cleanup: () => Promise<void>;
  let a: Awaited<ReturnType<typeof import('./scoped')['scoped']>>;
  let b: typeof a;
  let taskId: string;
  let projectId: string;

  beforeAll(async () => {
    const { db, pool } = await import('./index');
    const { workspaces } = await import('./schema');
    const { inArray } = await import('drizzle-orm');
    const { scoped } = await import('./scoped');
    const stamp = crypto.randomUUID();
    const [wa, wb] = await db
      .insert(workspaces)
      .values([
        { name: 'Isolation A', slug: `test-a-${stamp}` },
        { name: 'Isolation B', slug: `test-b-${stamp}` },
      ])
      .returning();
    a = scoped(wa.id);
    b = scoped(wb.id);
    const project = await a.createProject({ name: 'Secret space' });
    projectId = project.id;
    taskId = (await a.createTask({ projectId, title: 'Secret task' })).id;
    cleanup = async () => {
      await db.delete(workspaces).where(inArray(workspaces.id, [wa.id, wb.id]));
      await pool.end();
    };
  });

  afterAll(() => cleanup?.());

  it('hides data from the other company', async () => {
    expect(await b.listTasks()).toEqual([]);
    expect(await b.listProjects()).toEqual([]);
    expect(await b.getTask(taskId)).toBeUndefined();
    expect(await b.getProject(projectId)).toBeUndefined();
  });

  it('blocks edits and deletes from the other company', async () => {
    expect(await b.updateTask(taskId, { title: 'Hacked' })).toBeUndefined();
    expect(await b.deleteTask(taskId)).toBe(false);
    expect(await b.updateProject(projectId, { name: 'Hacked' })).toBeUndefined();
    expect(await b.deleteProject(projectId)).toBe(false);
    expect((await a.getTask(taskId))?.title).toBe('Secret task');
  });

  it('refuses a task or comment that points at the other company', async () => {
    await expect(b.createTask({ projectId, title: 'Cross company' })).rejects.toThrow();
    await expect(b.createSubtask({ taskId, title: 'Cross company' })).rejects.toThrow();
  });
});
