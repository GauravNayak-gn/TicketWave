import { NextFunction, Request, RequestHandler, Response } from 'express';
import { AnyZodObject, ZodEffects } from 'zod';

type Schema = AnyZodObject | ZodEffects<AnyZodObject>;

/**
 * Middleware that validates one part of the request against a Zod schema.
 * On success the parsed (trimmed/coerced) value replaces the raw one; on
 * failure the ZodError flows to the central error handler → 400 with details.
 */
export const validate =
  (schema: Schema, source: 'body' | 'query' | 'params' = 'body'): RequestHandler =>
  (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source]);
    if (result.success) {
      (req as unknown as Record<string, unknown>)[source] = result.data;
      next();
      return;
    }
    next(result.error);
  };
