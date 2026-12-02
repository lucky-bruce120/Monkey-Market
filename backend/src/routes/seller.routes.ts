import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireRoles } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as catalog from '../services/catalog.service.js';
import * as seller from '../services/seller.service.js';
import { asyncHandler, ok, paged } from '../utils/http.js';
import { payoutSchema, productQuerySchema, productSchema, promotionSchema } from '../validators/schemas.js';

export const sellerRoutes = Router();
sellerRoutes.use(authenticate, requireRoles('SELLER', 'ADMIN', 'SUPER_ADMIN'));

const productUpdateSchema = productSchema.partial();
const reviewResponseSchema = z.object({ response: z.string().min(2).max(1000) });
const shipmentSchema = z.object({
  trackingNumber: z.string().min(3).max(60).optional(),
  provider: z.string().min(2).max(40).optional(),
  status: z.enum(['PREPARING', 'SHIPPED', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED']).optional(),
  estimatedDelivery: z.string().datetime().optional(),
});
const storeSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  description: z.string().max(2000).optional(),
  logoUrl: z.url().optional().or(z.literal('')),
  bannerUrl: z.url().optional().or(z.literal('')),
  location: z.string().max(80).optional(),
  country: z.string().min(2).max(2).optional(),
});

sellerRoutes.get('/dashboard', asyncHandler(async (req, res) => ok(res, await seller.dashboard(req.user!.sub))));
sellerRoutes.get('/products', validate(productQuerySchema, 'query'), asyncHandler(async (req, res) => {
  const result = await catalog.sellerProducts((await seller.getSellerForUser(req.user!.sub)).id, req.query);
  return paged(res, result.products, result.meta);
}));
sellerRoutes.post('/products', validate(productSchema), asyncHandler(async (req, res) => ok(res, await catalog.createProduct(req.user!.sub, req.body), 201)));
sellerRoutes.patch('/products/:id', validate(productUpdateSchema), asyncHandler(async (req, res) => ok(res, await catalog.updateProduct(req.user!.sub, String(req.params.id), req.body))));
sellerRoutes.delete('/products/:id', asyncHandler(async (req, res) => ok(res, await catalog.deleteProduct(req.user!.sub, String(req.params.id)))));
sellerRoutes.patch('/inventory/:id', asyncHandler(async (req, res) => ok(res, await catalog.updateInventory(req.user!.sub, String(req.params.id), Number(req.body.quantity)))));
sellerRoutes.get('/orders', asyncHandler(async (req, res) => {
  const result = await seller.sellerOrders(req.user!.sub, req.query);
  return paged(res, result.orders, result.meta);
}));
sellerRoutes.get('/customers', asyncHandler(async (req, res) => ok(res, await seller.sellerCustomers(req.user!.sub))));
sellerRoutes.get('/reviews', asyncHandler(async (req, res) => ok(res, await seller.sellerReviews(req.user!.sub))));
sellerRoutes.post('/reviews/:id/respond', validate(reviewResponseSchema), asyncHandler(async (req, res) => ok(res, await seller.respondToReview(req.user!.sub, String(req.params.id), req.body.response))));
sellerRoutes.get('/transactions', asyncHandler(async (req, res) => ok(res, await seller.sellerTransactions(req.user!.sub))));
sellerRoutes.get('/payouts', asyncHandler(async (req, res) => ok(res, await seller.payouts(req.user!.sub))));
sellerRoutes.post('/payouts', validate(payoutSchema), asyncHandler(async (req, res) => ok(res, await seller.requestPayout(req.user!.sub, req.body), 201)));
sellerRoutes.get('/promotions', asyncHandler(async (req, res) => ok(res, await seller.sellerPromotions(req.user!.sub))));
sellerRoutes.post('/promotions', validate(promotionSchema), asyncHandler(async (req, res) => ok(res, await seller.createPromotion(req.user!.sub, req.body), 201)));
sellerRoutes.delete('/promotions/:id', asyncHandler(async (req, res) => ok(res, await seller.deletePromotion(req.user!.sub, String(req.params.id)))));
sellerRoutes.patch('/shipments/:id', validate(shipmentSchema), asyncHandler(async (req, res) => ok(res, await seller.updateShipment(req.user!.sub, String(req.params.id), req.body))));
sellerRoutes.patch('/store', validate(storeSchema), asyncHandler(async (req, res) => ok(res, await seller.storeSettings(req.user!.sub, req.body))));
