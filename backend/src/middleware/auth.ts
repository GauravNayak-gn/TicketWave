import { NextFunction, Request, RequestHandler, Response } from 'express';
import { AppError } from '../lib/errors';
import { verifyAuthToken } from '../lib/jwt';

function extractToken(header: string | undefined): string | null {
  if (!header) return null;
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return null;
  return token;
}

/** Rejects any request without a valid Bearer token (401). */
export const requireAuth: RequestHandler = (req: Request, _res: Response, next: NextFunction) => {
  const token = extractToken(req.headers.authorization);
  if (!token) {
    next(new AppError(401, 'Authentication required. Please log in.'));
    return;
  }
  try {
    const payload = verifyAuthToken(token);
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch {
    next(new AppError(401, 'Invalid or expired token'));
  }
};

/** Must run after requireAuth — rejects non-admin users (403). */
export const requireAdmin: RequestHandler = (req: Request, _res: Response, next: NextFunction) => {
  if (req.user?.role !== 'ADMIN') {
    next(new AppError(403, 'Admin access required'));
    return;
  }
  next();
};
