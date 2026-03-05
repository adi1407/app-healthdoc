import { pool } from '../../config/database';

export interface HealthDocument {
  id: string;
  user_id: string;
  recipient_id: string | null;
  object_key: string;
  file_url: string;
  file_type: string;
  file_size_bytes: number | null;
  category: string;
  title: string | null;
  doctor_or_hospital: string | null;
  document_date: string | null;
  created_at: string;
  updated_at: string;
}

const DOC_COLS =
  'id, user_id, recipient_id, object_key, file_url, file_type, file_size_bytes, category, title, doctor_or_hospital, document_date, created_at, updated_at';

export async function createDocument(data: {
  userId: string;
  recipientId?: string | null;
  objectKey: string;
  fileUrl: string;
  fileType: string;
  fileSizeBytes?: number | null;
  category: string;
  title?: string | null;
  doctorOrHospital?: string | null;
  documentDate?: string | null;
}): Promise<HealthDocument> {
  const result = await pool.query<HealthDocument>(
    `INSERT INTO health_documents (user_id, recipient_id, object_key, file_url, file_type, file_size_bytes, category, title, doctor_or_hospital, document_date)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING ${DOC_COLS}`,
    [
      data.userId,
      data.recipientId ?? null,
      data.objectKey,
      data.fileUrl,
      data.fileType,
      data.fileSizeBytes ?? null,
      data.category,
      data.title ?? null,
      data.doctorOrHospital ?? null,
      data.documentDate ?? null,
    ]
  );
  if (result.rows.length === 0) throw new Error('Failed to create document');
  return result.rows[0];
}

export async function findDocumentById(id: string, userId: string): Promise<HealthDocument | null> {
  const result = await pool.query<HealthDocument>(
    `SELECT ${DOC_COLS} FROM health_documents WHERE id = $1 AND user_id = $2`,
    [id, userId]
  );
  return result.rows[0] ?? null;
}

export async function findDocumentsByUserId(
  userId: string,
  options?: { recipientId?: string | null; category?: string; limit?: number; offset?: number }
): Promise<HealthDocument[]> {
  let query = `SELECT ${DOC_COLS} FROM health_documents WHERE user_id = $1`;
  const params: unknown[] = [userId];
  let i = 2;
  if (options?.recipientId !== undefined) {
    if (options.recipientId === null) {
      query += ` AND recipient_id IS NULL`;
    } else {
      query += ` AND recipient_id = $${i++}`;
      params.push(options.recipientId);
    }
  }
  if (options?.category) {
    query += ` AND category = $${i++}`;
    params.push(options.category);
  }
  query += ` ORDER BY created_at DESC`;
  const limit = Math.min(options?.limit ?? 50, 100);
  const offset = options?.offset ?? 0;
  query += ` LIMIT $${i++} OFFSET $${i++}`;
  params.push(limit, offset);
  const result = await pool.query<HealthDocument>(query, params);
  return result.rows;
}

export async function countDocumentsByUserId(
  userId: string,
  options?: { recipientId?: string | null; category?: string }
): Promise<number> {
  let query = 'SELECT COUNT(*)::int as count FROM health_documents WHERE user_id = $1';
  const params: unknown[] = [userId];
  let i = 2;
  if (options?.recipientId !== undefined) {
    if (options.recipientId === null) {
      query += ' AND recipient_id IS NULL';
    } else {
      query += ` AND recipient_id = $${i++}`;
      params.push(options.recipientId);
    }
  }
  if (options?.category) {
    query += ` AND category = $${i++}`;
    params.push(options.category);
  }
  const result = await pool.query<{ count: number }>(query, params);
  return result.rows[0]?.count ?? 0;
}

export async function deleteDocumentById(id: string, userId: string): Promise<boolean> {
  const result = await pool.query(
    'DELETE FROM health_documents WHERE id = $1 AND user_id = $2 RETURNING id',
    [id, userId]
  );
  return result.rowCount !== null && result.rowCount > 0;
}

const EXPORT_DOC_COLS = 'id, category, title, doctor_or_hospital, document_date, file_type, created_at';

export async function findDocumentsByUserIdForExport(
  userId: string,
  limit = 5000
): Promise<Array<Pick<HealthDocument, 'id' | 'category' | 'title' | 'doctor_or_hospital' | 'document_date' | 'file_type' | 'created_at'>>> {
  const result = await pool.query(
    `SELECT ${EXPORT_DOC_COLS} FROM health_documents WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2`,
    [userId, limit]
  );
  return result.rows;
}
