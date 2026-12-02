import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as payments from '../services/payments.service.js';
import { asyncHandler, ok } from '../utils/http.js';

export const paymentRoutes = Router();

paymentRoutes.get('/methods', (_req, res) => ok(res, payments.availablePaymentMethods()));
paymentRoutes.get('/transactions', authenticate, asyncHandler(async (req, res) => ok(res, await payments.listTransactions({ ...req.query, userId: req.user!.role === 'ADMIN' || req.user!.role === 'SUPER_ADMIN' ? undefined : req.user!.sub }))));
paymentRoutes.post('/dev/confirm', authenticate, validate(z.object({ paymentId: z.string().min(1) })), asyncHandler(async (req, res) => ok(res, await payments.confirmDevelopmentPayment(req.body.paymentId))));
paymentRoutes.get('/order/:id', authenticate, asyncHandler(async (req, res) => ok(res, await payments.paymentForOrder(String(req.params.id), req.user!.sub))));

export const webhookRoutes = Router();
webhookRoutes.post('/stripe', asyncHandler(async (req, res) => {
  const signature = req.get('stripe-signature');
  const result = await payments.handleStripeWebhook(req.body as Buffer, signature);
  return ok(res, result);
}));
webhookRoutes.post('/paypal', asyncHandler(async (req, res) => {
  const result = await payments.handlePaypalWebhook(req.body, req.headers as Record<string, string | undefined>);
  return ok(res, result);
}));
webhookRoutes.post('/momo', asyncHandler(async (req, res) => {
  const result = await payments.handleMobileMoneyWebhook('MTN_MOMO', req.body, req.headers as Record<string, string | undefined>);
  return ok(res, result);
}));
webhookRoutes.post('/airtel', asyncHandler(async (req, res) => {
  const result = await payments.handleMobileMoneyWebhook('AIRTEL_MONEY', req.body, req.headers as Record<string, string | undefined>);
  return ok(res, result);
}));
