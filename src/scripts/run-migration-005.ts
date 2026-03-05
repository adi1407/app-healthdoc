/**
 * Run migration 005 only. Execute: npx ts-node -r dotenv/config src/scripts/run-migration-005.ts
 */
import path from 'path';
import fs from 'fs';
import { pool } from '../config/database';

async function run() {
  const sqlPath = path.join(process.cwd(), 'migrations', '005_alter_recipient_id_to_varchar.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');
  await pool.query(sql);
  console.log('Migration 005 completed: recipient_id changed to VARCHAR(64)');
  await pool.end();
}

run().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
