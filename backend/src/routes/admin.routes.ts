import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireRoles } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as admin from '../services/admin.service.js';
import * as reviews from '../services/reviews.service.js';
import { asyncHandler, ok, paged } from '../utils/http.js';
import { categorySchema, couponAdminSchema, promotionSchema, sellerVerifySchema } from '../validators/schemas.js';

export const adminRoutes = Router();
adminRoutes.use(authenticate, requireRoles('ADMIN', 'SUPER_ADMIN'));

const userUpdateSchema = z.object({
  // Accept the human-readable role labels sent by older frontend deployments
  // (for example, "Seller") and normalize them to the database enum.
  role: z.preprocess(
    (value) => typeof value === 'string' ? value.trim().replace(/[\s-]+/g, '_').toUpperCase() : value,
    z.enum(['CUSTOMER', 'SELLER', 'ADMIN', 'SUPER_ADMIN']),
  ).optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION']).optional(),
  emailVerified: z.boolean().optional(),
});
const productStatusSchema = z.object({ status: z.enum(['DRAFT', 'ACTIVE', 'INACTIVE', 'REJECTED']) });
const brandSchema = z.object({ name: z.string().min(2).max(80), slug: z.string().regex(/^[a-z0-9-]+$/), logoUrl: z.url().optional().or(z.literal('')) });
const moderationSchema = z.object({ status: z.enum(['APPROVED', 'REJECTED']) });
const settingsSchema = z.record(z.string(), z.unknown());
const ip = (req: any) => String(req.ip ?? '');

adminRoutes.get('/dashboard', asyncHandler(async (_req, res) => ok(res, await admin.dashboard())));
adminRoutes.get('/users', asyncHandler(async (req, res) => {
  const result = await admin.listUsers(req.query);
  return paged(res, result.users, result.meta);
}));
adminRoutes.patch('/users/:id', validate(userUpdateSchema), asyncHandler(async (req, res) => ok(res, await admin.updateUser(String(req.params.id), req.body, req.user!.sub, ip(req)))));
adminRoutes.get('/sellers', asyncHandler(async (req, res) => {
  const result = await admin.listSellers(req.query);
  return paged(res, result.sellers, result.meta);
}));
adminRoutes.patch('/sellers/:id/verify', validate(sellerVerifySchema), asyncHandler(async (req, res) => ok(res, await admin.verifySeller(String(req.params.id), req.body, req.user!.sub, ip(req)))));
adminRoutes.get('/products', asyncHandler(async (req, res) => {
  const result = await admin.adminProducts(req.query);
  return paged(res, result.products, result.meta);
}));
adminRoutes.patch('/products/:id/status', validate(productStatusSchema), asyncHandler(async (req, res) => ok(res, await admin.moderateProduct(String(req.params.id), req.body.status, req.user!.sub, ip(req)))));
adminRoutes.get('/categories', asyncHandler(async (req, res) => ok(res, await admin.listCategories(req.query))));
adminRoutes.post('/categories', validate(categorySchema), asyncHandler(async (req, res) => ok(res, await admin.createCategory(req.body, req.user!.sub, ip(req)), 201)));
adminRoutes.patch('/categories/:id', validate(categorySchema.partial()), asyncHandler(async (req, res) => ok(res, await admin.updateCategory(String(req.params.id), req.body, req.user!.sub, ip(req)))));
adminRoutes.delete('/categories/:id', asyncHandler(async (req, res) => ok(res, await admin.deleteCategory(String(req.params.id), req.user!.sub, ip(req)))));
adminRoutes.get('/brands', asyncHandler(async (_req, res) => ok(res, await admin.listBrands())));
adminRoutes.post('/brands', validate(brandSchema), asyncHandler(async (req, res) => ok(res, await admin.createBrand(req.body, req.user!.sub, ip(req)), 201)));
adminRoutes.get('/coupons', asyncHandler(async (_req, res) => ok(res, await admin.listCoupons())));
adminRoutes.post('/coupons', validate(couponAdminSchema), asyncHandler(async (req, res) => ok(res, await admin.createCoupon(req.body, req.user!.sub, ip(req)), 201)));
adminRoutes.patch('/coupons/:id', validate(couponAdminSchema.partial()), asyncHandler(async (req, res) => ok(res, await admin.updateCoupon(String(req.params.id), req.body, req.user!.sub, ip(req)))));
adminRoutes.delete('/coupons/:id', asyncHandler(async (req, res) => ok(res, await admin.deleteCoupon(String(req.params.id), req.user!.sub, ip(req)))));
adminRoutes.get('/promotions', asyncHandler(async (_req, res) => ok(res, await admin.listPromotions())));
adminRoutes.post('/promotions', validate(promotionSchema), asyncHandler(async (req, res) => ok(res, await admin.createPromotion(req.body, req.user!.sub, ip(req)), 201)));
adminRoutes.delete('/promotions/:id', asyncHandler(async (req, res) => ok(res, await admin.deletePromotion(String(req.params.id), req.user!.sub, ip(req)))));
adminRoutes.patch('/reviews/:id/moderate', validate(moderationSchema), asyncHandler(async (req, res) => ok(res, await reviews.moderateReview(String(req.params.id), req.body.status, req.user!.sub))));
adminRoutes.get('/settings', asyncHandler(async (_req, res) => ok(res, await admin.getSettings())));
adminRoutes.patch('/settings', validate(settingsSchema), asyncHandler(async (req, res) => ok(res, await admin.setSettings(req.body, req.user!.sub, ip(req)))));
adminRoutes.get('/logs', asyncHandler(async (req, res) => {
  const result = await admin.auditLogs(req.query);
  return paged(res, result.logs, result.meta);
}));
adminRoutes.get('/reports', asyncHandler(async (_req, res) => ok(res, await admin.reports())));
adminRoutes.post('/users/:id/verification-code', asyncHandler(async (req, res) => {
  const result = await (await import('../services/auth.service.js')).generateVerificationCodeForUser(req.user!.sub, String(req.params.id));
  return ok(res, result);
}));
