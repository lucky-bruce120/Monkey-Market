import bcrypt from 'bcryptjs';

const now = Date.now();
const iso = (offsetDays = 0) => new Date(now + offsetDays * 86_400_000).toISOString();
const img = (seed: string) => `https://picsum.photos/seed/${seed}/900/900`;
const catImg = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=640&h=640&q=75`;

/** Realistic development fixtures only. Never imported by production seeding. */
export function buildSeedData(): Record<string, any[]> {
  const passwordHash = bcrypt.hashSync('Passw0rd!', 10);
  const users = [
    { id: 'u-admin', email: 'admin@monkeymarket.test', passwordHash, role: 'SUPER_ADMIN', status: 'ACTIVE', emailVerified: true },
    { id: 'u-seller1', email: 'seller@monkeymarket.test', passwordHash, role: 'SELLER', status: 'ACTIVE', emailVerified: true },
    { id: 'u-seller2', email: 'store@monkeymarket.test', passwordHash, role: 'SELLER', status: 'ACTIVE', emailVerified: true },
    { id: 'u-customer', email: 'customer@monkeymarket.test', passwordHash, role: 'CUSTOMER', status: 'ACTIVE', emailVerified: true },
  ].map((u) => ({ ...u, createdAt: iso(-60), updatedAt: iso(-1) }));

  const profiles = [
    { userId: 'u-admin', firstName: 'Alex', lastName: 'Morgan', country: 'US', locale: 'en', currency: 'USD' },
    { userId: 'u-seller1', firstName: 'Kofi', lastName: 'Mensah', phone: '+233 24 000 1111', country: 'GH', locale: 'en', currency: 'USD' },
    { userId: 'u-seller2', firstName: 'Mei', lastName: 'Chen', phone: '+86 21 0000 2222', country: 'CN', locale: 'en', currency: 'USD' },
    { userId: 'u-customer', firstName: 'Jordan', lastName: 'Lee', phone: '+1 202 555 0133', country: 'US', locale: 'en', currency: 'USD' },
  ].map((p) => ({ id: `profile-${p.userId}`, ...p, createdAt: iso(-60), updatedAt: iso(-1) }));

  const sellers = [
    { id: 'seller-1', userId: 'u-seller1', businessName: 'Kofi Digital Hub', status: 'ACTIVE', commissionRate: 10, verifiedAt: iso(-50), taxId: 'GH-001-223344' },
    { id: 'seller-2', userId: 'u-seller2', businessName: 'Oriental Living Co.', status: 'ACTIVE', commissionRate: 12, verifiedAt: iso(-40), taxId: 'CN-88221100' },
  ].map((s) => ({ ...s, createdAt: iso(-55), updatedAt: iso(-2) }));

  const stores = [
    { id: 'store-1', sellerId: 'seller-1', name: 'Kofi Digital Hub', slug: 'kofi-digital-hub', description: 'Tech accessories and smart gadgets curated for everyday life. Ships worldwide from Accra.', logoUrl: img('store-kofi'), bannerUrl: img('store-kofi-banner'), location: 'Accra', country: 'GH' },
    { id: 'store-2', sellerId: 'seller-2', name: 'Oriental Living', slug: 'oriental-living', description: 'Modern home essentials and lifestyle goods with a touch of Eastern craft.', logoUrl: img('store-oriental'), bannerUrl: img('store-oriental-banner'), location: 'Shanghai', country: 'CN' },
  ].map((s) => ({ ...s, createdAt: iso(-55), updatedAt: iso(-2) }));

  const categories = [
    { id: 'cat-electronics', name: 'Electronics', slug: 'electronics', icon: 'Laptop', description: 'Gadgets, audio, and smart devices', imageUrl: catImg('photo-1498049794561-7780e7231661'), position: 1 },
    { id: 'cat-fashion', name: 'Fashion', slug: 'fashion', icon: 'Shirt', description: 'Clothing, bags and accessories', imageUrl: catImg('photo-1445205170230-053b83016050'), position: 2 },
    { id: 'cat-home', name: 'Home & Living', slug: 'home-living', icon: 'House', description: 'Furniture, decor and kitchen', imageUrl: catImg('photo-1555041469-a586c61ea9bc'), position: 3 },
    { id: 'cat-beauty', name: 'Beauty', slug: 'beauty', icon: 'Sparkles', description: 'Skincare, haircare and fragrances', imageUrl: catImg('photo-1596462502278-27bfdc403348'), position: 4 },
    { id: 'cat-sports', name: 'Sports & Outdoors', slug: 'sports-outdoors', icon: 'Dumbbell', description: 'Fitness and adventure gear', imageUrl: catImg('photo-1517836357463-d25dfeac3438'), position: 5 },
    { id: 'cat-books', name: 'Books', slug: 'books', icon: 'BookOpen', description: 'Printed and digital books', imageUrl: catImg('photo-1495446815901-a7297e633e8d'), position: 6 },
    { id: 'cat-toys', name: 'Toys & Games', slug: 'toys-games', icon: 'Gamepad2', description: 'Toys for all ages', imageUrl: catImg('photo-1558060370-d644479cb6f7'), position: 7 },
    { id: 'cat-audio', name: 'Audio', slug: 'audio', icon: 'Headphones', description: 'Headphones and speakers', imageUrl: catImg('photo-1505740420928-5e560c06d30e'), position: 8, parentId: 'cat-electronics' },
  ].map((c) => ({ ...c, isActive: true, createdAt: iso(-60), updatedAt: iso(-10) }));

  const brands = [
    { id: 'brand-nova', name: 'NovaTech', slug: 'novatech' },
    { id: 'brand-aural', name: 'Aural', slug: 'aural' },
    { id: 'brand-zen', name: 'ZenHome', slug: 'zenhome' },
    { id: 'brand-tree', name: 'GreenLeaf', slug: 'greenleaf' },
    { id: 'brand-peak', name: 'PeakQuest', slug: 'peakquest' },
    { id: 'brand-ink', name: 'InkHouse', slug: 'inkhouse' },
  ].map((b) => ({ ...b, createdAt: iso(-60), updatedAt: iso(-10) }));

  type ProductSeed = {
    id: string; name: string; categoryId: string; brandId: string; sellerId: string; price: number;
    discountPrice?: number; stock: number; rating: number; reviews: number; sold: number;
    featured?: boolean; flash?: boolean; country: string; tags?: string[];
  };
  const productSeeds: ProductSeed[] = [
    { id: 'prod-1', name: 'NovaTech Pro Wireless Headphones', categoryId: 'cat-audio', brandId: 'brand-aural', sellerId: 'seller-1', price: 129.99, discountPrice: 89.99, stock: 84, rating: 4.8, reviews: 214, sold: 1204, featured: true, flash: true, country: 'US' },
    { id: 'prod-2', name: 'SmartFit Activity Watch 5', categoryId: 'cat-electronics', brandId: 'brand-nova', sellerId: 'seller-1', price: 199, discountPrice: 149, stock: 40, rating: 4.6, reviews: 118, sold: 890, featured: true, country: 'US' },
    { id: 'prod-3', name: 'ZenHome Ceramic Pour-Over Set', categoryId: 'cat-home', brandId: 'brand-zen', sellerId: 'seller-2', price: 48.5, discountPrice: 36.75, stock: 120, rating: 4.9, reviews: 302, sold: 2340, featured: true, country: 'CN' },
    { id: 'prod-4', name: 'Everyday Canvas Backpack', categoryId: 'cat-fashion', brandId: 'brand-peak', sellerId: 'seller-2', price: 59.9, discountPrice: 42, stock: 65, rating: 4.4, reviews: 96, sold: 612, country: 'CN' },
    { id: 'prod-5', name: 'GreenLeaf Botanical Skincare Kit', categoryId: 'cat-beauty', brandId: 'brand-tree', sellerId: 'seller-2', price: 74, discountPrice: 55.5, stock: 33, rating: 4.7, reviews: 188, sold: 977, featured: true, country: 'CN' },
    { id: 'prod-6', name: 'PeakQuest Trail Water Bottle 1L', categoryId: 'cat-sports', brandId: 'brand-peak', sellerId: 'seller-1', price: 24.99, discountPrice: 19.99, stock: 200, rating: 4.5, reviews: 74, sold: 1500, flash: true, country: 'GH' },
    { id: 'prod-7', name: 'NovaTech 65W GaN Charger', categoryId: 'cat-electronics', brandId: 'brand-nova', sellerId: 'seller-1', price: 45, discountPrice: 32.9, stock: 150, rating: 4.7, reviews: 156, sold: 1876, featured: true, flash: true, country: 'US' },
    { id: 'prod-8', name: 'Aural Pocket Bluetooth Speaker', categoryId: 'cat-audio', brandId: 'brand-aural', sellerId: 'seller-1', price: 69, discountPrice: 49, stock: 92, rating: 4.3, reviews: 65, sold: 430, country: 'US' },
    { id: 'prod-9', name: 'ZenHome Linen Duvet Cover', categoryId: 'cat-home', brandId: 'brand-zen', sellerId: 'seller-2', price: 89, stock: 48, rating: 4.8, reviews: 141, sold: 520, featured: true, country: 'CN' },
    { id: 'prod-10', name: 'InkHouse Atlas Notebook Set', categoryId: 'cat-books', brandId: 'brand-ink', sellerId: 'seller-2', price: 18.5, discountPrice: 14.9, stock: 300, rating: 4.6, reviews: 88, sold: 2400, country: 'CN' },
    { id: 'prod-11', name: 'Monkey Club Wooden Puzzle', categoryId: 'cat-toys', brandId: 'brand-tree', sellerId: 'seller-1', price: 29.99, discountPrice: 22.5, stock: 76, rating: 4.9, reviews: 51, sold: 380, country: 'GH' },
    { id: 'prod-12', name: 'PeakQuest Yoga Mat Pro', categoryId: 'cat-sports', brandId: 'brand-peak', sellerId: 'seller-2', price: 54, discountPrice: 39, stock: 55, rating: 4.5, reviews: 103, sold: 744, country: 'CN' },
    { id: 'prod-13', name: 'Aural Studio Monitor Headphones', categoryId: 'cat-audio', brandId: 'brand-aural', sellerId: 'seller-1', price: 249, stock: 18, rating: 4.8, reviews: 47, sold: 190, country: 'US' },
    { id: 'prod-14', name: 'NovaTech Mechanical Keyboard', categoryId: 'cat-electronics', brandId: 'brand-nova', sellerId: 'seller-1', price: 119, discountPrice: 99, stock: 27, rating: 4.7, reviews: 132, sold: 860, country: 'US' },
    { id: 'prod-15', name: 'GreenLeaf Bamboo Kitchen Board', categoryId: 'cat-home', brandId: 'brand-tree', sellerId: 'seller-2', price: 27.5, stock: 90, rating: 4.4, reviews: 39, sold: 310, country: 'CN' },
    { id: 'prod-16', name: 'Everyday UV Sunglasses', categoryId: 'cat-fashion', brandId: 'brand-peak', sellerId: 'seller-2', price: 35, discountPrice: 24.5, stock: 110, rating: 4.2, reviews: 57, sold: 690, country: 'CN' },
  ];

  const products = productSeeds.map((p, i) => ({
    id: p.id,
    sellerId: p.sellerId,
    categoryId: p.categoryId,
    brandId: p.brandId,
    name: p.name,
    slug: p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
    description: `${p.name} is designed for people who value quality, reliability and smart design. Built with carefully selected materials and tested for daily use, it delivers excellent value whether at home, at work or on the move. Backed by our seller warranty and Monkey Market buyer protection.`,
    sku: `MM-${String(i + 1).padStart(5, '0')}`,
    price: p.price,
    discountPrice: p.discountPrice ?? null,
    stock: p.stock,
    lowStockThreshold: 10,
    status: 'ACTIVE',
    isFeatured: Boolean(p.featured),
    isFlashDeal: Boolean(p.flash),
    flashStart: p.flash ? iso(-1) : null,
    flashEnd: p.flash ? iso(2) : null,
    weight: 0.5 + i * 0.1,
    currency: 'USD',
    country: p.country,
    specifications: { Material: 'Premium composite', Warranty: '12 months', 'Country of origin': p.country },
    shippingInfo: { freeShipping: p.price > 100, estimatedDays: '5-12 business days', shipsFrom: p.country },
    averageRating: p.rating,
    reviewCount: p.reviews,
    soldCount: p.sold,
    createdAt: iso(-45 + i),
    updatedAt: iso(-i),
  }));

  const images = products.flatMap((p) => [0, 1, 2].map((n) => ({
    id: `${p.id}-img-${n}`,
    productId: p.id,
    url: img(`${p.id}-${n}`),
    publicId: null,
    alt: `${p.name} - view ${n + 1}`,
    position: n,
  })));

  const variants = products.filter((p) => ['prod-1', 'prod-2', 'prod-4', 'prod-12'].includes(p.id)).flatMap((p) =>
    ['Black', 'Sand', 'Forest'].map((color, i) => ({
      id: `${p.id}-var-${i}`,
      productId: p.id,
      name: color,
      sku: `${p.sku}-${color.toUpperCase()}`,
      price: p.price,
      stock: Math.floor(p.stock / 3),
      attributes: { color },
      imageUrl: img(`${p.id}-${color.toLowerCase()}`),
    })),
  );

  const inventory = products.map((p) => ({
    id: `inv-${p.id}`, productId: p.id, quantity: p.stock, reserved: 0, reorderLevel: 10, updatedAt: iso(-1),
  }));

  const reviews = [
    { id: 'rev-1', productId: 'prod-1', userId: 'u-customer', rating: 5, title: 'Excellent sound', body: 'Rich bass and very comfortable for long calls. Delivery was quick too.', isVerifiedPurchase: true, status: 'APPROVED' },
    { id: 'rev-2', productId: 'prod-3', userId: 'u-customer', rating: 5, title: 'Beautiful craftsmanship', body: 'The ceramic set looks even better in person. Highly recommended.', isVerifiedPurchase: true, status: 'APPROVED' },
    { id: 'rev-3', productId: 'prod-7', userId: 'u-admin', rating: 4, title: 'Fast charging', body: 'Powers my laptop and phone at the same time without getting hot.', isVerifiedPurchase: false, status: 'APPROVED' },
  ].map((r) => ({ ...r, sellerResponse: null, helpfulCount: 3, createdAt: iso(-7), updatedAt: iso(-7) }));

  const coupons = [
    { id: 'coupon-welcome', code: 'WELCOME10', type: 'PERCENT', value: 10, minOrder: 50, maxDiscount: 30, usageLimit: 1000, usedCount: 120, startsAt: iso(-30), endsAt: iso(60), sellerId: null, isActive: true },
    { id: 'coupon-ship', code: 'FREESHIP', type: 'FIXED', value: 5.99, minOrder: 40, maxDiscount: null, usageLimit: 500, usedCount: 47, startsAt: iso(-20), endsAt: iso(40), sellerId: null, isActive: true },
    { id: 'coupon-tech', code: 'TECH15', type: 'PERCENT', value: 15, minOrder: 100, maxDiscount: 50, usageLimit: 200, usedCount: 18, startsAt: iso(-10), endsAt: iso(30), sellerId: 'seller-1', isActive: true },
  ].map((c) => ({ ...c, createdAt: iso(-30), updatedAt: iso(-1) }));

  const promotions = [
    { id: 'promo-1', sellerId: null, name: 'Global Flash Week', description: 'Up to 60% off selected products', bannerUrl: img('promo-flash'), startsAt: iso(-2), endsAt: iso(5), isActive: true },
    { id: 'promo-2', sellerId: 'seller-2', name: 'Home Refresh', description: 'Modern living essentials', bannerUrl: img('promo-home'), startsAt: iso(-3), endsAt: iso(10), isActive: true },
  ].map((p) => ({ ...p, createdAt: iso(-5), updatedAt: iso(-1) }));

  const orders = [
    {
      id: 'order-1', orderNumber: 'MM-20261101-0001', userId: 'u-customer', status: 'DELIVERED',
      subtotal: 122.89, discount: 12.29, shipping: 0, tax: 0, total: 110.6, currency: 'USD', couponCode: 'WELCOME10',
      shippingAddress: { fullName: 'Jordan Lee', line1: '18 Market Street', city: 'New York', state: 'NY', postalCode: '10001', country: 'US', phone: '+12025550133' },
      billingAddress: { fullName: 'Jordan Lee', line1: '18 Market Street', city: 'New York', state: 'NY', postalCode: '10001', country: 'US' },
      deliveryMethod: 'EXPRESS', paymentMethod: 'STRIPE', paymentStatus: 'PAID', notes: '',
      createdAt: iso(-12), updatedAt: iso(-5),
    },
    {
      id: 'order-2', orderNumber: 'MM-20261125-0002', userId: 'u-customer', status: 'PROCESSING',
      subtotal: 48.5, discount: 0, shipping: 5.99, tax: 0, total: 54.49, currency: 'USD', couponCode: null,
      shippingAddress: { fullName: 'Jordan Lee', line1: '18 Market Street', city: 'New York', state: 'NY', postalCode: '10001', country: 'US', phone: '+12025550133' },
      billingAddress: { fullName: 'Jordan Lee', line1: '18 Market Street', city: 'New York', state: 'NY', postalCode: '10001', country: 'US' },
      deliveryMethod: 'STANDARD', paymentMethod: 'PAYPAL', paymentStatus: 'PAID', notes: '',
      createdAt: iso(-4), updatedAt: iso(-3),
    },
  ];

  const orderItems = [
    { id: 'item-1', orderId: 'order-1', productId: 'prod-1', sellerId: 'seller-1', nameSnapshot: 'NovaTech Pro Wireless Headphones', imageUrl: img('prod-1-0'), sku: 'MM-00001', unitPrice: 89.99, quantity: 1, lineTotal: 89.99, variantInfo: null },
    { id: 'item-2', orderId: 'order-1', productId: 'prod-7', sellerId: 'seller-1', nameSnapshot: 'NovaTech 65W GaN Charger', imageUrl: img('prod-7-0'), sku: 'MM-00007', unitPrice: 32.9, quantity: 1, lineTotal: 32.9, variantInfo: null },
    { id: 'item-3', orderId: 'order-2', productId: 'prod-3', sellerId: 'seller-2', nameSnapshot: 'ZenHome Ceramic Pour-Over Set', imageUrl: img('prod-3-0'), sku: 'MM-00003', unitPrice: 48.5, quantity: 1, lineTotal: 48.5, variantInfo: null },
  ];

  const sellerOrders = [
    { id: 'so-1', orderId: 'order-1', sellerId: 'seller-1', subtotal: 122.89, commission: 12.29, netAmount: 110.6, status: 'DELIVERED', payoutId: null, createdAt: iso(-12) },
    { id: 'so-2', orderId: 'order-2', sellerId: 'seller-2', subtotal: 48.5, commission: 5.82, netAmount: 42.68, status: 'PROCESSING', payoutId: null, createdAt: iso(-4) },
  ];

  const payments = [
    { id: 'pay-1', orderId: 'order-1', provider: 'STRIPE', providerPaymentId: 'pi_sandbox_dev_1', status: 'PAID', amount: 110.6, currency: 'USD', checkoutUrl: null, metadata: { mode: 'sandbox' }, createdAt: iso(-12), updatedAt: iso(-12) },
    { id: 'pay-2', orderId: 'order-2', provider: 'PAYPAL', providerPaymentId: 'PAYID-SANDBOX-2', status: 'PAID', amount: 54.49, currency: 'USD', checkoutUrl: null, metadata: { mode: 'sandbox' }, createdAt: iso(-4), updatedAt: iso(-4) },
  ];

  const transactions = [
    { id: 'tx-1', paymentId: 'pay-1', orderId: 'order-1', type: 'PAYMENT', amount: 110.6, currency: 'USD', status: 'COMPLETED', reference: 'pi_sandbox_dev_1', metadata: null, createdAt: iso(-12) },
    { id: 'tx-2', paymentId: 'pay-2', orderId: 'order-2', type: 'PAYMENT', amount: 54.49, currency: 'USD', status: 'COMPLETED', reference: 'PAYID-SANDBOX-2', metadata: null, createdAt: iso(-4) },
  ];

  const shipments = [
    { id: 'ship-1', orderId: 'order-1', sellerId: 'seller-1', provider: 'DHL', trackingNumber: 'DHLMM123456', status: 'DELIVERED', estimatedDelivery: iso(-6), shippedAt: iso(-10), deliveredAt: iso(-5), createdAt: iso(-12) },
    { id: 'ship-2', orderId: 'order-2', sellerId: 'seller-2', provider: 'FedEx', trackingNumber: 'FDXMM987654', status: 'IN_TRANSIT', estimatedDelivery: iso(2), shippedAt: iso(-3), deliveredAt: null, createdAt: iso(-4) },
  ];

  const notifications = [
    { id: 'notif-1', userId: 'u-customer', type: 'ORDER', title: 'Order shipped', body: 'Your order MM-20261125-0002 is on its way.', data: { orderId: 'order-2' }, isRead: false, createdAt: iso(-3) },
    { id: 'notif-2', userId: 'u-seller1', type: 'PAYOUT', title: 'Payout available', body: 'You have $110.60 available for withdrawal.', data: null, isRead: false, createdAt: iso(-4) },
  ];

  return {
    User: users,
    UserProfile: profiles,
    Seller: sellers,
    Store: stores,
    Category: categories,
    Brand: brands,
    Product: products,
    ProductImage: images,
    ProductVariant: variants,
    Inventory: inventory,
    Review: reviews,
    Coupon: coupons,
    Promotion: promotions,
    Order: orders,
    OrderItem: orderItems,
    SellerOrder: sellerOrders,
    Payment: payments,
    Transaction: transactions,
    Shipment: shipments,
    Notification: notifications,
    Cart: [],
    CartItem: [],
    Wishlist: [],
    WishlistItem: [],
    Refund: [],
    SellerPayout: [],
    AdminLog: [],
    RefreshToken: [],
    RecentlyViewed: [],
    Setting: [],
    ShippingAddress: [],
    Message: [],
  };
}
