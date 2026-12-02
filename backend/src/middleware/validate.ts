import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';
import { badRequest } from '../errors.js';

export function validate(schema: ZodType, source: 'body' | 'query' | 'params' = 'body') {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return next(badRequest('Please check the highlighted fields.', result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))));
    }
    if (source === 'query') (req as any).validatedQuery = result.data;
    else (req as any)[source] = result.data;
    next();
  };
}

export const idParam = (req: Request) => String(req.params.id ?? '');
