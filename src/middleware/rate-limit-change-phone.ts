import { Request, Response, NextFunction } from 'express';
import { HttpError } from '../errors/http-errors';

const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_REQUESTS_USER = 5;
const MAX_REQUESTS_PHONE = 3;

interface WindowEntry {
  count: number;
  windowStart: number;
}

const userStore = new Map<string, WindowEntry>();
const phoneStore = new Map<string, WindowEntry>();

export function rateLimitChangePhone(req: Request, _res: Response, next: NextFunction): void {
  const userId = req.user?.userId;
  if (!userId) {
    next();
    return;
  }

  const now = Date.now();
  let entry = userStore.get(userId);

  if (!entry) {
    userStore.set(userId, { count: 1, windowStart: now });
    next();
    return;
  }

  if (now - entry.windowStart >= WINDOW_MS) {
    entry = { count: 1, windowStart: now };
    userStore.set(userId, entry);
    next();
    return;
  }

  entry.count += 1;
  if (entry.count > MAX_REQUESTS_USER) {
    next(new HttpError('Too many attempts. Try again later.', 429));
    return;
  }
  next();
}

/** Rate limit OTP requests to a specific phone (for request-new). */
export function rateLimitNewPhoneOtp(req: Request, _res: Response, next: NextFunction): void {
  const phone = req.body?.newPhone;
  if (!phone || typeof phone !== 'string') {
    next();
    return;
  }

  const now = Date.now();
  let entry = phoneStore.get(phone);

  if (!entry) {
    phoneStore.set(phone, { count: 1, windowStart: now });
    next();
    return;
  }

  if (now - entry.windowStart >= WINDOW_MS) {
    entry = { count: 1, windowStart: now };
    phoneStore.set(phone, entry);
    next();
    return;
  }

  entry.count += 1;
  if (entry.count > MAX_REQUESTS_PHONE) {
    next(new HttpError('Too many OTP requests to this number. Try again later.', 429));
    return;
  }
  next();
}
