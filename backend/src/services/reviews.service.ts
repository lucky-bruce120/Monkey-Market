import { db } from '../db/store.js';
import { badRequest, forbidden, notFound } from '../errors.js';
import { pagination, meta } from '../utils/http.js';

export async function createReview(userId: string, productId: string, input: any) {
  const product = await db.findFirst('Product', { where: { id: productId } });
  if (!product) throw notFound('Product not found.');
  const existing = await db.findFirst('Review', { where: { productId, userId } });
  if (existing) throw badRequest('You have already reviewed this product.');
  const orders = await db.findMany('Order', { where: { userId } });
  const orderIds = orders.map((o) => o.id);
  const purchased = orderIds.length ? await db.findFirst('OrderItem', { where: { productId, orderId: { in: orderIds } } }) : null;
  const review = await db.create('Review', {
    productId,
    userId,
    orderId: null,
    rating: input.rating,
    title: input.title ?? null,
    body: input.body,
    isVerifiedPurchase: Boolean(purchased),
    status: 'APPROVED',
    sellerResponse: null,
    helpfulCount: 0,
  });
  const all = await db.findMany('Review', { where: { productId, status: 'APPROVED' } });
  const average = all.reduce((sum, r) => sum + r.rating, 0) / all.length;
  await db.update('Product', { id: productId }, { averageRating: Math.round(average * 10) / 10, reviewCount: all.length });
  return review;
}

export async function productReviews(productId: string, query: any = {}) {
  const { page, limit, skip, take } = pagination(query, 10);
  const where: any = { productId, status: 'APPROVED' };
  if (query.rating) where.rating = Number(query.rating);
  const [rows, total] = await Promise.all([
    db.findMany('Review', { where, include: { user: { include: { profile: true } } }, orderBy: { createdAt: 'desc' }, skip, take }),
    db.count('Review', where),
  ]);
  return { reviews: rows, meta: meta(page, limit, total) };
}

export async function markHelpful(userId: string, reviewId: string) {
  const review = await db.findFirst('Review', { where: { id: reviewId } });
  if (!review) throw notFound('Review not found.');
  if (review.userId === userId) throw forbidden('You cannot rate your own review.');
  return db.update('Review', { id: reviewId }, { helpfulCount: (review.helpfulCount ?? 0) + 1 });
}

export async function moderateReview(id: string, status: 'APPROVED' | 'REJECTED', adminId: string) {
  const review = await db.findFirst('Review', { where: { id } });
  if (!review) throw notFound('Review not found.');
  const updated = await db.update('Review', { id }, { status });
  await db.create('AdminLog', { adminId, action: 'MODERATE_REVIEW', entity: 'Review', entityId: id, metadata: { status }, ip: null });
  return updated;
}
