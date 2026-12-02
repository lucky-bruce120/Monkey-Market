import { Router } from 'express';
import { badRequest } from '../errors.js';
import { authenticate, requireRoles } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as orders from '../services/orders.service.js';
import * as payments from '../services/payments.service.js';
import { asyncHandler, ok, paged } from '../utils/http.js';
import { checkoutSchema, refundSchema, statusSchema } from '../validators/schemas.js';

export const orderRoutes = Router();
orderRoutes.use(authenticate);

orderRoutes.post('/checkout', requireRoles('CUSTOMER'), validate(checkoutSchema), asyncHandler(async (req, res) => ok(res, await orders.createOrder(req.user!.sub, req.body), 201)));
orderRoutes.get('/', asyncHandler(async (req, res) => {
  const result = await orders.listOrders(req.user!.sub, req.user!.role, req.query);
  return paged(res, result.orders, result.meta);
}));
orderRoutes.get('/:id/tracking', asyncHandler(async (req, res) => ok(res, await orders.orderTracking(String(req.params.id), req.user!.sub, req.user!.role))));
orderRoutes.get('/:id', asyncHandler(async (req, res) => ok(res, await orders.getOrder(String(req.params.id), req.user!.sub, req.user!.role))));
orderRoutes.patch('/:id/status', validate(statusSchema), asyncHandler(async (req, res) => ok(res, await orders.updateOrderStatus(String(req.params.id), req.body.status, req.user!.sub, req.user!.role, req.body.note))));
orderRoutes.post('/:id/cancel', asyncHandler(async (req, res) => ok(res, await orders.cancelOrder(String(req.params.id), req.user!.sub, req.user!.role, req.body?.reason))));
orderRoutes.post('/:id/refund', validate(refundSchema), asyncHandler(async (req, res) => ok(res, await orders.requestRefund(String(req.params.id), req.user!.sub, req.body.reason, req.body.amount), 201)));
orderRoutes.get('/:id/payments', asyncHandler(async (req, res) => ok(res, await payments.paymentForOrder(String(req.params.id), req.user!.sub))));
orderRoutes.get('/admin/refunds', requireRoles('ADMIN', 'SUPER_ADMIN'), asyncHandler(async (req, res) => ok(res, await orders.listRefunds(req.query))));
orderRoutes.post('/admin/refunds/:id/process', requireRoles('ADMIN', 'SUPER_ADMIN'), asyncHandler(async (req, res) => {
  const action = String(req.body?.action ?? '').toUpperCase();
  if (!['APPROVED', 'PROCESSED', 'REJECTED'].includes(action)) throw badRequest('Choose a valid refund action.');
  return ok(res, await orders.processRefund(String(req.params.id), action as any, req.user!.sub));
}));
