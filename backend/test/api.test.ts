import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { ensureSeeded, resetForTests } from '../src/db/init';

const app = createApp();
const password = 'Passw0rd!';

async function login(email: string) {
  const response = await request(app).post('/api/auth/login').set('x-guest-id', `test-guest-${Date.now()}`).send({ email, password });
  expect(response.status).toBe(200);
  return response.body.data.accessToken as string;
}

beforeEach(async () => {
  await ensureSeeded();
  await resetForTests();
});

describe('catalog and public endpoints', () => {
  it('reports a healthy service', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('ok');
  });

  it('lists, filters, searches and paginates products', async () => {
    const all = await request(app).get('/api/catalog/products?limit=5&page=1');
    expect(all.status).toBe(200);
    expect(all.body.data.length).toBeLessThanOrEqual(5);
    expect(all.body.meta.total).toBeGreaterThan(5);

    const filtered = await request(app).get('/api/catalog/products?minPrice=10&maxPrice=100&sort=price-asc');
    expect(filtered.status).toBe(200);
    const prices = filtered.body.data.map((p: any) => Number(p.price));
    expect(prices).toEqual([...prices].sort((a, b) => a - b));

    const search = await request(app).get('/api/catalog/products?q=head');
    expect(search.status).toBe(200);
    expect(search.body.data.length).toBeGreaterThan(0);

    const suggestions = await request(app).get('/api/catalog/search/suggestions?q=head');
    expect(suggestions.body.data.products.length).toBeGreaterThan(0);
  });

  it('validates query inputs', async () => {
    const response = await request(app).get('/api/catalog/products?sort=not-a-sort');
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('BAD_REQUEST');
  });
});

