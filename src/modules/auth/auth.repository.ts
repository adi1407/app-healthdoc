import { pool } from '../../config/database';
import { User } from './auth.types';
import type { GoogleTokenPayload } from './google-verify';
import type { FirebaseTokenPayload } from './firebase-verify';

const USER_COLS = 'id, phone, google_id, firebase_uid, name, email, avatar_url, gender, address, created_at, updated_at';

export async function findUserByPhone(phone: string): Promise<User | null> {
  const result = await pool.query<User>(
    `SELECT ${USER_COLS} FROM users WHERE phone = $1`,
    [phone]
  );
  if (result.rows.length === 0) return null;
  return result.rows[0];
}

export async function findUserById(id: string): Promise<User | null> {
  const result = await pool.query<User>(
    `SELECT ${USER_COLS} FROM users WHERE id = $1`,
    [id]
  );
  if (result.rows.length === 0) return null;
  return result.rows[0];
}

export async function findUserByGoogleId(googleId: string): Promise<User | null> {
  const result = await pool.query<User>(
    `SELECT ${USER_COLS} FROM users WHERE google_id = $1`,
    [googleId]
  );
  if (result.rows.length === 0) return null;
  return result.rows[0];
}

export async function findUserByFirebaseUid(firebaseUid: string): Promise<User | null> {
  const result = await pool.query<User>(
    `SELECT ${USER_COLS} FROM users WHERE firebase_uid = $1`,
    [firebaseUid]
  );
  if (result.rows.length === 0) return null;
  return result.rows[0];
}

function defaultNameFromPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return `User ${digits.slice(-4)}`;
}

export async function createUser(phone: string): Promise<User> {
  const defaultName = defaultNameFromPhone(phone);
  const result = await pool.query<User>(
    `INSERT INTO users (phone, name) VALUES ($1, $2) RETURNING ${USER_COLS}`,
    [phone, defaultName]
  );
  if (result.rows.length === 0) throw new Error('Failed to create user');
  return result.rows[0];
}

export async function createUserFromGoogle(payload: GoogleTokenPayload): Promise<User> {
  const name = payload.name || payload.given_name || payload.family_name || 'Google User';
  const result = await pool.query<User>(
    `INSERT INTO users (google_id, name, email, avatar_url, gender, phone) VALUES ($1, $2, $3, $4, $5, NULL)
     RETURNING ${USER_COLS}`,
    [
      payload.sub,
      name,
      payload.email ?? null,
      payload.picture ?? null,
      payload.gender ?? null,
    ]
  );
  if (result.rows.length === 0) throw new Error('Failed to create user from Google');
  return result.rows[0];
}

export async function createUserFromFirebase(payload: FirebaseTokenPayload): Promise<User> {
  const name = payload.name || 'Firebase User';
  const result = await pool.query<User>(
    `INSERT INTO users (firebase_uid, name, email, avatar_url, phone) VALUES ($1, $2, $3, $4, NULL)
     RETURNING ${USER_COLS}`,
    [payload.uid, name, payload.email ?? null, payload.picture ?? null]
  );
  if (result.rows.length === 0) throw new Error('Failed to create user from Firebase');
  return result.rows[0];
}

export async function updateUserProfile(
  id: string,
  updates: { name?: string; email?: string; avatar_url?: string; gender?: string; address?: string }
): Promise<User> {
  const fields: string[] = [];
  const values: unknown[] = [];
  let i = 1;
  if (updates.name !== undefined) {
    fields.push(`name = $${i++}`);
    values.push(updates.name || null);
  }
  if (updates.email !== undefined) {
    fields.push(`email = $${i++}`);
    values.push(updates.email || null);
  }
  if (updates.avatar_url !== undefined) {
    fields.push(`avatar_url = $${i++}`);
    values.push(updates.avatar_url || null);
  }
  if (updates.gender !== undefined) {
    fields.push(`gender = $${i++}`);
    values.push(updates.gender || null);
  }
  if (updates.address !== undefined) {
    fields.push(`address = $${i++}`);
    values.push(updates.address || null);
  }
  if (fields.length === 0) {
    const user = await findUserById(id);
    if (!user) throw new Error('User not found');
    return user;
  }
  fields.push(`updated_at = now()`);
  values.push(id);
  const result = await pool.query<User>(
    `UPDATE users SET ${fields.join(', ')} WHERE id = $${i} RETURNING ${USER_COLS}`,
    values
  );
  if (result.rows.length === 0) throw new Error('User not found');
  return result.rows[0];
}

export async function updatePhone(userId: string, newPhone: string): Promise<User> {
  const existing = await findUserByPhone(newPhone);
  if (existing && existing.id !== userId) {
    throw new Error('Phone already registered');
  }
  const result = await pool.query<User>(
    `UPDATE users SET phone = $1, updated_at = now() WHERE id = $2 RETURNING ${USER_COLS}`,
    [newPhone, userId]
  );
  if (result.rows.length === 0) throw new Error('User not found');
  return result.rows[0];
}
