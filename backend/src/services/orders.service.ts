import { db } from '../db/store.js';
import { badRequest, forbidden, notFound } from '../errors.js';
import { meta, pagination } from '../utils/http.js';
import { calculateTotals } from '../utils/money.js';
import { cartSummary, getOrCreateCart } from './cart.service.js';
import { sendEmail, sendOrderConfirmation } from './email.js';
import { initiatePayment, refundPayment } from './payments.service.js';

function orderNumber() {
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `MM-${stamp}-${Math.floor(1000 + Math.random() * 9000)}`;
}

const orderWhereForUser = async (userId: string, role: string) => {
  if (role === 'ADMIN' || role === 'SUPER_ADMIN') return {} as any;
  if (role === 'SELLER') {
    const seller = await db.findFirst('Seller', { where: { userId } });
    return { sellerOrders: { some: { sellerId: seller?.id } } };
  }
  return { userId };
};

export async function createOrder(userId: string, input: any) {
  const account = await db.findFirst('User', { where: { id: userId } });
  if (account?.role !== 'CUSTOMER') throw forbidden('Only customer accounts can place orders.');
  const cart = await getOrCreateCart({ userId });
  const summary = await cartSummary(cart);
  if (summary.lines.length === 0) throw badRequest('Your cart is empty.');
  const unavailable = summary.lines.filter((l) => !l.available);
  if (unavailable.length) throw badRequest(`${unavailable.map((l) => l.name).join(', ')} no longer has enough stock.`);

  const shippingAddress = input.sameAsShipping ? input.shippingAddress : input.billingAddress ?? input.shippingAddress;
  const shippingFee = input.deliveryMethod === 'EXPRESS' ? 12.99 : input.deliveryMethod === 'OVERNIGHT' ? 19.99 : summary.shipping;
  const totals = calculateTotals({
    lines: summary.lines.map((l) => ({ price: l.unitPrice, quantity: l.quantity })),
    coupon: null,
    shippingFee,
    taxRate: 0,
    freeShippingThreshold: 100,
  });
  const discount = summary.discount;
  const total = Math.round((totals.subtotal - discount + totals.shipping + totals.tax) * 100) / 100;

  const order = await db.create('Order', {
    orderNumber: orderNumber(),
    userId,
    status: 'PENDING',
    subtotal: totals.subtotal,
    discount,
    shipping: totals.shipping,
    tax: totals.tax,
    total,
    currency: input.currency ?? 'USD',
    couponCode: summary.couponCode,
    shippingAddress: input.shippingAddress,
    billingAddress: shippingAddress,
    deliveryMethod: input.deliveryMethod ?? 'STANDARD',
    paymentMethod: input.paymentMethod,
    paymentStatus: 'PENDING',
    notes: input.notes ?? null,
  });

  const sellerGroups = new Map<string, typeof summary.lines>();
  for (const line of summary.lines) sellerGroups.set(line.sellerId, [...(sellerGroups.get(line.sellerId) ?? []), line]);
  for (const [sellerId, lines] of sellerGroups) {
    const seller = await db.findFirst('Seller', { where: { id: sellerId } });
    const subtotal = Math.round(lines.reduce((sum, l) => sum + l.lineTotal, 0) * 100) / 100;
    const commission = Math.round((subtotal * (seller?.commissionRate ?? 10)) / 100 * 100) / 100;
    await db.create('SellerOrder', {
      orderId: order.id,
      sellerId,
      subtotal,
      commission,
      netAmount: Math.round((subtotal - commission) * 100) / 100,
      status: 'PENDING',
      payoutId: null,
    });
    await db.create('Shipment', { orderId: order.id, sellerId, provider: 'DHL', trackingNumber: null, status: 'PREPARING', estimatedDelivery: new Date(Date.now() + 10 * 86_400_000).toISOString(), shippedAt: null, deliveredAt: null });
  }

  for (const line of summary.lines) {
    await db.create('OrderItem', {
      orderId: order.id,
      productId: line.productId,
      sellerId: line.sellerId,
      nameSnapshot: line.name,
      imageUrl: line.image,
      sku: line.sku,
      unitPrice: line.unitPrice,
      quantity: line.quantity,
      lineTotal: line.lineTotal,
      variantInfo: line.variantName ? { name: line.variantName, id: line.variantId } : null,
    });
    const product = await db.findFirst('Product', { where: { id: line.productId } });
    await db.update('Product', { id: line.productId }, { stock: Math.max(0, product.stock - line.quantity), soldCount: (product.soldCount ?? 0) + line.quantity });
    const inventory = await db.findFirst('Inventory', { where: { productId: line.productId } });
    if (inventory) await db.update('Inventory', { id: inventory.id }, { quantity: Math.max(0, inventory.quantity - line.quantity) });
    if (line.variantId) {
      const variant = await db.findFirst('ProductVariant', { where: { id: line.variantId } });
      if (variant) await db.update('ProductVariant', { id: line.variantId }, { stock: Math.max(0, variant.stock - line.quantity) });
    }
  }
  if (summary.couponCode) {
    const coupon = await db.findFirst('Coupon', { where: { code: summary.couponCode } });
    if (coupon) await db.update('Coupon', { id: coupon.id }, { usedCount: (coupon.usedCount ?? 0) + 1 });
  }
  await db.deleteMany('CartItem', { cartId: cart.id });
  await db.update('Cart', { id: cart.id }, { couponCode: null });
  await db.create('Notification', { userId, type: 'ORDER', title: 'Order placed', body: `Your order ${order.orderNumber} is awaiting payment.`, data: { orderId: order.id }, isRead: false });

  const user = await db.findFirst('User', { where: { id: userId } });
  if (user) await sendOrderConfirmation(user.email, order.orderNumber, total).catch(() => undefined);
  const payment = await initiatePayment(order.id, input.paymentMethod);
  return { order: decorateOrder(order), payment };
}

