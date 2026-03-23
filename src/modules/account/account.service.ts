import { NotFoundError, BadRequestError } from '../../errors/http-errors';
import { pool } from '../../config/database';
import * as authRepository from '../auth/auth.repository';
import * as documentsRepository from '../documents/documents.repository';

const EXPORT_DOCS_LIMIT = 5000;

export interface ExportProfile {
  id: string;
  phone: string;
  name?: string | null;
  email?: string | null;
  gender?: string | null;
  address?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ExportDocument {
  id: string;
  category: string;
  title: string | null;
  doctorOrHospital: string | null;
  documentDate: string | null;
  fileType: string;
  createdAt: string;
}

export interface ExportData {
  exportedAt: string;
  profile: ExportProfile;
  documents: ExportDocument[];
}

export async function exportUserData(userId: string): Promise<ExportData> {
  const user = await authRepository.findUserById(userId);
  if (!user) throw new NotFoundError('User not found');

  const docs = await documentsRepository.findDocumentsByUserIdForExport(userId, EXPORT_DOCS_LIMIT);

  return {
    exportedAt: new Date().toISOString(),
    profile: {
      id: user.id,
      phone: user.phone ?? '',
      name: user.name ?? undefined,
      email: user.email ?? undefined,
      gender: user.gender ?? undefined,
      address: user.address ?? undefined,
      createdAt: user.created_at instanceof Date ? user.created_at.toISOString() : String(user.created_at),
      updatedAt: user.updated_at instanceof Date ? user.updated_at.toISOString() : String(user.updated_at),
    },
    documents: docs.map((d) => ({
      id: d.id,
      category: d.category,
      title: d.title ?? null,
      doctorOrHospital: d.doctor_or_hospital ?? null,
      documentDate: d.document_date ?? null,
      fileType: d.file_type,
      createdAt: d.created_at instanceof Date ? d.created_at.toISOString() : String(d.created_at),
    })),
  };
}

export async function deleteAccount(userId: string, confirmation: string): Promise<void> {
  if (confirmation !== 'DELETE') {
    throw new BadRequestError('Invalid confirmation. Send confirmation: "DELETE"');
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM health_documents WHERE user_id = $1', [userId]);
    const userResult = await client.query('DELETE FROM users WHERE id = $1 RETURNING id', [userId]);
    await client.query('COMMIT');
    if (userResult.rowCount === 0) throw new NotFoundError('User not found');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}
