export const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export function effectivePrice(product: { price: unknown; discountPrice?: unknown; isFlashDeal?: boolean; flashStart?: Date | string | null; flashEnd?: Date | string | null }): number {
  const price = Number(product.price);
  const discount = product.discountPrice == null ? null : Number(product.discountPrice);
  if (discount === null || discount >= price) return price;
  if (product.isFlashDeal && product.flashStart && product.flashEnd) {
    const now = Date.now();
    if (now < new Date(product.flashStart).getTime() || now > new Date(product.flashEnd).getTime()) return price;
  }
  return discount;
}

export function discountPercent(price: number, discountPrice?: number | null) {
  if (!discountPrice || discountPrice >= price) return 0;
  return Math.round(((price - discountPrice) / price) * 100);
}

export type Totals = { subtotal: number; discount: number; shipping: number; tax: number; total: number };
export function calculateTotals(input: {
  lines: { price: number; quantity: number }[];
  coupon?: { type: 'PERCENT' | 'FIXED'; value: number; minOrder: number; maxDiscount?: number | null } | null;
  shippingFee?: number;
  taxRate?: number;
  freeShippingThreshold?: number;
}): Totals {
  const subtotal = round(input.lines.reduce((sum, l) => sum + l.price * l.quantity, 0));
  let discount = 0;
  if (input.coupon && subtotal >= Number(input.coupon.minOrder)) {
    discount = input.coupon.type === 'PERCENT' ? (subtotal * Number(input.coupon.value)) / 100 : Number(input.coupon.value);
    if (input.coupon.maxDiscount != null) discount = Math.min(discount, Number(input.coupon.maxDiscount));
    discount = Math.min(discount, subtotal);
  }
  const afterDiscount = subtotal - discount;
  const shipping = input.freeShippingThreshold && afterDiscount >= input.freeShippingThreshold ? 0 : round(input.shippingFee ?? 0);
  const tax = round(afterDiscount * (input.taxRate ?? 0));
  return { subtotal, discount: round(discount), shipping, tax, total: round(afterDiscount + shipping + tax) };
}

export function convert(amount: number, rate: number) {
  return round(amount * rate);
}
