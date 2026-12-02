import type { NextFunction, Request, RequestHandler, Response } from 'express';

export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => unknown): RequestHandler =>
  (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/** Converts Prisma Decimal values to JSON-safe numbers (money is never sent as a string). */
export function plain<T>(value: T): T {
  if (value === null || value === undefined) return value;
  if (typeof value === 'number' || typeof value === 'string' || typeof value === 'boolean') return value;
  if (value instanceof Date) return value.toISOString() as unknown as T;
  if (Array.isArray(value)) return value.map((item) => plain(item)) as unknown as T;
  if (typeof value === 'object') {
    const candidate = value as any;
    if (typeof candidate.toNumber === 'function' && typeof candidate.toJSON === 'function') return candidate.toNumber() as T;
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(candidate)) {
      if (item === undefined || typeof item === 'function') continue;
      out[key] = plain(item);
    }
    return out as T;
  }
  return value;
}

export function ok(res: Response, data: unknown, status = 200) {
  return res.status(status).json(plain({ success: true, data }));
}
export function paged(res: Response, data: unknown, meta: Record<string, unknown>) {
  return res.status(200).json(plain({ success: true, data, meta }));
}
export function fail(res: Response, status: number, message: string, code = 'ERROR', details?: unknown) {
  return res.status(status).json({ success: false, error: { message, code, details } });
}

export function pagination(query: Record<string, any>, defaultLimit = 20) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit, take: limit };
}
export function meta(page: number, limit: number, total: number) {
  return { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)), hasNext: page * limit < total, hasPrev: page > 1 };
}
