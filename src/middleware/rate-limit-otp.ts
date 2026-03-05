import { Request, Response, NextFunction } from 'express';
import { HttpError } from '../errors/http-errors';

const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_REQUESTS = 3;

interface WindowEntry {
  count: number;
  windowStart: number;
}

const store = new Map<string, WindowEntry>();

function getPhone(req: Request): string | null {
  const phone = req.body?.phone;
  return typeof phone === 'string' ? phone : null;
}

export function rateLimitOtp(req: Request, _res: Response, next: NextFunction): void {
  const phone = getPhone(req);
  if (!phone) {
    next();
    return;
  }

  const now = Date.now();
  let entry = store.get(phone);

  if (!entry) {
    store.set(phone, { count: 1, windowStart: now });
    next();
    return;
  }

  if (now - entry.windowStart >= WINDOW_MS) {
    entry = { count: 1, windowStart: now };
    store.set(phone, entry);
    next();
    return;
  }

  entry.count += 1;
  if (entry.count > MAX_REQUESTS) {
    next(new HttpError('Too many requests. Try again later.', 429));
    return;
  }
  next();
}
