import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as chatService from '../services/chat.service.js';
import * as userService from '../services/user.service.js';
import { asyncHandler, ok } from '../utils/http.js';
import { addressSchema, messageSchema } from '../validators/schemas.js';

export const userRoutes = Router();
userRoutes.use(authenticate);

const chatSendSchema = z.object({ body: z.string().min(2).max(5000), productId: z.string().min(1).optional() });

userRoutes.get('/wishlist', asyncHandler(async (req, res) => ok(res, await userService.wishlist(req.user!.sub))));
userRoutes.post('/wishlist/:productId', asyncHandler(async (req, res) => ok(res, await userService.toggleWishlist(req.user!.sub, String(req.params.productId)))));
userRoutes.delete('/wishlist/:productId', asyncHandler(async (req, res) => ok(res, await userService.toggleWishlist(req.user!.sub, String(req.params.productId)))));
userRoutes.get('/addresses', asyncHandler(async (req, res) => ok(res, await userService.addresses(req.user!.sub))));
userRoutes.post('/addresses', validate(addressSchema), asyncHandler(async (req, res) => ok(res, await userService.saveAddress(req.user!.sub, req.body), 201)));
userRoutes.patch('/addresses/:id', validate(addressSchema.partial()), asyncHandler(async (req, res) => ok(res, await userService.saveAddress(req.user!.sub, req.body, String(req.params.id)))));
userRoutes.delete('/addresses/:id', asyncHandler(async (req, res) => ok(res, await userService.deleteAddress(req.user!.sub, String(req.params.id)))));
userRoutes.get('/notifications', asyncHandler(async (req, res) => ok(res, await userService.notifications(req.user!.sub, req.query))));
userRoutes.patch('/notifications/:id/read', asyncHandler(async (req, res) => ok(res, await userService.markNotificationRead(req.user!.sub, String(req.params.id)))));
userRoutes.patch('/notifications/read-all', asyncHandler(async (req, res) => ok(res, await userService.markAllNotificationsRead(req.user!.sub))));
userRoutes.get('/messages', asyncHandler(async (req, res) => ok(res, await userService.messages(req.user!.sub))));
userRoutes.post('/messages', validate(messageSchema), asyncHandler(async (req, res) => ok(res, await userService.sendMessage(req.user!.sub, req.body), 201)));
userRoutes.patch('/messages/:id/read', asyncHandler(async (req, res) => ok(res, await userService.markMessageRead(req.user!.sub, String(req.params.id)))));

// Product-linked customer ↔ seller chat. Authentication is required for every route.
userRoutes.get('/chat/threads', asyncHandler(async (req, res) => ok(res, await chatService.threads(req.user!.sub))));
userRoutes.get('/chat/:userId', asyncHandler(async (req, res) => ok(res, await chatService.thread(req.user!.sub, String(req.params.userId), req.query.productId ? String(req.query.productId) : undefined))));
userRoutes.post('/chat/:userId', validate(chatSendSchema), asyncHandler(async (req, res) => ok(res, await chatService.send(req.user!.sub, String(req.params.userId), req.body), 201)));
userRoutes.get('/recently-viewed', asyncHandler(async (req, res) => ok(res, await userService.recentlyViewed(req.user!.sub, undefined))));
userRoutes.post('/recently-viewed/:productId', asyncHandler(async (req, res) => ok(res, await userService.recordRecentlyViewed(req.user!.sub, undefined, String(req.params.productId)))));
userRoutes.post('/support', validate(z.object({ subject: z.string().min(2), message: z.string().min(10), orderNumber: z.string().optional() })), asyncHandler(async (req, res) => {
  const { db } = await import('../db/store.js');
  const admins = await db.findMany('User', { where: { role: 'SUPER_ADMIN' } });
  if (admins.length) {
    for (const admin of admins) await db.create('Message', { fromId: req.user!.sub, toId: admin.id, subject: req.body.subject, body: req.body.message, isRead: false });
  }
  return ok(res, { received: true, reference: `SUP-${Date.now().toString(36).toUpperCase()}` });
}));
