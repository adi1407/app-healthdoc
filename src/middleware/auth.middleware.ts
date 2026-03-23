import { Request, Response, NextFunction } from 'express';
import { UnauthorizedError } from '../errors/http-errors';
import { verifyToken } from '../utils/jwt';

export function authMiddleware(req: Request, _res: Response, next: NextFunction): void {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Missing or invalid authorization header');
    }
    
    const token = authHeader.substring(7);
    const decoded = verifyToken(token);
    
    req.user = {
      userId: decoded.userId,
      phone: decoded.phone ?? '',
    };
    
    next();
  } catch (err) {
    if (err instanceof Error) {
      throw new UnauthorizedError(err.message);
    }
    throw new UnauthorizedError('Authentication failed');
  }
}
