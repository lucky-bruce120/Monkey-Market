import { z } from 'zod';

const email = z.email('Enter a valid email address');
const password = z.string().min(8, 'Password must be at least 8 characters').max(128);
const name = z.string().min(2, 'Enter at least 2 characters').max(80);

export const registerSchema = z.object({
  email,
  password,
  firstName: name,
  lastName: name,
  phone: z.string().max(30).optional(),
  country: z.string().regex(/^[A-Z]{2}$/).default('RW'),
  currency: z.string().regex(/^[A-Z]{3}$/, 'Use a 3-letter currency code').default('USD'),
  locale: z.string().min(2).max(5).default('en'),
  timezone: z.string().max(64).default('UTC'),
  guestId: z.string().optional(),
});

export const sellerRegisterSchema = registerSchema.extend({
  businessName: name,
  taxId: z.string().max(40).optional(),
  storeName: name,
  storeDescription: z.string().max(2000).optional(),
  location: z.string().max(80).optional(),
  country: z.string().regex(/^[A-Z]{2}$/).default('RW'),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password'),
  guestId: z.string().optional(),
});

export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ token: z.string().min(10), password });
export const verifySchema = z.object({ token: z.string().min(6) });

/** Local uploads return a same-origin `/uploads/...` path; remote images use absolute URLs. */
const uploadPath = z.string().regex(/^\/uploads\/(?:[A-Za-z0-9._-]+\/)*[A-Za-z0-9._-]+$/, 'Invalid image path').refine((value) => !value.includes('..'), 'Invalid image path');
export const mediaUrl = z.union([z.url(), uploadPath]);

export const productSchema = z.object({
  name: name.max(180),
  description: z.string().min(20, 'Description must be at least 20 characters').max(10000),
  sku: z.string().min(3).max(60).optional(),
  categoryId: z.string().min(1),
  brandId: z.string().nullable().optional(),
  price: z.number().positive('Price must be greater than zero'),
  discountPrice: z.number().positive().nullable().optional(),
  compareAtPrice: z.number().positive().nullable().optional(),
  maxQuantityPerOrder: z.number().int().positive().nullable().optional(),
  stock: z.number().int().min(0),
  lowStockThreshold: z.number().int().min(0).optional(),
  highlightAsBestSeller: z.boolean().optional(),
  showUrgencyBar: z.boolean().optional(),
  urgencyThreshold: z.number().int().min(1).max(999).optional(),
  shippingOrigin: z.string().max(80).nullable().optional(),
  deliveryEstimate: z.string().max(80).nullable().optional(),
  promoText: z.string().max(200).nullable().optional(),
  promoCode: z.string().max(40).nullable().optional(),
  status: z.enum(['DRAFT', 'ACTIVE', 'INACTIVE']).default('ACTIVE'),
  isFeatured: z.boolean().optional(),
  isFlashDeal: z.boolean().optional(),
  flashStart: z.string().datetime().nullable().optional(),
  flashEnd: z.string().datetime().nullable().optional(),
  weight: z.number().positive().nullable().optional(),
  currency: z.string().regex(/^[A-Z]{3}$/).default('USD'),
  country: z.string().regex(/^[A-Z]{2}$/).default('RW'),
  specifications: z.record(z.string(), z.unknown()).optional(),
  shippingInfo: z.record(z.string(), z.unknown()).optional(),
  images: z.array(z.object({ url: mediaUrl, publicId: z.string().optional(), alt: z.string().optional() })).min(1, 'Add at least one image').max(6, 'A product can have up to six images'),
  variants: z.array(z.object({ name: name, sku: z.string().min(2), price: z.number().positive().optional(), stock: z.number().int().min(0).default(0), attributes: z.record(z.string(), z.unknown()), imageUrl: mediaUrl.optional() })).optional(),
});

