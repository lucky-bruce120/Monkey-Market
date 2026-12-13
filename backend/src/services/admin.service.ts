import { db } from '../db/store.js';
import { ensureSellerProfile } from './seller.service.js';
import { badRequest, forbidden, notFound } from '../errors.js';
import { meta, pagination } from '../utils/http.js';

const sum = (rows: any[], field: string) => Math.round(rows.reduce((total, r) => total + Number(r[field] ?? 0), 0) * 100) / 100;

export async function audit(adminId: string, action: string, entity: string, entityId?: string, metadata?: unknown, ip?: string) {
  return db.create('AdminLog', { adminId, action, entity, entityId: entityId ?? null, metadata: metadata ?? null, ip: ip ?? null });
}

export async function dashboard() {
  const [users, sellers, products, orders, payments, refunds, coupons] = await Promise.all([
    db.findMany('User', {}), db.findMany('Seller', { include: { store: true, user: { include: { profile: true } } } }),
    db.findMany('Product', { include: { seller: { include: { store: true } } } }), db.findMany('Order', { include: { items: true } }),
    db.findMany('Payment', {}), db.findMany('Refund', {}), db.findMany('Coupon', {}),
  ]);
  const paidPayments = payments.filter((p) => p.status === 'PAID');
  const revenue = sum(paidPayments, 'amount');
  const last14 = Array.from({ length: 14 }, (_, i) => {
    const key = new Date(Date.now() - (13 - i) * 86_400_000).toISOString().slice(0, 10);
    const dayOrders = orders.filter((o) => new Date(o.createdAt).toISOString().slice(0, 10) === key);
    return { date: key, revenue: sum(dayOrders, 'total'), orders: dayOrders.length };
  });
  const byStatus = ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED'].map((status) => ({
    status,
    count: orders.filter((o) => o.status === status).length,
  }));
  return {
    stats: {
      revenue,
      orders: orders.length,
      customers: users.filter((u) => u.role === 'CUSTOMER').length,
      sellers: sellers.length,
      products: products.length,
      pendingOrders: orders.filter((o) => ['PENDING', 'PROCESSING'].includes(o.status)).length,
      pendingSellers: sellers.filter((s) => s.status === 'PENDING').length,
      pendingRefunds: refunds.filter((r) => r.status === 'REQUESTED').length,
      activeCoupons: coupons.filter((c) => c.isActive).length,
      commission: sum(await db.findMany('SellerOrder', {}), 'commission'),
    },
    sales: last14,
    orderStatus: byStatus,
    recentOrders: orders.slice(-8).reverse(),
    pendingSellersList: sellers.filter((s) => s.status === 'PENDING'),
    topProducts: [...products].sort((a, b) => b.soldCount - a.soldCount).slice(0, 6),
  };
}

export async function listUsers(query: any = {}) {
  const { page, limit, skip, take } = pagination(query, 20);
  const where: any = {};
  if (query.role) where.role = query.role;
  if (query.status) where.status = query.status;
  if (query.q) where.OR = [{ email: { contains: query.q } }, { profile: { firstName: { contains: query.q } } }, { profile: { lastName: { contains: query.q } } }];
  const [rows, total] = await Promise.all([
    db.findMany('User', { where, include: { profile: true, seller: { include: { store: true } } }, orderBy: { createdAt: 'desc' }, skip, take }),
    db.count('User', where),
  ]);
  return { users: rows.map((u) => ({ ...u, passwordHash: undefined, verificationToken: undefined, passwordResetToken: undefined })), meta: meta(page, limit, total) };
}

export async function updateUser(id: string, input: any, adminId: string, ip?: string) {
  const user = await db.findFirst('User', { where: { id } });
  if (!user) throw notFound('User not found.');
  if (user.role === 'SUPER_ADMIN' && input.role && input.role !== 'SUPER_ADMIN') throw forbidden('The super administrator role cannot be changed.');
  const allowed = ['role', 'status', 'emailVerified'];
  const data: any = {};
  for (const key of allowed) if (key in input) data[key] = input[key];
  const updated = await db.update('User', { id }, data);
  if (data.role === 'SELLER') await ensureSellerProfile(id);
  await audit(adminId, 'UPDATE_USER', 'User', id, data, ip);
  const { passwordHash: _p, verificationToken: _v, passwordResetToken: _r, ...safe } = updated;
  return safe;
}

