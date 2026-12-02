import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { authLimiter } from '../middleware/security.js';
import * as auth from '../services/auth.service.js';
import { asyncHandler, ok } from '../utils/http.js';
import { loginSchema, registerSchema, sellerRegisterSchema, verifySchema } from '../validators/schemas.js';

const forgotSchema = z.object({ email: z.email() });
const resendSchema = z.object({ email: z.email() });
const refreshSchema = z.object({ refreshToken: z.string().optional() });
const resetSchema = z.object({ token: z.string().min(10), password: z.string().min(8).max(128) });
const changePasswordSchema = z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(8).max(128) });
const profilePatchSchema = z.object({
  firstName: z.string().min(2).max(80).optional(),
  lastName: z.string().min(2).max(80).optional(),
  phone: z.string().max(30).optional(),
  avatarUrl: z.url().optional().or(z.literal('')),
  locale: z.string().max(5).optional(),
  currency: z.string().min(3).max(3).optional(),
  country: z.string().min(2).max(2).optional(),
  timezone: z.string().max(64).optional(),
});

export const authRoutes = Router();

authRoutes.post('/register', authLimiter, validate(registerSchema), asyncHandler(async (req, res) => ok(res, await auth.registerCustomer(req.body, req), 201)));
authRoutes.post('/register/seller', authLimiter, validate(sellerRegisterSchema), asyncHandler(async (req, res) => ok(res, await auth.registerSeller(req.body, req), 201)));
authRoutes.post('/login', authLimiter, validate(loginSchema), asyncHandler(async (req, res) => ok(res, await auth.login(req.body, req))));
authRoutes.post('/refresh', authLimiter, validate(refreshSchema), asyncHandler(async (req, res) => {
  const token = req.body.refreshToken || req.cookies?.mm_refresh;
  if (!token) return ok(res, null);
  const session = await auth.refreshSession(token, req);
  res.cookie('mm_refresh', session.refreshToken, {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: 'lax',
    maxAge: env.refreshTtlDays * 86_400_000,
    path: '/',
  });
  return ok(res, session);
}));
authRoutes.post('/logout', authenticate, asyncHandler(async (req, res) => {
  const token = req.rawToken || req.body?.refreshToken;
  if (token) await auth.logout(token);
  res.clearCookie('mm_refresh', { path: '/' });
  return ok(res, { loggedOut: true });
}));
authRoutes.post('/logout-all', authenticate, asyncHandler(async (req, res) => {
  await auth.logoutAll(req.user!.sub);
  return ok(res, { loggedOut: true });
}));
authRoutes.get('/me', authenticate, asyncHandler(async (req, res) => ok(res, await auth.getMe(req.user!.sub))));
authRoutes.patch('/profile', authenticate, validate(profilePatchSchema), asyncHandler(async (req, res) => ok(res, await auth.updateProfile(req.user!.sub, req.body))));
authRoutes.post('/verify-email', validate(verifySchema), asyncHandler(async (req, res) => ok(res, await auth.verifyEmail(req.body.token))));
authRoutes.post('/resend-verification', validate(resendSchema), asyncHandler(async (req, res) => ok(res, await auth.resendVerification(req.body.email))));
authRoutes.post('/request-verification-code', authenticate, asyncHandler(async (req, res) => ok(res, await auth.requestVerificationCode(req.user!.sub))));
authRoutes.post('/forgot-password', authLimiter, validate(forgotSchema), asyncHandler(async (req, res) => ok(res, await auth.forgotPassword(req.body.email))));
authRoutes.post('/reset-password', authLimiter, validate(resetSchema), asyncHandler(async (req, res) => ok(res, await auth.resetPassword(req.body.token, req.body.password))));
authRoutes.post('/change-password', authenticate, validate(changePasswordSchema), asyncHandler(async (req, res) => ok(res, await auth.changePassword(req.user!.sub, req.body.currentPassword, req.body.newPassword))));
authRoutes.get('/csrf', (_req, res) => {
  const token = randomUUID().replace(/-/g, '');
  res.cookie('mm_csrf', token, { httpOnly: false, sameSite: 'lax', secure: env.nodeEnv === 'production', path: '/' });
  return ok(res, { csrfToken: token, cookieName: 'mm_csrf' });
});
authRoutes.get('/permissions', authenticate, asyncHandler(async (req, res) => ok(res, { role: req.user!.role, privileged: ['ADMIN', 'SUPER_ADMIN'].includes(req.user!.role) })));
