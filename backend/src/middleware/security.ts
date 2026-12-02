import type { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { AppError } from '../errors.js';
import { fail } from '../utils/http.js';

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.rateLimitMax,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, error: { message: 'Too many requests. Please try again shortly.', code: 'RATE_LIMITED' } },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, error: { message: 'Too many sign-in attempts. Please try again shortly.', code: 'RATE_LIMITED' } },
});

/** Double-submit cookie CSRF protection. Bearer-token requests are exempt because
 * they are not implicitly authenticated by the browser. */
export function csrfProtection(req: Request, res: Response, next: NextFunction) {
  const csrfCookie = req.cookies?.mm_csrf;
  if (!csrfCookie) {
    const token = crypto.randomUUID().replace(/-/g, '');
    res.cookie('mm_csrf', token, { httpOnly: false, sameSite: 'lax', secure: env.nodeEnv === 'production', path: '/' });
    return next();
  }
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || req.get('authorization')) return next();
  const header = req.get('x-csrf-token');
  if (!header || header !== csrfCookie) return next(new AppError(403, 'CSRF validation failed', 'CSRF_FAILED'));
  next();
}

export function notFoundHandler(_req: Request, _res: Response, next: NextFunction) {
  next(new AppError(404, 'Endpoint not found', 'NOT_FOUND'));
}

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (res.headersSent) return;
  if (error instanceof AppError) {
    return fail(res, error.statusCode, error.message, error.code, error.details);
  }
  const e = error as any;
  if (e?.code === 'P2002') return fail(res, 409, 'That value is already in use.', 'DUPLICATE', e.meta?.target);
  if (e?.code === 'P2025') return fail(res, 404, 'The requested record could not be found.', 'NOT_FOUND');
  if (e?.code === 'P2003') return fail(res, 400, 'This record is referenced by another record.', 'FOREIGN_KEY');
  if (e?.type === 'entity.parse.failed') return fail(res, 400, 'Malformed JSON payload.', 'BAD_JSON');
  console.error('[api error]', error);
  fail(res, 500, 'Something went wrong. Please try again.', 'INTERNAL');
}

/** Ensure security headers are hardened in production (helmet handles the defaults). */
export function securityHeaders(_req: Request, res: Response, next: NextFunction) {
  if (env.nodeEnv === 'production') {
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  }
  next();
}
