/** Integration tests must explicitly opt in to an isolated test database. */
export function configureTestDatabase(env: Record<string, string | undefined> = process.env) {
  const url = env.TASKNITI_TEST_DATABASE_URL?.trim();
  if (!url) return undefined;
  if (url === env.DATABASE_URL?.trim()) {
    throw new Error('TASKNITI_TEST_DATABASE_URL must differ from the application DATABASE_URL.');
  }
  env.DATABASE_URL = url;
  return url;
}
