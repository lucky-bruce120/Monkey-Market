import { db } from '../db/store.js';
import { badRequest, forbidden, notFound } from '../errors.js';
import { meta, pagination } from '../utils/http.js';

function slugify(value: string) {
  return String(value)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50);
}

export async function uniqueStoreSlug(storeName: string) {
  const base = slugify(storeName) || 'store';
  let slug = base;
  let suffix = 2;
  while (await db.findFirst('Store', { where: { slug } })) {
    const tail = `-${suffix++}`;
    slug = `${base.slice(0, 60 - tail.length)}${tail}`;
  }
  return slug;
}

const ensuringSellerProfiles = new Map<string, Promise<any>>();

/** Repair or create the seller profile and store for an account whose role is
 * SELLER. Admin role changes and older registrations could leave a seller
 * account without its Seller/Store records, which made the dashboard 403. */
export function ensureSellerProfile(userId: string) {
  const pending = ensuringSellerProfiles.get(userId);
  if (pending) return pending;
  const task = (async () => {
    const existing = await db.findFirst('Seller', { where: { userId }, include: { store: true } });
    if (existing) return existing;

    const user = await db.findFirst('User', { where: { id: userId }, include: { profile: true } });
    if (!user) throw notFound('User not found.');

    const profileName = user.profile ? `${user.profile.firstName} ${user.profile.lastName}`.trim() : '';
    const businessName = profileName || String(user.email).split('@')[0] || 'Independent seller';
    const storeName = /store$/i.test(businessName) ? businessName : `${businessName} Store`;
    const seller = await db.create('Seller', {
      userId,
      businessName,
      taxId: null,
      status: 'PENDING',
      commissionRate: 10,
      verifiedAt: null,
    });
    const store = await db.create('Store', {
      sellerId: seller.id,
      name: storeName,
      slug: await uniqueStoreSlug(storeName),
      description: '',
      logoUrl: null,
      bannerUrl: null,
      location: user.profile?.country ?? null,
      country: user.profile?.country ?? 'RW',
    });
    return { ...seller, store };
  })();
  ensuringSellerProfiles.set(userId, task);
  return task.finally(() => ensuringSellerProfiles.delete(userId));
}

export async function getSellerForUser(userId: string) {
  const seller = await db.findFirst('Seller', { where: { userId }, include: { store: true, user: { include: { profile: true } } } });
  if (!seller) throw forbidden('Create a seller account to access the seller dashboard.');
  return seller;
}

const sum = (rows: any[], field: string) => Math.round(rows.reduce((total, r) => total + Number(r[field] ?? 0), 0) * 100) / 100;

export async function dashboard(userId: string) {
  const seller = await getSellerForUser(userId);
  const sellerOrders = await db.findMany('SellerOrder', { where: { sellerId: seller.id }, include: { order: true } });
  const products = await db.findMany('Product', { where: { sellerId: seller.id } });
  const paid = sellerOrders.filter((s) => s.order?.paymentStatus === 'PAID' && s.status !== 'CANCELLED');
  const paidOut = await db.findMany('SellerPayout', { where: { sellerId: seller.id, status: 'PAID' } });
  const reviews = await db.findMany('Review', { where: { status: 'APPROVED', product: { sellerId: seller.id } } });
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(Date.now() - (6 - i) * 86_400_000);
    const key = date.toISOString().slice(0, 10);
    const rows = paid.filter((s) => new Date(s.order?.createdAt ?? 0).toISOString().slice(0, 10) === key);
    return { date: key, revenue: sum(rows, 'netAmount'), orders: rows.length };
  });
  return {
    seller,
    stats: {
      revenue: sum(paid, 'netAmount'),
      orders: sellerOrders.length,
      products: products.length,
      lowStock: products.filter((p) => p.stock <= p.lowStockThreshold).length,
      pendingOrders: sellerOrders.filter((s) => ['PENDING', 'PROCESSING'].includes(s.status)).length,
      availablePayout: Math.max(0, Math.round((sum(paid, 'netAmount') - sum(paidOut, 'amount')) * 100) / 100),
      averageRating: reviews.length ? Math.round((reviews.reduce((n, r) => n + r.rating, 0) / reviews.length) * 10) / 10 : 0,
      commissionPaid: sum(paid, 'commission'),
    },
    sales: last7,
    recentOrders: sellerOrders.slice(-6).reverse(),
    topProducts: [...products].sort((a, b) => b.soldCount - a.soldCount).slice(0, 5),
  };
}

export async function sellerOrders(userId: string, query: any = {}) {
  const seller = await getSellerForUser(userId);
  const { page, limit, skip, take } = pagination(query, 10);
  const where: any = { sellerId: seller.id };
  if (query.status) where.status = query.status;
  const [rows, total] = await Promise.all([
    db.findMany('SellerOrder', { where, include: { order: { include: { items: true, user: { include: { profile: true } } } } }, orderBy: { createdAt: 'desc' }, skip, take }),
    db.count('SellerOrder', where),
  ]);
  return { orders: rows, meta: meta(page, limit, total) };
}