export function decorateOrder(order: any, extras: any = {}) {
  return {
    ...order,
    ...extras,
    itemCount: order.items?.reduce((sum: number, i: any) => sum + i.quantity, 0) ?? undefined,
  };
}

export async function listOrders(userId: string, role: string, query: any = {}) {
  const { page, limit, skip, take } = pagination(query, 10);
  const where: any = await orderWhereForUser(userId, role);
  if (query.status) where.status = query.status;
  if (query.paymentStatus) where.paymentStatus = query.paymentStatus;
  if (query.q) where.orderNumber = { contains: query.q };
  const [rows, total] = await Promise.all([
    db.findMany('Order', { where, include: { items: true, sellerOrders: true, user: { include: { profile: true } } }, orderBy: { createdAt: 'desc' }, skip, take }),
    db.count('Order', where),
  ]);
  return { orders: rows.map((o) => decorateOrder(o)), meta: meta(page, limit, total) };
}

export async function getOrder(idOrNumber: string, userId?: string, role?: string) {
  const order = await db.findFirst('Order', {
    where: { OR: [{ id: idOrNumber }, { orderNumber: idOrNumber }] },
    include: {
      items: true,
      sellerOrders: { include: { seller: { include: { store: true } } } },
      payments: true,
      shipments: true,
      refunds: true,
      user: { include: { profile: true } },
    },
  });
  if (!order) throw notFound('Order not found.');
  const privileged = role === 'ADMIN' || role === 'SUPER_ADMIN';
  if (userId && !privileged && order.userId !== userId) {
    if (role === 'SELLER') {
      const seller = await db.findFirst('Seller', { where: { userId } });
      if (!seller || !order.sellerOrders?.some((so: any) => so.sellerId === seller.id)) throw forbidden('This order is not associated with your store.');
    } else throw forbidden('This order belongs to another account.');
  }
  return decorateOrder(order);
}

export async function updateOrderStatus(id: string, status: string, userId: string, role: string, note?: string) {
  const order = await getOrder(id, userId, role);
  if (order.status === 'CANCELLED' || order.status === 'REFUNDED') throw badRequest('A completed or cancelled order cannot change status.');
  await db.update('Order', { id: order.id }, { status });
  await db.updateMany('SellerOrder', { orderId: order.id }, { status });
  if (status === 'SHIPPED') {
    await db.updateMany('Shipment', { orderId: order.id }, { status: 'SHIPPED', shippedAt: new Date().toISOString() });
  }
  if (status === 'DELIVERED') {
    await db.updateMany('Shipment', { orderId: order.id }, { status: 'DELIVERED', deliveredAt: new Date().toISOString() });
  }
  await db.create('Notification', {
    userId: order.userId,
    type: 'ORDER',
    title: `Order ${status.toLowerCase()}`,
    body: note || `Order ${order.orderNumber} is now ${status.toLowerCase()}.`,
    data: { orderId: order.id },
    isRead: false,
  });
  return getOrder(order.id, userId, role);
}

