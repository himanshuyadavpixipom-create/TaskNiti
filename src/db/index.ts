import { Pool } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import * as schema from './schema';

// next build imports this file without needing a live database.
if (!process.env.DATABASE_URL && process.env.NEXT_PHASE !== 'phase-production-build') {
  throw new Error('DATABASE_URL is missing. Add your Neon pooled connection string to .env.');
}

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle(pool, { schema });