export async function sellerCustomers(userId: string) {
  const seller = await getSellerForUser(userId);
  const sellerOrders = await db.findMany('SellerOrder', { where: { sellerId: seller.id } });
  const ids = [...new Set(sellerOrders.map((o) => o.orderId))];
  const orders = await db.findMany('Order', { where: { id: { in: ids } } });
  const userIds = [...new Set(orders.map((o) => o.userId))];
  return Promise.all(
    userIds.map(async (id) => {
      const user = await db.findFirst('User', { where: { id }, include: { profile: true } });
      const userOrders = orders.filter((o) => o.userId === id);
      return {
        id,
        name: user?.profile ? `${user.profile.firstName} ${user.profile.lastName}` : user?.email,
        email: user?.email,
        country: user?.profile?.country,
        orders: userOrders.length,
        spent: sum(userOrders, 'total'),
      };
    }),
  );
}

export async function sellerReviews(userId: string) {
  const seller = await getSellerForUser(userId);
  return db.findMany('Review', {
    where: { product: { sellerId: seller.id } },
    include: { product: true, user: { include: { profile: true } } },
    orderBy: { createdAt: 'desc' },
  });
}

export async function respondToReview(userId: string, reviewId: string, response: string) {
  const seller = await getSellerForUser(userId);
  const review = await db.findFirst('Review', { where: { id: reviewId }, include: { product: true } });
  if (!review) throw notFound('Review not found.');
  if (review.product?.sellerId !== seller.id) throw forbidden('You can only respond to reviews on your own products.');
  return db.update('Review', { id: reviewId }, { sellerResponse: response });
}

export async function sellerTransactions(userId: string) {
  const seller = await getSellerForUser(userId);
  const orders = await db.findMany('SellerOrder', { where: { sellerId: seller.id }, include: { order: true }, orderBy: { createdAt: 'desc' } });
  const payouts = await db.findMany('SellerPayout', { where: { sellerId: seller.id }, orderBy: { requestedAt: 'desc' } });
  return {
    sales: orders.map((o) => ({ id: o.id, type: 'SALE', date: o.createdAt, amount: o.netAmount, commission: o.commission, orderNumber: o.order?.orderNumber })),
    payouts: payouts.map((p) => ({ id: p.id, type: 'PAYOUT', date: p.requestedAt, amount: p.amount, status: p.status, method: p.method, reference: p.reference })),
  };
}

export async function payouts(userId: string) {
  const seller = await getSellerForUser(userId);
  return db.findMany('SellerPayout', { where: { sellerId: seller.id }, orderBy: { requestedAt: 'desc' } });
}

export async function requestPayout(userId: string, input: any) {
  const { stats } = await dashboard(userId);
  if (input.amount > stats.availablePayout) throw badRequest(`You can withdraw up to ${stats.availablePayout.toFixed(2)}.`);
  const seller = await getSellerForUser(userId);
  return db.create('SellerPayout', {
    sellerId: seller.id,
    amount: input.amount,
    currency: 'USD',
    method: input.method,
    status: 'REQUESTED',
    note: input.note ?? null,
    reference: `WD-${Date.now().toString(36).toUpperCase()}`,
    requestedAt: new Date().toISOString(),
    processedAt: null,
  });
}

export async function sellerPromotions(userId: string) {
  const seller = await getSellerForUser(userId);
  return db.findMany('Promotion', { where: { sellerId: seller.id }, orderBy: { startsAt: 'desc' } });
}

export async function createPromotion(userId: string, input: any) {
  const seller = await getSellerForUser(userId);
  if (seller.status !== 'ACTIVE') throw forbidden('Your store must be approved first.');
  return db.create('Promotion', { ...input, sellerId: seller.id, bannerUrl: input.bannerUrl || null, startsAt: new Date(input.startsAt).toISOString(), endsAt: new Date(input.endsAt).toISOString() });
}

export async function deletePromotion(userId: string, id: string) {
  const seller = await getSellerForUser(userId);
  const promo = await db.findFirst('Promotion', { where: { id } });
  if (!promo || promo.sellerId !== seller.id) throw notFound('Promotion not found.');
  await db.delete('Promotion', { id });
  return { deleted: true };
}

export async function updateShipment(userId: string, shipmentId: string, input: any) {
  const seller = await getSellerForUser(userId);
  const shipment = await db.findFirst('Shipment', { where: { id: shipmentId } });
  if (!shipment || shipment.sellerId !== seller.id) throw notFound('Shipment not found.');
  const data: any = { ...input };
  if (input.status === 'SHIPPED') data.shippedAt = new Date().toISOString();
  if (input.status === 'DELIVERED') {
    data.deliveredAt = new Date().toISOString();
    await db.update('Order', { id: shipment.orderId }, { status: 'DELIVERED' });
    await db.updateMany('SellerOrder', { orderId: shipment.orderId, sellerId: seller.id }, { status: 'DELIVERED' });
  }
  return db.update('Shipment', { id: shipmentId }, data);
}

export async function storeSettings(userId: string, input: any) {
  const seller = await getSellerForUser(userId);
  const store = seller.store;
  if (!store) throw notFound('Store not found.');
  return db.update('Store', { id: store.id }, {
    name: input.name ?? store.name,
    description: input.description ?? store.description,
    logoUrl: input.logoUrl ?? store.logoUrl,
    bannerUrl: input.bannerUrl ?? store.bannerUrl,
    location: input.location ?? store.location,
    country: input.country ?? store.country,
  });
}
