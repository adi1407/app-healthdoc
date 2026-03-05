import crypto from 'crypto';
import { S3 } from 'aws-sdk';
import { env } from '../config/env';
import { BadRequestError } from '../errors/http-errors';

const ALLOWED_CONTENT_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const DOCUMENT_CONTENT_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const PRESIGN_EXPIRY = 300; // 5 minutes for PUT
const PRESIGN_GET_EXPIRY = 3600; // 1 hour for GET

function getS3Client(): S3 {
  if (!env.S3_BUCKET_NAME || !env.AWS_ACCESS_KEY_ID || !env.AWS_SECRET_ACCESS_KEY) {
    throw new BadRequestError('S3 is not configured for avatar uploads');
  }
  return new S3({
    region: env.AWS_REGION,
    accessKeyId: env.AWS_ACCESS_KEY_ID,
    secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
  });
}

function getExtensionFromContentType(contentType: string): string {
  const map: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  };
  return map[contentType] || 'jpg';
}

function getDocumentExtension(contentType: string): string {
  const map: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'application/pdf': 'pdf',
  };
  return map[contentType] || 'jpg';
}

export interface DocumentPresignResult {
  uploadUrl: string;
  fileUrl: string;
  objectKey: string;
}

export function getPresignedPutUrlForDocument(userId: string, contentType: string): DocumentPresignResult {
  const normalized = contentType.split(';')[0].trim().toLowerCase();
  if (!DOCUMENT_CONTENT_TYPES.includes(normalized)) {
    throw new BadRequestError('Invalid document type. Use JPEG, PNG, WebP, or PDF');
  }
  const s3 = getS3Client();
  const ext = getDocumentExtension(normalized);
  const objectKey = `${env.S3_DOCUMENTS_PREFIX}/${userId}/${crypto.randomUUID()}.${ext}`;
  const uploadContentType = 'application/octet-stream';
  const uploadUrl = s3.getSignedUrl('putObject', {
    Bucket: env.S3_BUCKET_NAME,
    Key: objectKey,
    ContentType: uploadContentType,
    Expires: PRESIGN_EXPIRY,
  });
  const fileUrl = `https://${env.S3_BUCKET_NAME}.s3.${env.AWS_REGION}.amazonaws.com/${objectKey}`;
  return { uploadUrl, fileUrl, objectKey };
}

export interface PresignResult {
  uploadUrl: string;
  avatarUrl: string;
  objectKey: string;
}

export function getPresignedPutUrl(userId: string, contentType: string): PresignResult {
  const normalized = contentType.split(';')[0].trim().toLowerCase();
  if (!ALLOWED_CONTENT_TYPES.includes(normalized)) {
    throw new BadRequestError('Invalid image type. Use JPEG, PNG, or WebP');
  }
  const s3 = getS3Client();
  const ext = getExtensionFromContentType(normalized);
  const objectKey = `${env.S3_AVATAR_PREFIX}/${userId}/${crypto.randomUUID()}.${ext}`;
  const uploadContentType = 'application/octet-stream';
  const uploadUrl = s3.getSignedUrl('putObject', {
    Bucket: env.S3_BUCKET_NAME,
    Key: objectKey,
    ContentType: uploadContentType,
    Expires: PRESIGN_EXPIRY,
  });
  const avatarUrl = `https://${env.S3_BUCKET_NAME}.s3.${env.AWS_REGION}.amazonaws.com/${objectKey}`;
  return { uploadUrl, avatarUrl, objectKey };
}

function parseObjectKeyFromS3Url(s3Url: string): string | null {
  if (!s3Url || typeof s3Url !== 'string') return null;
  const match = s3Url.match(/\.amazonaws\.com\/(.+)$/);
  return match ? decodeURIComponent(match[1]) : null;
}

export interface PresignedGetOptions {
  responseContentType?: string;
  responseContentDisposition?: string;
}

export function getPresignedGetUrl(
  s3Url: string,
  expirySeconds = PRESIGN_GET_EXPIRY,
  options?: PresignedGetOptions
): string | null {
  const objectKey = parseObjectKeyFromS3Url(s3Url);
  if (!objectKey) return null;
  try {
    const s3 = getS3Client();
    const params: Record<string, unknown> = {
      Bucket: env.S3_BUCKET_NAME,
      Key: objectKey,
      Expires: expirySeconds,
    };
    if (options?.responseContentType) params.ResponseContentType = options.responseContentType;
    if (options?.responseContentDisposition) params.ResponseContentDisposition = options.responseContentDisposition;
    return s3.getSignedUrl('getObject', params);
  } catch {
    return null;
  }
}

export function presignAvatarUrl(url: string | null | undefined): string | undefined {
  if (!url || typeof url !== 'string') return undefined;
  const presigned = getPresignedGetUrl(url);
  return presigned ?? undefined;
}
