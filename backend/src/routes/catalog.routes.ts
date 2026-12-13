import { Router } from 'express';
import { unauthorized } from '../errors.js';
import { optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as catalog from '../services/catalog.service.js';
import * as reviews from '../services/reviews.service.js';
import * as user from '../services/user.service.js';
import { asyncHandler, ok, paged } from '../utils/http.js';
import { productQuerySchema, reviewSchema } from '../validators/schemas.js';

export const catalogRoutes = Router();

catalogRoutes.get('/products', optionalAuth, validate(productQuerySchema, 'query'), asyncHandler(async (req, res) => {
  const query = { ...req.query, admin: req.user?.role === 'SUPER_ADMIN' ? true : undefined };
  const result = await catalog.listProducts(query);
  return paged(res, result.products, result.meta);
}));
catalogRoutes.get('/products/:id/reviews', asyncHandler(async (req, res) => {
  const result = await reviews.productReviews(String(req.params.id), req.query);
  return paged(res, result.reviews, result.meta);
}));
catalogRoutes.post('/products/:id/reviews', optionalAuth, validate(reviewSchema), asyncHandler(async (req, res) => {
  if (!req.user) throw unauthorized('Sign in to write a review.');
  return ok(res, await reviews.createReview(req.user.sub, String(req.params.id), req.body), 201);
}));
catalogRoutes.post('/reviews/:id/helpful', optionalAuth, asyncHandler(async (req, res) => {
  if (!req.user) throw unauthorized('Sign in to rate reviews.');
  return ok(res, await reviews.markHelpful(req.user.sub, String(req.params.id)));
}));
catalogRoutes.get('/products/:id', optionalAuth, asyncHandler(async (req, res) => {
  const result = await catalog.getProduct(String(req.params.id));
  if (req.user || req.get('x-guest-id')) {
    await user.recordRecentlyViewed(req.user?.sub, req.get('x-guest-id') ?? undefined, result.product.id);
  }
  return ok(res, result);
}));
catalogRoutes.get('/categories', asyncHandler(async (_req, res) => ok(res, await catalog.listCategories())));
catalogRoutes.get('/categories/:slug', optionalAuth, validate(productQuerySchema, 'query'), asyncHandler(async (req, res) => {
  const result = await catalog.categoryBySlug(String(req.params.slug), req.query);
  return paged(res, result.products, result.meta);
}));
catalogRoutes.get('/brands', asyncHandler(async (_req, res) => ok(res, await catalog.listBrands())));
catalogRoutes.get('/search/suggestions', asyncHandler(async (req, res) => ok(res, await catalog.searchSuggestions(String(req.query.q ?? '')))));
catalogRoutes.get('/stores', asyncHandler(async (req, res) => ok(res, await catalog.listStores(Number(req.query.limit) || 8))));
catalogRoutes.get('/stores/:slug', optionalAuth, validate(productQuerySchema, 'query'), asyncHandler(async (req, res) => {
  const result = await catalog.getStorefront(String(req.params.slug), req.query);
  return paged(res, { products: result.products, store: result.store, reviews: result.reviews }, result.meta);
}));
catalogRoutes.get('/collections/selling-fast', asyncHandler(async (req, res) => ok(res, await catalog.listSellingFast(Number(req.query.limit) || 6))));
catalogRoutes.get('/collections/flash-deals', validate(productQuerySchema, 'query'), asyncHandler(async (req, res) => {
  const result = await catalog.listProducts({ ...req.query, flash: 'true' });
  return paged(res, result.products, result.meta);
}));
catalogRoutes.get('/collections/best-sellers', validate(productQuerySchema, 'query'), asyncHandler(async (req, res) => {
  const result = await catalog.listProducts({ ...req.query, sort: 'best-selling' });
  return paged(res, result.products, result.meta);
}));
catalogRoutes.get('/collections/new-arrivals', validate(productQuerySchema, 'query'), asyncHandler(async (req, res) => {
  const result = await catalog.listProducts({ ...req.query, sort: 'newest' });
  return paged(res, result.products, result.meta);
}));
catalogRoutes.get('/collections/featured', validate(productQuerySchema, 'query'), asyncHandler(async (req, res) => {
  const result = await catalog.listProducts({ ...req.query, featured: 'true' });
  return paged(res, result.products, result.meta);
}));
