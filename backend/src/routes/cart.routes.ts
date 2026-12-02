import { randomUUID } from 'node:crypto';
import { Router, type NextFunction, type Request, type Response } from 'express';
import { forbidden } from '../errors.js';
import { optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as cart from '../services/cart.service.js';
import { asyncHandler, ok } from '../utils/http.js';
import { cartSchema, cartUpdateSchema, couponSchema } from '../validators/schemas.js';

export const cartRoutes = Router();

function resolveGuest(req: Request, res: Response, next: NextFunction) {
  const fromRequest = String(req.get('x-guest-id') || req.body?.guestId || req.query.guestId || '');
  req.guestId = /^[a-zA-Z0-9_-]{8,64}$/.test(fromRequest) ? fromRequest : randomUUID().replace(/-/g, '');
  res.setHeader('x-guest-id', req.guestId);
  next();
}
cartRoutes.use(optionalAuth, resolveGuest);
const owner = (req: Request): cart.CartOwner => ({ userId: req.user?.sub, guestId: req.guestId });

function blockSellerShopping(req: Request, _res: Response, next: NextFunction) {
  if (req.user?.role === 'SELLER') return next(forbidden('Seller accounts cannot shop. Use a customer account to place orders.'));
  next();
}

cartRoutes.get('/', asyncHandler(async (req, res) => ok(res, await cart.getCart(owner(req)))));
cartRoutes.post('/items', blockSellerShopping, validate(cartSchema), asyncHandler(async (req, res) => ok(res, await cart.addToCart(owner(req), req.body), 201)));
cartRoutes.patch('/items/:id', validate(cartUpdateSchema), asyncHandler(async (req, res) => ok(res, await cart.updateCartItem(owner(req), String(req.params.id), req.body.quantity))));
cartRoutes.delete('/items/:id', asyncHandler(async (req, res) => ok(res, await cart.removeCartItem(owner(req), String(req.params.id)))));
cartRoutes.post('/coupon', validate(couponSchema), asyncHandler(async (req, res) => ok(res, await cart.applyCoupon(owner(req), req.body.code))));
cartRoutes.delete('/coupon', asyncHandler(async (req, res) => ok(res, await cart.removeCoupon(owner(req)))));
cartRoutes.delete('/', asyncHandler(async (req, res) => ok(res, await cart.clearCart(owner(req)))));
