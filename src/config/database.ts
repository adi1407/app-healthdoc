import { Pool, PoolClient } from 'pg';
import { env } from './env';

const pool = new Pool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err: Error) => {
  console.error('Unexpected PostgreSQL pool error:', err);
});

/**
 * Tests the database connection by running a simple query.
 * @returns Promise that resolves if the connection is healthy, rejects on failure.
 */
export async function testConnection(): Promise<void> {
  let client: PoolClient | null = null;
  try {
    client = await pool.connect();
    await client.query('SELECT 1');
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown database error';
    const code = err && typeof err === 'object' && 'code' in err ? (err as { code: string }).code : undefined;
    throw new Error(`Database connection failed: ${message}${code ? ` (code: ${code})` : ''}`);
  } finally {
    client?.release();
  }
}

export { pool };
export default pool;
