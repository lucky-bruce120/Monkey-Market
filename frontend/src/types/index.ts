export type Role = 'CUSTOMER' | 'SELLER' | 'ADMIN' | 'SUPER_ADMIN';

export interface ApiErrorShape { message: string; code: string; details?: unknown }
export interface ApiResponse<T> { success: boolean; data: T; meta?: PaginationMeta; error?: ApiErrorShape }
export interface PaginationMeta { page: number; limit: number; total: number; totalPages: number; hasNext: boolean; hasPrev: boolean }

export interface User {
  id: string; email: string; role: Role; status: string; emailVerified: boolean; createdAt: string;
  profile?: Profile | null; seller?: Seller | null;
}
export interface Profile {
  id?: string; firstName: string; lastName: string; phone?: string | null; avatarUrl?: string | null;
  locale?: string; currency?: string; country?: string; timezone?: string;
}
export interface Seller {
  id: string; userId?: string; businessName: string; status: string; commissionRate: number;
  verifiedAt?: string | null; store?: Store | null; user?: User;
}
export interface Store {
  id: string; sellerId?: string; name: string; slug: string; description: string;
  logoUrl?: string | null; bannerUrl?: string | null; location?: string | null; country?: string | null;
}
export interface Category { id: string; name: string; slug: string; imageUrl?: string | null; icon?: string | null; productCount?: number; parentId?: string | null; parent?: Category | null }
export interface StoreSummary extends Store {
  productCount: number; soldCount: number; averageRating: number; favoriteCount: number; coverUrl?: string | null;
}
export interface Brand { id: string; name: string; slug: string; logoUrl?: string | null }
export interface ProductImage { id: string; url: string; alt?: string | null; position: number }
export interface Variant { id: string; name: string; sku: string; price?: number | null; stock: number; attributes: Record<string, unknown>; imageUrl?: string | null }
export interface Product {
  id: string; name: string; slug: string; description: string; sku: string;
  price: number; discountPrice?: number | null; compareAtPrice?: number | null; displayPrice?: number; discountPercent?: number;
  maxQuantityPerOrder?: number | null; lowStockThreshold?: number; highlightAsBestSeller?: boolean; showUrgencyBar?: boolean; urgencyThreshold?: number;
  shippingOrigin?: string | null; deliveryEstimate?: string | null; promoText?: string | null; promoCode?: string | null;
  sellerRating?: number; sellerReviewCount?: number; sellerProductCount?: number;
  stock: number; status: string; averageRating: number; reviewCount: number; soldCount: number; soldToday?: number;
  isFeatured: boolean; isFlashDeal: boolean; country: string; currency: string;
  category?: Category | null; brand?: Brand | null; seller?: Seller | null;
  images?: ProductImage[]; imageUrl?: string | null; variants?: Variant[];
  specifications?: Record<string, unknown> | null; shippingInfo?: Record<string, any> | null;
  createdAt?: string; flashStart?: string | null; flashEnd?: string | null;
}
export interface Review {
  id: string; rating: number; title?: string | null; body: string; status: string;
  sellerResponse?: string | null; helpfulCount: number; createdAt: string;
  user?: User; product?: Product; isVerifiedPurchase?: boolean;
}
export interface CartLine {
  id: string; productId: string; variantId?: string | null; quantity: number; name: string; slug: string;
  image?: string | null; sku: string; variantName?: string | null; sellerId: string; storeName: string;
  unitPrice: number; originalPrice: number; lineTotal: number; stock: number; available: boolean; freeShipping: boolean;
}
export interface Cart {
  id: string; currency: string; couponCode?: string | null; lines: CartLine[]; itemCount: number;
  subtotal: number; discount: number; shipping: number; tax: number; total: number; couponError?: string | null;
}
export interface WishlistItem { id: string; productId: string; addedAt: string; product: Product | null }
export interface Address {
  fullName: string; phone: string; line1: string; line2?: string; city: string;
  state?: string; postalCode: string; country: string;
}
export interface OrderItem {
  id: string; productId: string; sellerId: string; nameSnapshot: string; imageUrl?: string | null;
  sku: string; unitPrice: number; quantity: number; lineTotal: number; variantInfo?: unknown;
}
export interface SellerOrder {
  id: string; sellerId: string; orderId: string; subtotal: number; commission: number;
  netAmount: number; status: string; seller?: Seller; order?: Order;
}
export interface Payment {
  id: string; provider: string; status: string; amount: number; currency: string;
  checkoutUrl?: string | null; providerPaymentId?: string | null; createdAt: string;
}
export interface Shipment {
  id: string; sellerId: string; provider: string; trackingNumber?: string | null;
  status: string; estimatedDelivery?: string | null; shippedAt?: string | null; deliveredAt?: string | null;
}
export interface Refund { id: string; amount: number; reason: string; status: string; createdAt: string; providerRef?: string | null }
export interface Order {
  id: string; orderNumber: string; userId: string; status: string; paymentStatus: string;
  subtotal: number; discount: number; shipping: number; tax: number; total: number; currency: string;
  couponCode?: string | null; shippingAddress: Address; billingAddress: Address;
  deliveryMethod: string; paymentMethod: string; notes?: string | null; createdAt: string; updatedAt: string;
  items?: OrderItem[]; sellerOrders?: SellerOrder[]; payments?: Payment[]; shipments?: Shipment[]; refunds?: Refund[];
  user?: User; itemCount?: number;
}
export interface Coupon {
  id: string; code: string; type: 'PERCENT' | 'FIXED'; value: number; minOrder: number;
  maxDiscount?: number | null; usageLimit?: number | null; usedCount: number; endsAt?: string | null; isActive: boolean;
}
export interface Promotion { id: string; name: string; description?: string | null; bannerUrl?: string | null; startsAt: string; endsAt: string; isActive: boolean }
export interface Notification { id: string; type: string; title: string; body: string; data?: unknown; isRead: boolean; createdAt: string }
export interface Message { id: string; subject: string; body: string; isRead: boolean; createdAt: string; from?: User; to?: User }
export interface Payout { id: string; amount: number; currency: string; method: string; status: string; reference?: string | null; requestedAt: string }
export interface CmsPage { slug: string; title: string; subtitle: string; sections: { heading: string; body: string }[]; updatedAt: string }
export interface AdminDashboard {
  stats: Record<string, number>; sales: { date: string; revenue: number; orders: number }[];
  orderStatus: { status: string; count: number }[]; recentOrders: Order[]; pendingSellersList: Seller[]; topProducts: Product[];
}
export interface SellerDashboard {
  seller: Seller; stats: Record<string, number>; sales: { date: string; revenue: number; orders: number }[];
  recentOrders: SellerOrder[]; topProducts: Product[];
}
