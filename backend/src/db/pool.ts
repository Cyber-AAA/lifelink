import pg from 'pg';
import { config } from '../config/env.js';

const { Pool } = pg;

let pool: pg.Pool | null = null;

if (config.databaseUrl && config.databaseUrl.trim() !== '') {
  const isLocalhost = config.databaseUrl.includes('localhost') || config.databaseUrl.includes('127.0.0.1');

  pool = new Pool({
    connectionString: config.databaseUrl,
    ssl: isLocalhost ? false : { rejectUnauthorized: false }, // Required for Supabase cloud PostgreSQL
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000,
  });

  pool.on('error', (err) => {
    console.error('⚠️ Unexpected PostgreSQL client error on idle connection:', err.message);
  });
} else {
  console.log('ℹ️ No DATABASE_URL provided. Operating in mock fallback mode until database credentials are added.');
}

export async function query<T extends pg.QueryResultRow = any>(
  text: string,
  params?: any[]
): Promise<pg.QueryResult<T>> {
  if (!pool) {
    throw new Error('Database pool not initialized. DATABASE_URL is missing.');
  }
  return pool.query<T>(text, params);
}

export async function checkDatabaseConnection(): Promise<{ connected: boolean; version?: string; error?: string }> {
  if (!pool) {
    return { connected: false, error: 'DATABASE_URL is not set' };
  }

  try {
    const res = await pool.query('SELECT version(), NOW() as current_time');
    return { connected: true, version: res.rows[0].version };
  } catch (err: any) {
    return { connected: false, error: err.message };
  }
}

export { pool };
