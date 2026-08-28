import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { exposureSchema } from './schema';

let pool: Pool | null = null;
let database: NodePgDatabase<typeof exposureSchema> | null = null;

export function exposureFeatureConfigured(): boolean {
  return process.env.EAGLE_EYE_EXPOSURE_ENABLED === 'true' && Boolean(process.env.DATABASE_URL);
}

export function getExposureDatabase(): NodePgDatabase<typeof exposureSchema> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('Exposure database is not configured.');
  if (!pool) {
    pool = new Pool({
      connectionString,
      max: 8,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
      ssl: process.env.NODE_ENV === 'production' && !/localhost|eagle-eye-db/.test(connectionString)
        ? { rejectUnauthorized: true }
        : undefined,
    });
  }
  if (!database) database = drizzle(pool, { schema: exposureSchema });
  return database;
}

export async function closeExposureDatabaseForTests(): Promise<void> {
  if (pool) await pool.end();
  pool = null;
  database = null;
}