export const productQuerySchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  brand: z.string().optional(),
  seller: z.string().optional(),
  country: z.string().regex(/^[A-Z]{2}$/).optional(),
  availability: z.enum(['all', 'in-stock', 'out-of-stock']).optional(),
  discount: z.enum(['all', 'discounted']).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  sort: z.enum(['relevance', 'price-asc', 'price-desc', 'newest', 'rating', 'best-selling', 'discount']).default('relevance'),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  ids: z.string().optional(),
  featured: z.enum(['true', 'false']).optional(),
  flash: z.enum(['true', 'false']).optional(),
}).refine((query) => query.minPrice === undefined || query.maxPrice === undefined || query.minPrice <= query.maxPrice, {
  path: ['maxPrice'], message: 'Maximum price must be at least the minimum price',
});

export const cartSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().optional(),
  quantity: z.number().int().min(1).max(99).default(1),
});
export const cartUpdateSchema = z.object({ quantity: z.number().int().min(0).max(99) });
export const couponSchema = z.object({ code: z.string().min(2).max(30).transform((v) => v.toUpperCase()) });

const address = z.object({
  fullName: name,
  phone: z.string().min(5).max(30),
  line1: z.string().min(3).max(150),
  line2: z.string().max(150).optional(),
  city: z.string().min(2).max(80),
  state: z.string().max(80).optional(),
  postalCode: z.string().min(2).max(20),
  country: z.string().min(2).max(2),
});
export const checkoutSchema = z.object({
  shippingAddress: address,
  billingAddress: address.optional(),
  sameAsShipping: z.boolean().default(true),
  deliveryMethod: z.enum(['STANDARD', 'EXPRESS', 'OVERNIGHT']).default('STANDARD'),
  paymentMethod: z.enum(['STRIPE', 'PAYPAL', 'MTN_MOMO', 'AIRTEL_MONEY']),
  couponCode: z.string().optional(),
  notes: z.string().max(1000).optional(),
  currency: z.string().regex(/^[A-Z]{3}$/).default('RWF'),
}).refine((checkout) => checkout.sameAsShipping || Boolean(checkout.billingAddress), {
  path: ['billingAddress'], message: 'Enter a billing address or select same as shipping',
});

export const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().max(120).optional(),
  body: z.string().min(10).max(2000),
});

export const statusSchema = z.object({
  status: z.enum(['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED', 'PARTIALLY_REFUNDED']),
  note: z.string().optional(),
});

export const refundSchema = z.object({ reason: z.string().min(5).max(1000), amount: z.number().positive().optional() });

export const categorySchema = z.object({
  name,
  slug: z.string().regex(/^[a-z0-9-]+$/).min(2).max(60),
  description: z.string().max(1000).optional(),
  imageUrl: z.url().optional().or(z.literal('')),
  icon: z.string().max(40).optional(),
  parentId: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
  position: z.number().int().optional(),
});

export const couponAdminSchema = z.object({
  code: z.string().min(3).max(30).transform((v) => v.toUpperCase()),
  type: z.enum(['PERCENT', 'FIXED']),
  value: z.number().positive(),
  minOrder: z.number().min(0).default(0),
  maxDiscount: z.number().positive().nullable().optional(),
  usageLimit: z.number().int().positive().nullable().optional(),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
  sellerId: z.string().nullable().optional(),
  isActive: z.boolean().default(true),
});

export const promotionSchema = z.object({
  name,
  description: z.string().max(1000).optional(),
  bannerUrl: z.url().optional().or(z.literal('')),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  isActive: z.boolean().default(true),
});

export const sellerVerifySchema = z.object({ approve: z.boolean(), reason: z.string().max(500).optional(), commissionRate: z.number().min(0).max(50).optional() });
export const payoutSchema = z.object({ amount: z.number().positive(), method: z.string().min(2).max(60), note: z.string().max(500).optional() });
export const addressSchema = address;
export const profileSchema = z.object({
  firstName: name,
  lastName: name,
  phone: z.string().max(30).optional(),
  avatarUrl: z.url().optional().or(z.literal('')),
  locale: z.string().max(5).optional(),
  currency: z.string().min(3).max(3).optional(),
  country: z.string().min(2).max(2).optional(),
  timezone: z.string().max(64).optional(),
});
export const messageSchema = z.object({
  toId: z.string().min(1),
  subject: z.string().min(2).max(150).optional(),
  body: z.string().min(5).max(5000),
  productId: z.string().min(1).optional(),
});