describe('authentication and RBAC', () => {
  it('rejects bad credentials and weak registration data', async () => {
    const badLogin = await request(app).post('/api/auth/login').send({ email: 'customer@monkeymarket.test', password: 'wrong' });
    expect(badLogin.status).toBe(401);

    const weak = await request(app).post('/api/auth/register').send({ email: 'not-an-email', password: '123', firstName: '', lastName: '' });
    expect(weak.status).toBe(400);
    expect(weak.body.error.details.length).toBeGreaterThan(0);
  });

  it('issues a session and returns the current user', async () => {
    const customer = await login('customer@monkeymarket.test');
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${customer}`);
    expect(me.body.data.role).toBe('CUSTOMER');
    expect(me.body.data.emailVerified).toBe(true);
    expect(JSON.stringify(me.body)).not.toContain('passwordHash');
  });

  it('blocks customers from seller and admin routes', async () => {
    const customer = await login('customer@monkeymarket.test');
    const seller = await request(app).get('/api/seller/dashboard').set('Authorization', `Bearer ${customer}`);
    const admin = await request(app).get('/api/admin/dashboard').set('Authorization', `Bearer ${customer}`);
    expect(seller.status).toBe(403);
    expect(admin.status).toBe(403);
  });

  it('grants seller and admin dashboards to their roles', async () => {
    const sellerToken = await login('seller@monkeymarket.test');
    const adminToken = await login('admin@monkeymarket.test');
    const seller = await request(app).get('/api/seller/dashboard').set('Authorization', `Bearer ${sellerToken}`);
    const admin = await request(app).get('/api/admin/dashboard').set('Authorization', `Bearer ${adminToken}`);
    expect(seller.status).toBe(200);
    expect(seller.body.data.stats.products).toBeGreaterThan(0);
    expect(admin.status).toBe(200);
    expect(admin.body.data.stats.orders).toBeGreaterThan(0);
  });
});

describe('cart and checkout', () => {
  it('adds items, applies a coupon and validates stock', async () => {
    const token = await login('customer@monkeymarket.test');
    const guest = 'cart-test-guest-1234';
    await request(app).delete('/api/cart').set('Authorization', `Bearer ${token}`).set('x-guest-id', guest);

    const added = await request(app).post('/api/cart/items').set('Authorization', `Bearer ${token}`).set('x-guest-id', guest).send({ productId: 'prod-7', quantity: 2 });
    expect(added.status).toBe(201);
    const cart = await request(app).get('/api/cart').set('Authorization', `Bearer ${token}`).set('x-guest-id', guest);
    expect(cart.body.data.itemCount).toBe(2);
    expect(cart.body.data.subtotal).toBeGreaterThan(0);

    const coupon = await request(app).post('/api/cart/coupon').set('Authorization', `Bearer ${token}`).set('x-guest-id', guest).send({ code: 'WELCOME10' });
    expect(coupon.status).toBe(200);
    expect(coupon.body.data.discount).toBeGreaterThan(0);

    const tooMany = await request(app).post('/api/cart/items').set('Authorization', `Bearer ${token}`).set('x-guest-id', guest).send({ productId: 'prod-7', quantity: 999 });
    expect(tooMany.status).toBe(400);
  });

  it('creates an order only after a verified payment and clears the cart', async () => {
    const token = await login('customer@monkeymarket.test');
    const guest = 'checkout-test-guest-1234';
    await request(app).delete('/api/cart').set('Authorization', `Bearer ${token}`).set('x-guest-id', guest);
    await request(app).post('/api/cart/items').set('Authorization', `Bearer ${token}`).set('x-guest-id', guest).send({ productId: 'prod-3', quantity: 1 });

    const checkout = await request(app).post('/api/orders/checkout').set('Authorization', `Bearer ${token}`).set('x-guest-id', guest).send({
      shippingAddress: { fullName: 'Test Buyer', phone: '+12025550100', line1: '1 Market Street', city: 'New York', state: 'NY', postalCode: '10001', country: 'US' },
      sameAsShipping: true,
      deliveryMethod: 'STANDARD',
      paymentMethod: 'STRIPE',
    });
    expect(checkout.status).toBe(201);
    const { order, payment } = checkout.body.data;
    expect(order.paymentStatus).toBe('PENDING');
    expect(payment.paymentId).toBeTruthy();

    const beforeConfirm = await request(app).get(`/api/orders/${order.id}`).set('Authorization', `Bearer ${token}`);
    expect(beforeConfirm.body.data.paymentStatus).toBe('PENDING');

    const confirmed = await request(app).post('/api/payments/dev/confirm').set('Authorization', `Bearer ${token}`).send({ paymentId: payment.paymentId });
    expect(confirmed.status).toBe(200);
    const afterConfirm = await request(app).get(`/api/orders/${order.id}`).set('Authorization', `Bearer ${token}`);
    expect(afterConfirm.body.data.paymentStatus).toBe('PAID');

    const emptyCart = await request(app).get('/api/cart').set('Authorization', `Bearer ${token}`).set('x-guest-id', guest);
    expect(emptyCart.body.data.itemCount).toBe(0);
  });

  it('rejects another customer’s order and accepts admin access', async () => {
    const customer = await login('customer@monkeymarket.test');
    const guest = 'ownership-test-guest-1234';
    await request(app).delete('/api/cart').set('Authorization', `Bearer ${customer}`).set('x-guest-id', guest);
    await request(app).post('/api/cart/items').set('Authorization', `Bearer ${customer}`).set('x-guest-id', guest).send({ productId: 'prod-8', quantity: 1 });
    const checkout = await request(app).post('/api/orders/checkout').set('Authorization', `Bearer ${customer}`).set('x-guest-id', guest).send({
      shippingAddress: { fullName: 'Test Buyer', phone: '+12025550100', line1: '1 Market Street', city: 'New York', state: 'NY', postalCode: '10001', country: 'US' },
      sameAsShipping: true, deliveryMethod: 'STANDARD', paymentMethod: 'PAYPAL',
    });
    const orderId = checkout.body.data.order.id;
    const other = await request(app).post('/api/auth/register').send({
      email: `other-${Date.now()}@example.com`, password: 'Passw0rd!long', firstName: 'Other', lastName: 'Buyer', country: 'US', currency: 'USD', locale: 'en', timezone: 'UTC',
    });
    const denied = await request(app).get(`/api/orders/${orderId}`).set('Authorization', `Bearer ${other.body.data.accessToken}`);
    expect(denied.status).toBe(403);

    const admin = await login('admin@monkeymarket.test');
    const allowed = await request(app).get(`/api/orders/${orderId}`).set('Authorization', `Bearer ${admin}`);
    expect(allowed.status).toBe(200);
  });
});

describe('seller and admin actions', () => {
  it('creates, updates and deletes a seller product', async () => {
    const token = await login('seller@monkeymarket.test');
    const created = await request(app).post('/api/seller/products').set('Authorization', `Bearer ${token}`).send({
      name: 'Test Product', description: 'A product created by the automated test suite for validation.',
      categoryId: 'cat-fashion', price: 39.99, stock: 5, images: [{ url: 'https://picsum.photos/seed/test/800/800' }],
    });
    expect(created.status).toBe(201);
    expect(created.body.data.sku).toBeTruthy();
    const id = created.body.data.id;

    const updated = await request(app).patch(`/api/seller/products/${id}`).set('Authorization', `Bearer ${token}`).send({ stock: 12 });
    expect(updated.body.data.stock).toBe(12);
    const deleted = await request(app).delete(`/api/seller/products/${id}`).set('Authorization', `Bearer ${token}`);
    expect(deleted.status).toBe(200);
    const missing = await request(app).get(`/api/catalog/products/${id}`);
    expect(missing.status).toBe(404);
  });

  it('accepts a locally uploaded image path for a new product', async () => {
    const token = await login('seller@monkeymarket.test');
    const created = await request(app).post('/api/seller/products').set('Authorization', `Bearer ${token}`).send({
      name: 'Local Upload Product', description: 'A product using the same-origin upload path returned by the upload endpoint.',
      categoryId: 'cat-fashion', price: 12.5, stock: 3, images: [{ url: '/uploads/local-upload-product.png' }],
    });
    expect(created.status).toBe(201);
    expect(created.body.data.sku).toMatch(/^LOCAL-UP-[A-Z0-9]+$/);
    const detail = await request(app).get(`/api/catalog/products/${created.body.data.id}`);
    expect(detail.body.data.product.images[0].url).toBe('/uploads/local-upload-product.png');
    await request(app).delete(`/api/seller/products/${created.body.data.id}`).set('Authorization', `Bearer ${token}`);
  });

  it('prevents a seller from editing another seller’s product', async () => {
    const token = await login('seller@monkeymarket.test');
    const foreign = await request(app).patch('/api/seller/products/prod-16').set('Authorization', `Bearer ${token}`).send({ price: 1 });
    expect(foreign.status).toBe(403);
  });

  it('lets an admin manage categories and moderate products', async () => {
    const token = await login('admin@monkeymarket.test');
    const category = await request(app).post('/api/admin/categories').set('Authorization', `Bearer ${token}`).send({ name: 'Test Category', slug: `test-category-${Date.now()}` });
    expect(category.status).toBe(201);
    const moderated = await request(app).patch('/api/admin/products/prod-1/status').set('Authorization', `Bearer ${token}`).send({ status: 'INACTIVE' });
    expect(moderated.body.data.status).toBe('INACTIVE');
  });
});

describe('webhook verification', () => {
  it('rejects unsigned development webhooks', async () => {
    const stripe = await request(app).post('/api/webhooks/stripe').set('content-type', 'application/json').send({ type: 'ping' });
    const paypal = await request(app).post('/api/webhooks/paypal').send({ event_type: 'ping' });
    const momo = await request(app).post('/api/webhooks/momo').send({ status: 'SUCCESSFUL' });
    expect(stripe.status).toBe(400);
    expect(paypal.status).toBe(400);
    expect(momo.status).toBe(400);
  });

  it('accepts development webhooks with the sandbox signature', async () => {
    const paypal = await request(app).post('/api/webhooks/paypal').set('x-dev-webhook', 'dev-webhook').send({ event_type: 'PING' });
    expect(paypal.status).toBe(200);
    expect(paypal.body.data.received).toBe(true);
    const stripe = await request(app).post('/api/webhooks/stripe').set('stripe-signature', 'dev-webhook').send({ type: 'ping', data: { object: {} } });
    expect(stripe.status).toBe(200);
    expect(stripe.body.data.received).toBe(true);
  });
});

describe('translations', () => {
  it('offers only English, French and Kinyarwanda and falls back safely', async () => {
    const french = await request(app).get('/api/i18n/fr');
    expect(french.status).toBe(200);
    expect(french.body.data.locale).toBe('fr');
    expect(french.body.data.languages.map((language: any) => language.code)).toEqual(['en', 'fr', 'rw']);
    expect(french.body.data.strings.cart).toBe('Panier');

    const kinyarwanda = await request(app).get('/api/i18n/rw');
    expect(kinyarwanda.body.data.locale).toBe('rw');
    expect(kinyarwanda.body.data.strings.cart).toBe('Ikarita');

    const unknown = await request(app).get('/api/i18n/es');
    expect(unknown.body.data.locale).toBe('en');
    expect(unknown.body.data.strings.shop).toBe('Shop');
  });
});

describe('customer seller chat', () => {
  it('keeps product browsing public but gates chat behind authentication', async () => {
    const list = await request(app).get('/api/catalog/products');
    expect(list.status).toBe(200);
    const detail = await request(app).get('/api/catalog/products/prod-1');
    expect(detail.status).toBe(200);

    const threads = await request(app).get('/api/user/chat/threads');
    expect(threads.status).toBe(401);
    const send = await request(app).post('/api/user/chat/u-seller1').send({ productId: 'prod-1', body: 'Guest message attempt' });
    expect(send.status).toBe(401);
  });

  it('links messages to a product and lets the seller reply', async () => {
    const customer = await login('customer@monkeymarket.test');
    const seller = await login('seller@monkeymarket.test');

    const sent = await request(app)
      .post('/api/user/chat/u-seller1')
      .set('Authorization', `Bearer ${customer}`)
      .send({ productId: 'prod-1', body: 'Hi, is this still available?' });
    expect(sent.status).toBe(201);
    expect(sent.body.data.productId).toBe('prod-1');
    expect(sent.body.data.sellerId).toBe('seller-1');

    const wrongSeller = await request(app)
      .post('/api/user/chat/u-seller2')
      .set('Authorization', `Bearer ${customer}`)
      .send({ productId: 'prod-1', body: 'Wrong seller test message' });
    expect(wrongSeller.status).toBe(400);

    const sellerThread = await request(app)
      .get('/api/user/chat/u-customer?productId=prod-1')
      .set('Authorization', `Bearer ${seller}`);
    expect(sellerThread.status).toBe(200);
    expect(sellerThread.body.data.messages).toHaveLength(1);
    expect(sellerThread.body.data.messages[0].fromMe).toBe(false);

    const reply = await request(app)
      .post('/api/user/chat/u-customer')
      .set('Authorization', `Bearer ${seller}`)
      .send({ productId: 'prod-1', body: 'Yes, it is available.' });
    expect(reply.status).toBe(201);

    const customerThreads = await request(app)
      .get('/api/user/chat/threads')
      .set('Authorization', `Bearer ${customer}`);
    expect(customerThreads.status).toBe(200);
    const thread = customerThreads.body.data.find((item: any) => item.product?.id === 'prod-1');
    expect(thread).toBeTruthy();
    expect(thread.otherUserId).toBe('u-seller1');
    expect(thread.lastMessage).toContain('available');
    expect(thread.lastFromMe).toBe(false);
  });
});
