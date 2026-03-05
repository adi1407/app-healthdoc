import { Request, Response, NextFunction } from 'express';
import * as documentsService from './documents.service';
import { BadRequestError } from '../../errors/http-errors';

export async function presign(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const { contentType } = req.body as { contentType?: string };
    if (!contentType || typeof contentType !== 'string') {
      throw new BadRequestError('contentType is required');
    }
    const result = await documentsService.getDocumentPresign(userId, contentType);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const body = req.body as {
      objectKey?: string;
      fileUrl?: string;
      fileType?: string;
      fileSizeBytes?: number | null;
      category?: string;
      title?: string | null;
      doctorOrHospital?: string | null;
      documentDate?: string | null;
      recipientId?: string | null;
    };
    if (typeof body.objectKey !== 'string' || !body.objectKey) throw new BadRequestError('objectKey is required');
    if (typeof body.fileUrl !== 'string' || !body.fileUrl) throw new BadRequestError('fileUrl is required');
    if (typeof body.fileType !== 'string' || !body.fileType) throw new BadRequestError('fileType is required');
    if (typeof body.category !== 'string' || !body.category) throw new BadRequestError('category is required');
    const doc = await documentsService.createDocument(userId, {
      objectKey: body.objectKey,
      fileUrl: body.fileUrl,
      fileType: body.fileType,
      fileSizeBytes: body.fileSizeBytes,
      category: body.category,
      title: body.title,
      doctorOrHospital: body.doctorOrHospital,
      documentDate: body.documentDate,
      recipientId: body.recipientId,
    });
    res.status(201).json({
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
    });
  } catch (err) {
    next(err);
  }
}

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const recipientId = req.query.recipientId as string | undefined;
    const category = req.query.category as string | undefined;
    const limit = req.query.limit ? parseInt(String(req.query.limit), 10) : undefined;
    const offset = req.query.offset ? parseInt(String(req.query.offset), 10) : undefined;
    const docs = await documentsService.listDocuments(userId, {
      recipientId: recipientId === 'null' || recipientId === '' ? null : recipientId,
      category: category || undefined,
      limit,
      offset,
    });
    res.json(docs);
  } catch (err) {
    next(err);
  }
}

export async function getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id || typeof id !== 'string') throw new BadRequestError('Document id is required');
    const doc = await documentsService.getDocument(userId, id);
    res.json(doc);
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id || typeof id !== 'string') throw new BadRequestError('Document id is required');
    await documentsService.deleteDocument(userId, id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

export async function stats(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const recipientId = req.query.recipientId as string | undefined;
    const result = await documentsService.getDocumentStats(userId, {
      recipientId: recipientId === 'null' || recipientId === '' ? null : recipientId,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
}
