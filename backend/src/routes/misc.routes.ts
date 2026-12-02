import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { authenticate, requireRoles } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as cms from '../services/cms.service.js';
import { currencyInfo } from '../services/fx.js';
import { translations } from '../services/i18n.js';
import { localFileUrl, upload, uploadSignature } from '../services/storage.js';
import { asyncHandler, ok } from '../utils/http.js';

export const miscRoutes = Router();

miscRoutes.get('/health', asyncHandler(async (_req, res) => ok(res, { status: 'ok', time: new Date().toISOString(), store: (await import('../db/store.js')).db.kind })));
miscRoutes.get('/config', (_req, res) => ok(res, {
  defaultCurrency: env.defaultCurrency,
  baseShippingFee: env.shippingBaseFee,
  taxRate: env.taxRate,
  supportEmail: 'support@monkeymarket.test',
}));
miscRoutes.get('/currencies', asyncHandler(async (_req, res) => ok(res, await currencyInfo())));
miscRoutes.get('/i18n/:locale', (req, res) => ok(res, translations(String(req.params.locale))));
miscRoutes.get('/pages', (_req, res) => ok(res, cms.allPages()));
miscRoutes.get('/pages/:slug', (req, res) => {
  const page = cms.getPage(String(req.params.slug));
  if (!page) return ok(res, null, 404);
  return ok(res, page);
});
miscRoutes.post('/contact', validate(z.object({ name: z.string().min(2), email: z.email(), subject: z.string().min(2), message: z.string().min(10) })), asyncHandler(async (req, res) => ok(res, await cms.submitContact(req.body))));
miscRoutes.get('/uploads/signature', asyncHandler(async (req, res) => ok(res, await uploadSignature(String(req.query.folder ?? 'products')))));
miscRoutes.post('/uploads', authenticate, requireRoles('SELLER', 'ADMIN', 'SUPER_ADMIN'), upload.single('file'), (req, res) => {
  const file = (req as any).file as Express.Multer.File | undefined;
  const url = localFileUrl(file);
  if (!url) return ok(res, null, 400);
  return ok(res, { url, publicId: file?.filename ?? null });
});
