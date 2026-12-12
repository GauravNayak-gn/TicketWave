import { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { AppError } from '../lib/errors';

/** 404 for anything that fell through the router. */
export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({ message: `Route ${req.method} ${req.originalUrl} not found` });
}

/** Central error handler — the only place that maps errors to HTTP responses. */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  // Zod validation failures → 400 with per-field details
  if (err instanceof ZodError) {
    const errors = err.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
    return res.status(400).json({ message: errors[0]?.message ?? 'Invalid request', errors });
  }

  // Known Prisma errors → 409 / 404
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const target = Array.isArray(err.meta?.target) ? (err.meta.target as string[]).join(', ') : 'field';
      return res.status(409).json({ message: `A record with the same ${target} already exists` });
    }
    if (err.code === 'P2025') {
      return res.status(404).json({ message: 'Record not found' });
    }
  }

  // Expected business failures thrown by services
  if (err instanceof AppError) {
    return res.status(err.status).json({ message: err.message });
  }

  // Malformed JSON bodies
  if (err instanceof SyntaxError && 'body' in (err as Error)) {
    return res.status(400).json({ message: 'Invalid JSON body' });
  }

  // Unexpected failures — log details, never leak internals to clients
  console.error('[unhandled error]', err);
  return res.status(500).json({ message: 'Internal server error' });
}
