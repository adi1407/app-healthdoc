import { pool } from '../../config/database';
import { User } from './auth.types';

export async function findUserByPhone(phone: string): Promise<User | null> {
  const result = await pool.query<User>(
    'SELECT id, phone, created_at, updated_at FROM users WHERE phone = $1',
    [phone]
  );
  
  if (result.rows.length === 0) {
    return null;
  }
  
  return result.rows[0];
}

export async function createUser(phone: string): Promise<User> {
  const result = await pool.query<User>(
    'INSERT INTO users (phone) VALUES ($1) RETURNING id, phone, created_at, updated_at',
    [phone]
  );
  
  if (result.rows.length === 0) {
    throw new Error('Failed to create user');
  }
  
  return result.rows[0];
}