export async function cancelOrder(id: string, userId: string, role: string, reason?: string) {
  const order = await getOrder(id, userId, role);
  if (!['PENDING', 'PROCESSING'].includes(order.status)) throw badRequest('This order can no longer be cancelled.');
  if (order.paymentStatus === 'PAID') throw badRequest('Paid orders must be refunded instead of cancelled. Request a refund.');
  return updateOrderStatus(id, 'CANCELLED', userId, role, reason ?? 'Order cancelled.');
}

export async function requestRefund(orderId: string, userId: string, reason: string, amount?: number) {
  const order = await getOrder(orderId, userId, 'CUSTOMER');
  if (order.paymentStatus !== 'PAID') throw badRequest('Only paid orders can be refunded.');
  if (order.refunds?.some((r: any) => ['REQUESTED', 'APPROVED'].includes(r.status))) throw badRequest('A refund request is already being reviewed.');
  const refundAmount = amount ?? Number(order.total);
  if (refundAmount <= 0 || refundAmount > Number(order.total)) throw badRequest('Refund amount is invalid.');
  return db.create('Refund', { orderId: order.id, orderItemId: null, amount: refundAmount, reason, status: 'REQUESTED', requestedBy: userId, processedBy: null, providerRef: null });
}

export async function processRefund(refundId: string, action: 'APPROVED' | 'PROCESSED' | 'REJECTED', adminId: string) {
  const refund = await db.findFirst('Refund', { where: { id: refundId } });
  if (!refund) throw notFound('Refund request not found.');
  if (refund.status === 'PROCESSED') throw badRequest('This refund is already processed.');
  const payment = await db.findFirst('Payment', { where: { orderId: refund.orderId }, orderBy: { createdAt: 'desc' } });
  let providerRef: string | null = null;
  if (action === 'PROCESSED' && payment) providerRef = await refundPayment(payment, Number(refund.amount), refund.reason);
  const updated = await db.update('Refund', { id: refundId }, { status: action, processedBy: adminId, providerRef });
  if (action === 'PROCESSED') {
    await db.update('Order', { id: refund.orderId }, { status: 'REFUNDED', paymentStatus: 'REFUNDED' });
  }
  const order = await db.findFirst('Order', { where: { id: refund.orderId } });
  if (order) {
    await db.create('Notification', { userId: order.userId, type: 'REFUND', title: `Refund ${action.toLowerCase()}`, body: `Your refund of ${Number(refund.amount).toFixed(2)} ${order.currency} was ${action.toLowerCase()}.`, data: { orderId: order.id }, isRead: false });
    await sendEmail((await db.findFirst('User', { where: { id: order.userId } }))?.email ?? '', 'Refund update', `<p>Your refund has been ${action.toLowerCase()}.</p>`).catch(() => undefined);
  }
  return updated;
}

export async function listRefunds(query: any = {}) {
  return db.findMany('Refund', {
    where: query.status ? { status: query.status } : {},
    include: { order: true },
    orderBy: { createdAt: 'desc' },
    take: Number(query.limit) || 50,
  });
}

export async function orderTracking(idOrNumber: string, userId?: string, role?: string) {
  const order = await getOrder(idOrNumber, userId, role);
  const steps = [
    { key: 'PENDING', label: 'Order placed', done: true },
    { key: 'PROCESSING', label: 'Payment confirmed & processing', done: !['PENDING', 'CANCELLED'].includes(order.status) },
    { key: 'SHIPPED', label: 'Shipped', done: ['SHIPPED', 'DELIVERED'].includes(order.status) },
    { key: 'DELIVERED', label: 'Delivered', done: order.status === 'DELIVERED' },
  ];
  return { order, steps, shipments: order.shipments };
}
