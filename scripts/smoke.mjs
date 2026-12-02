// End-to-end API smoke test against a running local server.
const base = process.env.API_URL ?? 'http://localhost:4000/api';
let token = '';
let guest = 'smoke-guest-123456';
const results = [];

async function call(method, path, body, auth = token, suppressFailureLog = false) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      'x-guest-id': guest,
      ...(auth ? { authorization: `Bearer ${auth}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  results.push({ method, path, status: res.status, ok: json.success !== false });
  if (!res.ok && !suppressFailureLog) {
    console.error(`FAIL ${method} ${path}: ${res.status}`, JSON.stringify(json).slice(0, 400));
  }
  return { res, json };
}

function assert(condition, name) {
  if (!condition) throw new Error(`Assertion failed: ${name}`);
  console.log(`✓ ${name}`);
}

const health = await call('GET', '/health', undefined, '');
assert(health.json.data?.status === 'ok', 'health check');
const products = await call('GET', '/catalog/products?sort=best-selling&limit=6', undefined, '');
assert(products.json.data?.length > 0, 'product listing with sorting');
const suggestions = await call('GET', '/catalog/search/suggestions?q=head', undefined, '');
assert(suggestions.json.data?.products?.length > 0, 'search autocomplete');
const productDetail = await call('GET', `/catalog/products/${products.json.data[0].id}`, undefined, '');
assert(productDetail.json.data?.product?.images?.length > 0, 'product detail with images');
const translations = await call('GET', '/i18n/es', undefined, '');
assert(translations.json.data?.languages?.length === 20 && translations.json.data?.strings?.shop, 'i18n catalog with language list and fallback strings');

const login = await call('POST', '/auth/login', { email: 'customer@monkeymarket.test', password: 'Passw0rd!' }, '');
assert(login.json.data?.accessToken, 'customer login');
token = login.json.data.accessToken;
const me = await call('GET', '/auth/me');
assert(me.json.data?.role === 'CUSTOMER', 'authenticated profile');

const guestThreads = await call('GET', '/user/chat/threads', undefined, '', true);
assert(guestThreads.res.status === 401, 'chat threads require authentication');
results[results.length - 1].ok = true;
const customerMessage = await call('POST', '/user/chat/u-seller1', { body: `Smoke question ${Date.now()}: is this available?`, productId: 'prod-7' });
assert(customerMessage.json.data?.id && customerMessage.json.data?.productId === 'prod-7', 'customer sends product-linked seller message');
const customerThreads = await call('GET', '/user/chat/threads');
assert(customerThreads.json.data?.some((thread) => thread.product?.id === 'prod-7'), 'customer chat thread listing');

await call('DELETE', '/cart');
await call('POST', '/cart/items', { productId: 'prod-7', quantity: 2 });
const cart = await call('GET', '/cart');
assert(cart.json.data?.itemCount === 2, 'cart quantity');
const coupon = await call('POST', '/cart/coupon', { code: 'WELCOME10' });
assert(coupon.json.data?.discount > 0, 'coupon discount');
const checkout = await call('POST', '/orders/checkout', {
  shippingAddress: { fullName: 'Smoke Test', phone: '+12025550133', line1: '1 Test Road', city: 'New York', state: 'NY', postalCode: '10001', country: 'US' },
  sameAsShipping: true,
  deliveryMethod: 'STANDARD',
  paymentMethod: 'STRIPE',
});
assert(checkout.json.data?.order?.orderNumber, 'order creation');
assert(checkout.json.data?.payment?.paymentId, 'payment initiation');
const orderId = checkout.json.data.order.id;
const paymentId = checkout.json.data.payment.paymentId;
const confirmed = await call('POST', '/payments/dev/confirm', { paymentId });
assert(confirmed.json.data?.status === 'PAID', 'development payment confirmation');
const order = await call('GET', `/orders/${orderId}`);
assert(order.json.data?.paymentStatus === 'PAID', 'order marked paid only after verification');
const tracking = await call('GET', `/orders/${orderId}/tracking`);
assert(tracking.json.data?.steps?.length === 4, 'order tracking timeline');
const emptyCart = await call('GET', '/cart');
assert(emptyCart.json.data?.itemCount === 0, 'cart cleared after checkout');

const wishlist = await call('POST', '/user/wishlist/prod-3');
assert(typeof wishlist.json.data?.added === 'boolean', 'wishlist toggle');
const review = await call('POST', `/catalog/products/prod-${1 + (Date.now() % 16)}/reviews`, { rating: 5, body: 'A genuinely lovely product, highly recommended.' }, token, true);
const duplicateReview = String(review.json.error?.message).includes('already reviewed');
if (duplicateReview) results[results.length - 1].ok = true;
assert(review.json.data?.id || duplicateReview, 'review creation');

const sellerLogin = await call('POST', '/auth/login', { email: 'seller@monkeymarket.test', password: 'Passw0rd!' }, '');
token = sellerLogin.json.data.accessToken;
const sellerDashboard = await call('GET', '/seller/dashboard');
assert(sellerDashboard.json.data?.stats?.revenue >= 0, 'seller dashboard metrics');
const sellerReply = await call('POST', '/user/chat/u-customer', { body: `Smoke reply ${Date.now()}: yes, available.`, productId: 'prod-7' });
assert(sellerReply.json.data?.id && sellerReply.json.data?.toId === 'u-customer', 'seller replies in existing customer thread');
const newProduct = await call('POST', '/seller/products', {
  name: 'Smoke Test Backpack', description: 'A durable backpack created by the automated smoke test routine.',
  categoryId: 'cat-fashion', price: 49.99, stock: 10, status: 'ACTIVE',
  images: [{ url: 'https://picsum.photos/seed/smoke/800/800' }],
});
assert(newProduct.json.data?.id && /^[A-Z0-9]+-[A-Z0-9]+$/.test(newProduct.json.data?.sku ?? ''), 'seller product creation with generated SKU');
await call('PATCH', `/seller/products/${newProduct.json.data.id}`, { stock: 15 });
await call('DELETE', `/seller/products/${newProduct.json.data.id}`);

const adminLogin = await call('POST', '/auth/login', { email: 'admin@monkeymarket.test', password: 'Passw0rd!' }, '');
token = adminLogin.json.data.accessToken;
const adminDashboard = await call('GET', '/admin/dashboard');
assert(adminDashboard.json.data?.stats?.revenue >= 0, 'admin dashboard metrics');
const adminUsers = await call('GET', '/admin/users');
assert(adminUsers.json.data?.length > 0, 'admin user management');
const reports = await call('GET', '/admin/reports');
assert(reports.json.data?.summary, 'admin reports');
const categories = await call('GET', '/admin/categories');
assert(categories.json.data?.length > 0, 'admin categories');

console.log(`\n${results.length} requests, ${results.filter((r) => !r.ok).length} failures`);
if (results.some((r) => !r.ok)) process.exit(1);
