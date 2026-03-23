import { Request, Response, NextFunction } from 'express';
import { HttpError } from '../errors/http-errors';

const WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const MAX_REQUESTS = 10;

interface WindowEntry {
  count: number;
  windowStart: number;
}

const store = new Map<string, WindowEntry>();

function getKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const ip = typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : req.socket.remoteAddress ?? 'unknown';
  return `google:${ip}`;
}

export function rateLimitGoogle(req: Request, _res: Response, next: NextFunction): void {
  const key = getKey(req);
  const now = Date.now();
  let entry = store.get(key);

  if (!entry) {
    store.set(key, { count: 1, windowStart: now });
    next();
    return;
  }

  if (now - entry.windowStart >= WINDOW_MS) {
    entry = { count: 1, windowStart: now };
    store.set(key, entry);
    next();
    return;
  }

  entry.count += 1;
  if (entry.count > MAX_REQUESTS) {
    next(new HttpError('Too many Google sign-in attempts. Try again later.', 429));
    return;
  }
  next();
}
