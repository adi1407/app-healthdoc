/**
 * Runs all SQL files in migrations/ in order. Use: npm run migrate
 */
import path from 'path';
import fs from 'fs';
import { pool } from '../config/database';

const MIGRATIONS_DIR = path.join(process.cwd(), 'migrations');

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

migrate().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
