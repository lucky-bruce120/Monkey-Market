// Relation metadata shared by the in-memory store. Each entry describes how a
// relation is joined: [targetModel, foreignKeyOnTarget, keyOnSource, isCollection].
export const RELATIONS: Record<string, Record<string, [string, string, string, boolean]>> = {
  User: {
    profile: ['UserProfile', 'userId', 'id', false],
    seller: ['Seller', 'userId', 'id', false],
    cart: ['Cart', 'userId', 'id', false],
    wishlist: ['Wishlist', 'userId', 'id', false],
    orders: ['Order', 'userId', 'id', true],
    reviews: ['Review', 'userId', 'id', true],
    addresses: ['ShippingAddress', 'userId', 'id', true],
    notifications: ['Notification', 'userId', 'id', true],
    refreshTokens: ['RefreshToken', 'userId', 'id', true],
  },
  Seller: {
    user: ['User', 'id', 'userId', false],
    store: ['Store', 'sellerId', 'id', false],
    products: ['Product', 'sellerId', 'id', true],
    sellerOrders: ['SellerOrder', 'sellerId', 'id', true],
    payouts: ['SellerPayout', 'sellerId', 'id', true],
  },
  Store: { seller: ['Seller', 'id', 'sellerId', false] },
  Product: {
    seller: ['Seller', 'id', 'sellerId', false],
    category: ['Category', 'id', 'categoryId', false],
    brand: ['Brand', 'id', 'brandId', false],
    images: ['ProductImage', 'productId', 'id', true],
    variants: ['ProductVariant', 'productId', 'id', true],
    inventory: ['Inventory', 'productId', 'id', false],
    reviews: ['Review', 'productId', 'id', true],
    orderItems: ['OrderItem', 'productId', 'id', true],
  },
  ProductImage: { product: ['Product', 'id', 'productId', false] },
  ProductVariant: { product: ['Product', 'id', 'productId', false] },
  Category: {
    parent: ['Category', 'id', 'parentId', false],
    children: ['Category', 'parentId', 'id', true],
    products: ['Product', 'categoryId', 'id', true],
  },
  Brand: { products: ['Product', 'brandId', 'id', true] },
  Inventory: { product: ['Product', 'id', 'productId', false] },
  Cart: {
    user: ['User', 'id', 'userId', false],
    items: ['CartItem', 'cartId', 'id', true],
  },
  CartItem: {
    cart: ['Cart', 'id', 'cartId', false],
    product: ['Product', 'id', 'productId', false],
    variant: ['ProductVariant', 'id', 'variantId', false],
  },
  Wishlist: {
    user: ['User', 'id', 'userId', false],
    items: ['WishlistItem', 'wishlistId', 'id', true],
  },
  WishlistItem: {
    wishlist: ['Wishlist', 'id', 'wishlistId', false],
    product: ['Product', 'id', 'productId', false],
  },
  Order: {
    user: ['User', 'id', 'userId', false],
    items: ['OrderItem', 'orderId', 'id', true],
    sellerOrders: ['SellerOrder', 'orderId', 'id', true],
    payments: ['Payment', 'orderId', 'id', true],
    shipments: ['Shipment', 'orderId', 'id', true],
    refunds: ['Refund', 'orderId', 'id', true],
  },
  OrderItem: {
    order: ['Order', 'id', 'orderId', false],
    product: ['Product', 'id', 'productId', false],
  },
  SellerOrder: {
    order: ['Order', 'id', 'orderId', false],
    seller: ['Seller', 'id', 'sellerId', false],
  },
  Payment: {
    order: ['Order', 'id', 'orderId', false],
    transactions: ['Transaction', 'paymentId', 'id', true],
  },
  Transaction: { payment: ['Payment', 'id', 'paymentId', false] },
  Refund: {
    order: ['Order', 'id', 'orderId', false],
    orderItem: ['OrderItem', 'id', 'orderItemId', false],
  },
  Shipment: {
    order: ['Order', 'id', 'orderId', false],
    seller: ['Seller', 'id', 'sellerId', false],
  },
  Review: {
    product: ['Product', 'id', 'productId', false],
    user: ['User', 'id', 'userId', false],
  },
  Coupon: { seller: ['Seller', 'id', 'sellerId', false] },
  Promotion: { seller: ['Seller', 'id', 'sellerId', false] },
  Notification: { user: ['User', 'id', 'userId', false] },
  Message: {
    from: ['User', 'id', 'fromId', false],
    to: ['User', 'id', 'toId', false],
  },
  SellerPayout: {
    seller: ['Seller', 'id', 'sellerId', false],
    sellerOrders: ['SellerOrder', 'payoutId', 'id', true],
  },
  AdminLog: { admin: ['User', 'id', 'adminId', false] },
  RefreshToken: { user: ['User', 'id', 'userId', false] },
  ShippingAddress: { user: ['User', 'id', 'userId', false] },
};
