/**
 * Runs all SQL files in migrations/ in order. Use: npm run migrate
 */
import path from 'path';
import fs from 'fs';
import { pool } from '../config/database';

const MIGRATIONS_DIR = path.join(__dirname, '..', '..', 'migrations');

async function migrate(): Promise<void> {
  if (!fs.existsSync(MIGRATIONS_DIR)) {
    console.error('Migrations folder not found:', MIGRATIONS_DIR);
    process.exit(1);
  }
  const files = fs.readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  if (files.length === 0) {
    console.log('No migration files found.');
    return;
  }
  const client = await pool.connect();
  try {
    for (const file of files) {
      const filePath = path.join(MIGRATIONS_DIR, file);
      const sql = fs.readFileSync(filePath, 'utf8');
      console.log('Running', file);
      await client.query(sql);
    }
    console.log('Migrations completed.');
  } finally {
    client.release();
    await pool.end();
  }
}

function getErrorMessage(err: unknown): string {
  if (err instanceof Error) {
    const agg = err as Error & { errors?: unknown[] };
    if (agg.errors && Array.isArray(agg.errors) && agg.errors.length > 0) {
      const first = agg.errors[0];
      return getErrorMessage(first);
    }
    return err.message || '(no message)';
  }
  return String(err);
}

migrate().catch((err) => {
  const msg = getErrorMessage(err);
  console.error('Migration failed:', msg);
  if (msg.includes('ECONNREFUSED') || msg.includes('connect')) {
    console.error('Tip: Ensure PostgreSQL is running and DB_HOST/DB_PORT in .env are correct (e.g. DB_HOST=127.0.0.1).');
  }
  if (err instanceof Error && err.stack) console.error(err.stack);
  process.exit(1);
});
