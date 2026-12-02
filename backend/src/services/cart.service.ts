import { db } from '../db/store.js';
import { badRequest, notFound } from '../errors.js';
import { calculateTotals } from '../utils/money.js';
import { decorate } from './catalog.service.js';

export type CartOwner = { userId?: string; guestId?: string };

export async function getOrCreateCart(owner: CartOwner) {
  const where = owner.userId ? { userId: owner.userId } : { guestId: owner.guestId };
  let cart = await db.findFirst('Cart', { where });
  if (!cart) cart = await db.create('Cart', { userId: owner.userId ?? null, guestId: owner.guestId ?? null, currency: 'USD', couponCode: null });
  return cart;
}

async function couponFor(code: string | null | undefined) {
  if (!code) return null;
  const coupon = await db.findFirst('Coupon', { where: { code: String(code).toUpperCase() } });
  if (!coupon || !coupon.isActive) return null;
  if (coupon.startsAt && new Date(coupon.startsAt).getTime() > Date.now()) return null;
  if (coupon.endsAt && new Date(coupon.endsAt).getTime() < Date.now()) return null;
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) return null;
  return coupon;
}

export async function cartSummary(cart: any) {
  const items = await db.findMany('CartItem', {
    where: { cartId: cart.id },
    include: { product: { include: { images: { orderBy: { position: 'asc' } }, seller: { include: { store: true } }, category: true } }, variant: true },
  });
  const lines = items.map((item) => {
    const product = decorate(item.product);
    const unitPrice = item.variant?.price != null ? Number(item.variant.price) : product.displayPrice;
    return {
      id: item.id,
      productId: item.productId,
      variantId: item.variantId ?? null,
      quantity: item.quantity,
      name: product.name,
      slug: product.slug,
      image: product.imageUrl,
      sku: item.variant?.sku ?? product.sku,
      variantName: item.variant?.name ?? null,
      sellerId: product.sellerId,
      storeName: product.seller?.store?.name ?? 'Monkey Market',
      unitPrice,
      originalPrice: Number(product.price),
      lineTotal: Math.round(unitPrice * item.quantity * 100) / 100,
      stock: product.stock,
      available: product.status === 'ACTIVE' && product.stock >= item.quantity,
      freeShipping: Boolean(product.shippingInfo?.freeShipping),
    };
  });
  const coupon = await couponFor(cart.couponCode);
  const allFree = lines.length > 0 && lines.every((l) => l.freeShipping);
  const totals = calculateTotals({
    lines: lines.map((l) => ({ price: l.unitPrice, quantity: l.quantity })),
    coupon: coupon ? { type: coupon.type, value: Number(coupon.value), minOrder: Number(coupon.minOrder), maxDiscount: coupon.maxDiscount == null ? null : Number(coupon.maxDiscount) } : null,
    shippingFee: 0,
  });
  const shipping = allFree || totals.subtotal >= 100 ? 0 : 5.99;
  return {
    id: cart.id,
    currency: cart.currency ?? 'USD',
    couponCode: coupon ? coupon.code : null,
    lines,
    itemCount: lines.reduce((sum, l) => sum + l.quantity, 0),
    subtotal: totals.subtotal,
    discount: totals.discount,
    shipping,
    tax: totals.tax,
    total: Math.round((totals.total + shipping) * 100) / 100,
    couponError: cart.couponCode && !coupon ? 'This coupon is no longer valid.' : null,
  };
}

export async function getCart(owner: CartOwner) {
  const cart = await getOrCreateCart(owner);
  return cartSummary(cart);
}

export async function addToCart(owner: CartOwner, input: any) {
  const product = await db.findFirst('Product', { where: { id: input.productId } });
  if (!product || product.status !== 'ACTIVE') throw notFound('This product is no longer available.');
  let variant: any = null;
  if (input.variantId) {
    variant = await db.findFirst('ProductVariant', { where: { id: input.variantId, productId: product.id } });
    if (!variant) throw badRequest('Invalid product variation.');
  }
  const available = variant ? variant.stock : product.stock;
  if (available < input.quantity) throw badRequest(`Only ${available} items are available.`);
  const cart = await getOrCreateCart(owner);
  const where: any = { cartId: cart.id, productId: product.id, variantId: input.variantId ?? null };
  const existing = await db.findFirst('CartItem', { where });
  if (existing) {
    if (existing.quantity + input.quantity > Math.min(99, available)) throw badRequest('Requested quantity exceeds available stock.');
    await db.update('CartItem', { id: existing.id }, { quantity: existing.quantity + input.quantity });
  } else {
    await db.create('CartItem', { ...where, quantity: input.quantity });
  }
  return cartSummary(cart);
}

export async function updateCartItem(owner: CartOwner, itemId: string, quantity: number) {
  const cart = await getOrCreateCart(owner);
  const item = await db.findFirst('CartItem', { where: { id: itemId, cartId: cart.id } });
  if (!item) throw notFound('Cart item not found.');
  if (quantity <= 0) return removeCartItem(owner, itemId);
  const product = await db.findFirst('Product', { where: { id: item.productId } });
  const variant = item.variantId ? await db.findFirst('ProductVariant', { where: { id: item.variantId } }) : null;
  const available = variant ? variant.stock : product?.stock ?? 0;
  if (quantity > available) throw badRequest(`Only ${available} items are available.`);
  await db.update('CartItem', { id: item.id }, { quantity });
  return cartSummary(cart);
}

export async function removeCartItem(owner: CartOwner, itemId: string) {
  const cart = await getOrCreateCart(owner);
  await db.deleteMany('CartItem', { id: itemId, cartId: cart.id });
  return cartSummary(cart);
}

export async function clearCart(owner: CartOwner) {
  const cart = await getOrCreateCart(owner);
  await db.deleteMany('CartItem', { cartId: cart.id });
  await db.update('Cart', { id: cart.id }, { couponCode: null });
  return cartSummary(cart);
}

export async function applyCoupon(owner: CartOwner, code: string) {
  const cart = await getOrCreateCart(owner);
  const coupon = await couponFor(code);
  if (!coupon) throw badRequest('This coupon code is invalid or has expired.');
  const summary = await cartSummary(cart);
  if (summary.subtotal < Number(coupon.minOrder)) throw badRequest(`Add $${(Number(coupon.minOrder) - summary.subtotal).toFixed(2)} more to use this coupon.`);
  await db.update('Cart', { id: cart.id }, { couponCode: coupon.code });
  return cartSummary(await db.findFirst('Cart', { where: { id: cart.id } }));
}

export async function removeCoupon(owner: CartOwner) {
  const cart = await getOrCreateCart(owner);
  await db.update('Cart', { id: cart.id }, { couponCode: null });
  return cartSummary(await db.findFirst('Cart', { where: { id: cart.id } }));
}