export async function listSellers(query: any = {}) {
  const { page, limit, skip, take } = pagination(query, 20);
  const where: any = query.status ? { status: query.status } : {};
  const [rows, total] = await Promise.all([
    db.findMany('Seller', { where, include: { user: true, store: true }, orderBy: { createdAt: 'desc' }, skip, take }),
    db.count('Seller', where),
  ]);
  return { sellers: rows, meta: meta(page, limit, total) };
}

export async function verifySeller(id: string, input: any, adminId: string, ip?: string) {
  const seller = await db.findFirst('Seller', { where: { id } });
  if (!seller) throw notFound('Seller not found.');
  const status = input.approve ? 'ACTIVE' : 'REJECTED';
  const updated = await db.update('Seller', { id }, {
    status,
    verifiedAt: input.approve ? new Date().toISOString() : null,
    rejectionReason: input.approve ? null : input.reason ?? null,
    commissionRate: input.commissionRate ?? seller.commissionRate,
  });
  await db.update('User', { id: seller.userId }, { status: input.approve ? 'ACTIVE' : 'SUSPENDED' });
  await db.create('Notification', {
    userId: seller.userId,
    type: 'SELLER',
    title: input.approve ? 'Store approved' : 'Store application update',
    body: input.approve ? 'Your store is now live. Start adding products!' : input.reason ?? 'Your application needs more information.',
    data: { sellerId: id },
    isRead: false,
  });
  await audit(adminId, input.approve ? 'APPROVE_SELLER' : 'REJECT_SELLER', 'Seller', id, input, ip);
  return updated;
}

export async function moderateProduct(id: string, status: string, adminId: string, ip?: string) {
  const product = await db.findFirst('Product', { where: { id } });
  if (!product) throw notFound('Product not found.');
  const updated = await db.update('Product', { id }, { status });
  await audit(adminId, 'MODERATE_PRODUCT', 'Product', id, { status }, ip);
  return updated;
}

export async function adminProducts(query: any = {}) {
  const { page, limit, skip, take } = pagination(query, 20);
  const where: any = {};
  if (query.status) where.status = query.status;
  if (query.q) where.name = { contains: query.q };
  const [rows, total] = await Promise.all([
    db.findMany('Product', { where, include: { images: true, seller: { include: { store: true } }, category: true }, orderBy: { createdAt: 'desc' }, skip, take }),
    db.count('Product', where),
  ]);
  return { products: rows, meta: meta(page, limit, total) };
}

export async function listCategories(query: any = {}) {
  return db.findMany('Category', { orderBy: { position: 'asc' }, take: Number(query.limit) || 100 });
}

export async function createCategory(input: any, adminId: string, ip?: string) {
  if (await db.findFirst('Category', { where: { slug: input.slug } })) throw badRequest('That category slug already exists.');
  const category = await db.create('Category', { ...input, imageUrl: input.imageUrl || null, isActive: input.isActive ?? true, position: input.position ?? 0 });
  await audit(adminId, 'CREATE_CATEGORY', 'Category', category.id, input, ip);
  return category;
}

export async function updateCategory(id: string, input: any, adminId: string, ip?: string) {
  const category = await db.findFirst('Category', { where: { id } });
  if (!category) throw notFound('Category not found.');
  const updated = await db.update('Category', { id }, input);
  await audit(adminId, 'UPDATE_CATEGORY', 'Category', id, input, ip);
  return updated;
}

export async function deleteCategory(id: string, adminId: string, ip?: string) {
  const count = await db.count('Product', { categoryId: id });
  if (count) throw badRequest('Move or delete the products in this category first.');
  await db.delete('Category', { id });
  await audit(adminId, 'DELETE_CATEGORY', 'Category', id, {}, ip);
  return { deleted: true };
}

export async function listBrands() {
  return db.findMany('Brand', { orderBy: { name: 'asc' } });
}

export async function createBrand(input: any, adminId: string, ip?: string) {
  const brand = await db.create('Brand', { name: input.name, slug: input.slug, logoUrl: input.logoUrl ?? null });
  await audit(adminId, 'CREATE_BRAND', 'Brand', brand.id, input, ip);
  return brand;
}

export async function listCoupons() {
  return db.findMany('Coupon', { orderBy: { createdAt: 'desc' } });
}

