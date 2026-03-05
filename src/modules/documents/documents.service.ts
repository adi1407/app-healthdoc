import { NotFoundError, BadRequestError } from '../../errors/http-errors';
import { getPresignedPutUrlForDocument, getPresignedGetUrl } from '../../services/s3.service';
import * as documentsRepository from './documents.repository';

const FILE_TYPE_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
};

function safeFilename(doc: { file_type: string; title?: string | null; category: string }): string {
  const ext = FILE_TYPE_EXT[doc.file_type] || 'bin';
  const base = (doc.title || doc.category || 'document').replace(/[^a-zA-Z0-9-_.\s]/g, '_').replace(/\s+/g, '_').slice(0, 80) || 'document';
  return `${base}.${ext}`;
}

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
const CATEGORIES = ['lab', 'prescription', 'consultation', 'other'] as const;

export type DocumentCategory = (typeof CATEGORIES)[number];

function isValidCategory(cat: string): cat is DocumentCategory {
  return CATEGORIES.includes(cat as DocumentCategory);
}

export async function getDocumentPresign(userId: string, contentType: string) {
  return getPresignedPutUrlForDocument(userId, contentType);
}

export async function createDocument(
  userId: string,
  data: {
    objectKey: string;
    fileUrl: string;
    fileType: string;
    fileSizeBytes?: number | null;
    category: string;
    title?: string | null;
    doctorOrHospital?: string | null;
    documentDate?: string | null;
    recipientId?: string | null;
  }
) {
  if (!data.objectKey || !data.fileUrl || !data.fileType || !data.category) {
    throw new BadRequestError('objectKey, fileUrl, fileType, and category are required');
  }
  if (!isValidCategory(data.category)) {
    throw new BadRequestError(`Invalid category. Use: ${CATEGORIES.join(', ')}`);
  }
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
  const normalized = data.fileType.split(';')[0].trim().toLowerCase();
  if (!allowedTypes.includes(normalized)) {
    throw new BadRequestError('Invalid file type. Use JPEG, PNG, WebP, or PDF');
  }
  if (
    data.fileSizeBytes !== undefined &&
    data.fileSizeBytes !== null &&
    (typeof data.fileSizeBytes !== 'number' || data.fileSizeBytes < 0 || data.fileSizeBytes > MAX_FILE_SIZE_BYTES)
  ) {
    throw new BadRequestError(`File size must be between 0 and ${MAX_FILE_SIZE_BYTES / 1024 / 1024}MB`);
  }
  return documentsRepository.createDocument({
    userId,
    recipientId: data.recipientId,
    objectKey: data.objectKey,
    fileUrl: data.fileUrl,
    fileType: normalized,
    fileSizeBytes: data.fileSizeBytes,
    category: data.category,
    title: data.title,
    doctorOrHospital: data.doctorOrHospital,
    documentDate: data.documentDate,
  });
}

export async function getDocument(userId: string, id: string) {
  const doc = await documentsRepository.findDocumentById(id, userId);
  if (!doc) throw new NotFoundError('Document not found');
  const filename = safeFilename(doc);
  const viewUrl = getPresignedGetUrl(doc.file_url, undefined, {
    responseContentType: doc.file_type,
    responseContentDisposition: `inline; filename="${filename}"`,
  });
  const downloadUrl = getPresignedGetUrl(doc.file_url, undefined, {
    responseContentType: doc.file_type,
    responseContentDisposition: `attachment; filename="${filename}"`,
  });
  return {
    ...mapDocToResponse(doc),
    viewUrl: viewUrl ?? undefined,
    downloadUrl: downloadUrl ?? undefined,
  };
}

export async function listDocuments(
  userId: string,
  options?: { recipientId?: string | null; category?: string; limit?: number; offset?: number }
) {
  const docs = await documentsRepository.findDocumentsByUserId(userId, options);
  return docs.map(mapDocToResponse);
}

export async function deleteDocument(userId: string, id: string) {
  const deleted = await documentsRepository.deleteDocumentById(id, userId);
  if (!deleted) throw new NotFoundError('Document not found');
}

export async function getDocumentStats(
  userId: string,
  options?: { recipientId?: string | null }
) {
  const total = await documentsRepository.countDocumentsByUserId(userId, options);
  const recent = await documentsRepository.findDocumentsByUserId(userId, {
    limit: 1,
    recipientId: options?.recipientId,
  });
  const lastUpload = recent[0]?.created_at ?? null;
  return { total, lastUpload };
}

function mapDocToResponse(doc: documentsRepository.HealthDocument) {
  return {
    id: doc.id,
    userId: doc.user_id,
    recipientId: doc.recipient_id ?? undefined,
    objectKey: doc.object_key,
    fileUrl: doc.file_url,
    fileType: doc.file_type,
    fileSizeBytes: doc.file_size_bytes ?? undefined,
    category: doc.category,
    title: doc.title ?? undefined,
    doctorOrHospital: doc.doctor_or_hospital ?? undefined,
    documentDate: doc.document_date ?? undefined,
    createdAt: doc.created_at,
    updatedAt: doc.updated_at,
  };
}
