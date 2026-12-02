import { db } from '../db/store.js';
import { forbidden, notFound } from '../errors.js';

export async function wishlist(userId: string) {
  let list = await db.findFirst('Wishlist', { where: { userId } });
  if (!list) list = await db.create('Wishlist', { userId });
  const items = await db.findMany('WishlistItem', {
    where: { wishlistId: list.id },
    include: { product: { include: { images: { orderBy: { position: 'asc' } }, seller: { include: { store: true } } } } },
    orderBy: { createdAt: 'desc' },
  });
  return items.map((item) => ({ id: item.id, productId: item.productId, addedAt: item.createdAt, product: item.product ? { ...item.product, imageUrl: item.product.images?.[0]?.url ?? null } : null }));
}

export async function toggleWishlist(userId: string, productId: string) {
  let list = await db.findFirst('Wishlist', { where: { userId } });
  if (!list) list = await db.create('Wishlist', { userId });
  const existing = await db.findFirst('WishlistItem', { where: { wishlistId: list.id, productId } });
  if (existing) {
    await db.delete('WishlistItem', { id: existing.id });
    return { added: false };
  }
  await db.create('WishlistItem', { wishlistId: list.id, productId });
  return { added: true };
}

export async function addresses(userId: string) {
  return db.findMany('ShippingAddress', { where: { userId }, orderBy: { createdAt: 'desc' } });
}

export async function saveAddress(userId: string, input: any, id?: string) {
  if (id) {
    const existing = await db.findFirst('ShippingAddress', { where: { id, userId } });
    if (!existing) throw notFound('Address not found.');
    if (input.isDefault) await db.updateMany('ShippingAddress', { userId }, { isDefault: false });
    return db.update('ShippingAddress', { id }, input);
  }
  if (input.isDefault) await db.updateMany('ShippingAddress', { userId }, { isDefault: false });
  return db.create('ShippingAddress', { ...input, userId });
}

export async function deleteAddress(userId: string, id: string) {
  const existing = await db.findFirst('ShippingAddress', { where: { id, userId } });
  if (!existing) throw notFound('Address not found.');
  await db.delete('ShippingAddress', { id });
  return { deleted: true };
}

export async function notifications(userId: string, query: any = {}) {
  return db.findMany('Notification', { where: { userId }, orderBy: { createdAt: 'desc' }, take: Number(query.limit) || 30 });
}

export async function markNotificationRead(userId: string, id: string) {
  const notification = await db.findFirst('Notification', { where: { id, userId } });
  if (!notification) throw notFound('Notification not found.');
  return db.update('Notification', { id }, { isRead: true });
}

export async function markAllNotificationsRead(userId: string) {
  return db.updateMany('Notification', { userId, isRead: false }, { isRead: true });
}

export async function sendMessage(fromId: string, input: any) {
  const recipient = await db.findFirst('User', { where: { id: input.toId } });
  if (!recipient) throw notFound('Recipient not found.');
  const product = input.productId ? await db.findFirst('Product', { where: { id: input.productId } }) : null;
  return db.create('Message', {
    fromId,
    toId: input.toId,
    subject: input.subject ?? (product ? `Question about ${product.name}` : 'Marketplace message'),
    body: input.body,
    productId: product?.id ?? null,
    sellerId: product?.sellerId ?? null,
    isRead: false,
  });
}

export async function messages(userId: string) {
  return db.findMany('Message', { where: { OR: [{ fromId: userId }, { toId: userId }] }, include: { from: { include: { profile: true } }, to: { include: { profile: true } } }, orderBy: { createdAt: 'desc' } });
}

export async function markMessageRead(userId: string, id: string) {
  const message = await db.findFirst('Message', { where: { id, toId: userId } });
  if (!message) throw forbidden('You cannot access this message.');
  return db.update('Message', { id }, { isRead: true });
}

export async function recentlyViewed(userId: string | undefined, guestId: string | undefined) {
  if (!userId && !guestId) return [];
  const key = userId ? `rv:${userId}` : `rv:${guestId}`;
  return db.findMany('RecentlyViewed', { where: { key }, orderBy: { createdAt: 'desc' }, take: 8 });
}

export async function recordRecentlyViewed(userId: string | undefined, guestId: string | undefined, productId: string) {
  if (!userId && !guestId) return null;
  const key = userId ? `rv:${userId}` : `rv:${guestId}`;
  const existing = await db.findFirst('RecentlyViewed', { where: { key, productId } });
  if (existing) return db.update('RecentlyViewed', { id: existing.id }, { createdAt: new Date().toISOString() });
  return db.create('RecentlyViewed', { key, productId });
}