export async function createCoupon(input: any, adminId: string, ip?: string) {
  if (await db.findFirst('Coupon', { where: { code: input.code } })) throw badRequest('That coupon code already exists.');
  const coupon = await db.create('Coupon', {
    ...input,
    value: input.value,
    minOrder: input.minOrder ?? 0,
    usedCount: 0,
    startsAt: input.startsAt ? new Date(input.startsAt).toISOString() : null,
    endsAt: input.endsAt ? new Date(input.endsAt).toISOString() : null,
    sellerId: input.sellerId || null,
  });
  await audit(adminId, 'CREATE_COUPON', 'Coupon', coupon.id, input, ip);
  return coupon;
}

export async function updateCoupon(id: string, input: any, adminId: string, ip?: string) {
  const coupon = await db.findFirst('Coupon', { where: { id } });
  if (!coupon) throw notFound('Coupon not found.');
  const updated = await db.update('Coupon', { id }, input);
  await audit(adminId, 'UPDATE_COUPON', 'Coupon', id, input, ip);
  return updated;
}

export async function deleteCoupon(id: string, adminId: string, ip?: string) {
  await db.delete('Coupon', { id });
  await audit(adminId, 'DELETE_COUPON', 'Coupon', id, {}, ip);
  return { deleted: true };
}

export async function listPromotions() {
  return db.findMany('Promotion', { include: { seller: { include: { store: true } } }, orderBy: { startsAt: 'desc' } });
}

export async function createPromotion(input: any, adminId: string, ip?: string) {
  const promo = await db.create('Promotion', { ...input, sellerId: null, bannerUrl: input.bannerUrl || null, startsAt: new Date(input.startsAt).toISOString(), endsAt: new Date(input.endsAt).toISOString() });
  await audit(adminId, 'CREATE_PROMOTION', 'Promotion', promo.id, input, ip);
  return promo;
}

export async function deletePromotion(id: string, adminId: string, ip?: string) {
  await db.delete('Promotion', { id });
  await audit(adminId, 'DELETE_PROMOTION', 'Promotion', id, {}, ip);
  return { deleted: true };
}

export async function getSettings() {
  const rows = await db.findMany('Setting', {});
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export async function setSettings(input: Record<string, unknown>, adminId: string, ip?: string) {
  for (const [key, value] of Object.entries(input)) {
    const existing = await db.findFirst('Setting', { where: { key } });
    if (existing) await db.update('Setting', { key }, { value });
    else await db.create('Setting', { key, value });
  }
  await audit(adminId, 'UPDATE_SETTINGS', 'Setting', undefined, Object.keys(input), ip);
  return getSettings();
}

export async function auditLogs(query: any = {}) {
  const { page, limit, skip, take } = pagination(query, 20);
  const where: any = {};
  if (query.action) where.action = query.action;
  if (query.entity) where.entity = query.entity;
  const [rows, total] = await Promise.all([
    db.findMany('AdminLog', { where, include: { admin: true }, orderBy: { createdAt: 'desc' }, skip, take }),
    db.count('AdminLog', where),
  ]);
  return { logs: rows, meta: meta(page, limit, total) };
}

export async function reports() {
  const [orders, products, sellers, sellerOrders, payments] = await Promise.all([
    db.findMany('Order', {}), db.findMany('Product', {}), db.findMany('Seller', { include: { store: true } }),
    db.findMany('SellerOrder', {}), db.findMany('Payment', {}),
  ]);
  const byCountry: Record<string, { orders: number; revenue: number }> = {};
  for (const order of orders) {
    const country = order.shippingAddress?.country ?? 'Unknown';
    byCountry[country] ??= { orders: 0, revenue: 0 };
    byCountry[country].orders += 1;
    byCountry[country].revenue = Math.round((byCountry[country].revenue + Number(order.total)) * 100) / 100;
  }
  return {
    summary: { revenue: sum(payments.filter((p) => p.status === 'PAID'), 'amount'), orders: orders.length, averageOrderValue: orders.length ? sum(orders, 'total') / orders.length : 0 },
    byCountry: Object.entries(byCountry).map(([country, data]) => ({ country, ...data })),
    topSellers: sellers.map((s) => ({ id: s.id, name: s.store?.name, revenue: sum(sellerOrders.filter((o) => o.sellerId === s.id), 'netAmount'), orders: sellerOrders.filter((o) => o.sellerId === s.id).length })).sort((a, b) => b.revenue - a.revenue),
    inventoryValue: Math.round(products.reduce((total, p) => total + Number(p.price) * Number(p.stock), 0) * 100) / 100,
    lowStock: products.filter((p) => p.stock <= p.lowStockThreshold).length,
  };
}
