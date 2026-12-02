import crypto from 'node:crypto';
import Stripe from 'stripe';
import { env, isProduction } from '../config/env.js';
import { db } from '../db/store.js';
import { AppError, badRequest, notFound } from '../errors.js';
import { sendEmail } from './email.js';

const stripe = env.stripeSecretKey ? new Stripe(env.stripeSecretKey) : null;

function assertConfigured(condition: boolean, vars: string) {
  if (!condition) throw new AppError(503, `This payment provider is not configured. Set ${vars}.`, 'PAYMENT_NOT_CONFIGURED');
}

export function availablePaymentMethods() {
  return [
    { id: 'STRIPE', label: 'Card (Stripe)', configured: Boolean(env.stripeSecretKey), sandbox: !env.stripeSecretKey?.startsWith('sk_live_') },
    { id: 'PAYPAL', label: 'PayPal', configured: Boolean(env.paypalClientId && env.paypalClientSecret), sandbox: env.paypalMode === 'sandbox' },
    { id: 'MTN_MOMO', label: 'MTN Mobile Money', configured: Boolean(env.momoApiKey && env.momoSubscriptionKey), sandbox: env.momoBaseUrl.includes('sandbox') },
    { id: 'AIRTEL_MONEY', label: 'Airtel Money', configured: Boolean(env.airtelClientId && env.airtelClientSecret), sandbox: env.airtelBaseUrl.includes('sandbox') },
  ];
}

async function paypalToken() {
  assertConfigured(Boolean(env.paypalClientId && env.paypalClientSecret), 'PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET');
  const base = env.paypalMode === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
  const response = await fetch(`${base}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${env.paypalClientId}:${env.paypalClientSecret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  if (!response.ok) throw new AppError(502, 'PayPal authentication failed.', 'PAYPAY_AUTH');
  const payload = (await response.json()) as { access_token: string };
  return { base, token: payload.access_token };
}

export async function initiatePayment(orderId: string, method: string) {
  const order = await db.findFirst('Order', { where: { id: orderId } });
  if (!order) throw notFound('Order not found.');
  const amount = Number(order.total);
  const currency = order.currency ?? 'USD';
  const provider = String(method) as 'STRIPE' | 'PAYPAL' | 'MTN_MOMO' | 'AIRTEL_MONEY';
  const payment = await db.create('Payment', { orderId, provider, status: 'PENDING', amount, currency, providerPaymentId: null, checkoutUrl: null, metadata: {} });

  if (provider === 'STRIPE') {
    if (isProduction) assertConfigured(Boolean(stripe && env.stripeWebhookSecret), 'STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET');
    let clientSecret: string | null = null;
    let providerId: string | null = null;
    if (stripe) {
      const intent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100),
        currency: currency.toLowerCase(),
        metadata: { orderId, paymentId: payment.id },
        automatic_payment_methods: { enabled: true },
      });
      clientSecret = intent.client_secret;
      providerId = intent.id;
    }
    await db.update('Payment', { id: payment.id }, { providerPaymentId: providerId, checkoutUrl: clientSecret, metadata: { mode: stripe ? 'live-integration' : 'development', clientSecret } });
    return { paymentId: payment.id, provider, clientSecret, mode: stripe ? 'provider' : 'development' };
  }

  if (provider === 'PAYPAL') {
    if (isProduction) assertConfigured(Boolean(env.paypalClientId && env.paypalClientSecret), 'PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET');
    let checkoutUrl: string | null = null;
    let providerId: string | null = null;
    if (env.paypalClientId && env.paypalClientSecret) {
      const { base, token } = await paypalToken();
      const response = await fetch(`${base}/v1/checkout/orders`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          intent: 'CAPTURE',
          purchase_units: [{ amount: { currency_code: currency, value: amount.toFixed(2) }, custom_id: order.id }],
          application_context: { return_url: `${env.webUrl}/checkout/success?order=${order.id}`, cancel_url: `${env.webUrl}/checkout?canceled=1` },
        }),
      });
      if (!response.ok) throw new AppError(502, 'PayPal could not create the payment.', 'PAYPAL_CREATE_FAILED');
      const payload = (await response.json()) as { id: string; links: { rel: string; href: string }[] };
      providerId = payload.id;
      checkoutUrl = payload.links.find((l) => l.rel === 'approve')?.href ?? null;
    }
    await db.update('Payment', { id: payment.id }, { providerPaymentId: providerId, checkoutUrl, metadata: { mode: providerId ? 'provider' : 'development' } });
    return { paymentId: payment.id, provider, checkoutUrl, mode: providerId ? 'provider' : 'development' };
  }

  if (provider === 'MTN_MOMO') {
    assertConfigured(Boolean(env.momoApiUser && env.momoApiKey && env.momoSubscriptionKey), 'MTN_MOMO_API_USER, MTN_MOMO_API_KEY and MTN_MOMO_SUBSCRIPTION_KEY');
    const reference = `MM-${order.id.slice(-8)}-${Date.now().toString(36)}`;
    const apiKey = Buffer.from(`${env.momoApiUser}:${env.momoApiKey}`).toString('base64');
    const response = await fetch(`${env.momoBaseUrl}/v1/paymentrequest`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${apiKey}`,
        'X-Reference-Id': env.momoApiUser,
        'X-Target-Environment': isProduction ? 'mtnghana' : 'sandbox',
        'Ocp-Apim-Subscription-Key': env.momoSubscriptionKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ amount: amount.toFixed(2), currency, externalId: order.id, payer: { partyIdType: 'MSISDN', partyIdentifier: order.shippingAddress?.phone }, payerMessage: 'Monkey Market order', payeeNote: order.orderNumber }),
    });
    if (!response.ok && response.status !== 202 && response.status !== 201) throw new AppError(502, 'MTN MoMo could not start the payment.', 'MOMO_CREATE_FAILED');
    await db.update('Payment', { id: payment.id }, { providerPaymentId: reference, metadata: { mode: 'provider', reference } });
    return { paymentId: payment.id, provider, reference, mode: 'provider' };
  }

  if (provider === 'AIRTEL_MONEY') {
    assertConfigured(Boolean(env.airtelClientId && env.airtelClientSecret), 'AIRTEL_MONEY_CLIENT_ID and AIRTEL_MONEY_CLIENT_SECRET');
    const tokenResponse = await fetch(`${env.airtelBaseUrl}/auth/oauth2/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ client_id: env.airtelClientId, client_secret: env.airtelClientSecret, grant_type: 'client_credentials' }),
    });
    if (!tokenResponse.ok) throw new AppError(502, 'Airtel Money authentication failed.', 'AIRTEL_AUTH_FAILED');
    const { access_token } = (await tokenResponse.json()) as { access_token: string };
    const reference = `AM-${order.id.slice(-8)}-${Date.now().toString(36)}`;
    const response = await fetch(`${env.airtelBaseUrl}/merchant/v1/payments/`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${access_token}`, 'X-Country': String(order.shippingAddress?.country ?? 'UG'), 'X-Currency': currency, 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference, subscriber: String(order.shippingAddress?.phone).replace(/\s/g, ''), amount: amount.toFixed(2), country: order.shippingAddress?.country, currency, transaction: { id: reference, amount: amount.toFixed(2), currency, type: 'Pay' } }),
    });
    if (!response.ok) throw new AppError(502, 'Airtel Money could not start the payment.', 'AIRTEL_CREATE_FAILED');
    await db.update('Payment', { id: payment.id }, { providerPaymentId: reference, metadata: { mode: 'provider', reference } });
    return { paymentId: payment.id, provider, reference, mode: 'provider' };
  }
  throw badRequest('Unsupported payment method.');
}

/** Development-only confirmation. Never marks an order paid in production. */
export async function confirmDevelopmentPayment(paymentId: string) {
  if (isProduction) throw new AppError(403, 'Development payment confirmation is disabled in production.', 'DEV_PAYMENT_DISABLED');
  const payment = await db.findFirst('Payment', { where: { id: paymentId } });
  if (!payment) throw notFound('Payment not found.');
  if (payment.status === 'PAID') return { status: 'PAID' };
  await db.update('Payment', { id: paymentId }, { status: 'PAID', providerPaymentId: payment.providerPaymentId ?? `dev_${crypto.randomUUID()}` });
  await markOrderPaid(payment);
  return { status: 'PAID', mode: 'development' };
}

export async function markOrderPaid(payment: any, providerRef?: string) {
  await db.update('Payment', { id: payment.id }, { status: 'PAID', providerPaymentId: providerRef ?? payment.providerPaymentId });
  const order = await db.findFirst('Order', { where: { id: payment.orderId } });
  if (!order) return null;
  const updated = await db.update('Order', { id: order.id }, { paymentStatus: 'PAID', status: order.status === 'PENDING' ? 'PROCESSING' : order.status });
  await db.create('Transaction', { paymentId: payment.id, orderId: order.id, type: 'PAYMENT', amount: payment.amount, currency: payment.currency, status: 'COMPLETED', reference: providerRef ?? payment.providerPaymentId, metadata: { verified: true } });
  await db.create('Notification', {
    userId: order.userId,
    type: 'PAYMENT',
    title: 'Payment confirmed',
    body: `We received payment for order ${order.orderNumber}.`,
    data: { orderId: order.id },
    isRead: false,
  });
  const user = await db.findFirst('User', { where: { id: order.userId } });
  if (user) await sendEmail(user.email, `Payment confirmed for ${order.orderNumber}`, `<p>Your payment of ${Number(payment.amount).toFixed(2)} ${payment.currency} was verified.</p>`).catch(() => undefined);
  return updated;
}

export async function handleStripeWebhook(rawBody: Buffer, signature: string | undefined) {
  if (!env.stripeWebhookSecret) {
    if (isProduction) throw new AppError(503, 'Stripe webhook secret is not configured.', 'WEBHOOK_NOT_CONFIGURED');
    if (signature !== 'dev-webhook') throw new AppError(400, 'Invalid development webhook signature.', 'WEBHOOK_SIGNATURE');
  }
  let event: Stripe.Event;
  if (env.stripeWebhookSecret && stripe) {
    event = stripe.webhooks.constructEvent(rawBody, signature ?? '', env.stripeWebhookSecret);
  } else {
    event = JSON.parse(rawBody.toString('utf8')) as Stripe.Event;
  }
  if (event.type === 'payment_intent.succeeded' || event.type === 'payment_intent.payment_failed') {
    const intent = event.data.object as Stripe.PaymentIntent;
    const payment = await db.findFirst('Payment', { where: { providerPaymentId: intent.id } });
    if (!payment) return { received: true, matched: false };
    if (event.type === 'payment_intent.succeeded') await markOrderPaid(payment, intent.id);
    else {
      await db.update('Payment', { id: payment.id }, { status: 'FAILED' });
      await db.update('Order', { id: payment.orderId }, { paymentStatus: 'FAILED' });
    }
  }
  return { received: true, matched: true };
}

export async function handlePaypalWebhook(payload: any, headers: Record<string, string | undefined>) {
  if (isProduction) {
    assertConfigured(Boolean(env.paypalClientId && env.paypalClientSecret), 'PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET');
    // Verify webhook signature with PayPal before trusting any event.
    const { base, token } = await paypalToken();
    const verification = await fetch(`${base}/v1/notifications/verify-webhook-signature`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        auth_algo: headers['paypal-auth-algo'],
        cert_url: headers['paypal-cert-url'],
        transmission_id: headers['paypal-transmission-id'],
        transmission_sig: headers['paypal-transmission-sig'],
        transmission_time: headers['paypal-transmission-time'],
        webhook_id: process.env.PAYPAL_WEBHOOK_ID,
        webhook_event: payload,
      }),
    });
    const result = (await verification.json()) as { verification_status: string };
    if (result.verification_status !== 'SUCCESS') throw new AppError(400, 'PayPal webhook verification failed.', 'WEBHOOK_SIGNATURE');
  } else if (headers['x-dev-webhook'] !== 'dev-webhook') {
    throw new AppError(400, 'Invalid development webhook signature.', 'WEBHOOK_SIGNATURE');
  }
  if (payload.event_type === 'PAYMENT.CAPTURE.COMPLETED') {
    const orderId = payload.resource?.custom_id ?? payload.resource?.supplementary_data?.related_ids?.order_id;
    const order = orderId ? await db.findFirst('Order', { where: { id: orderId } }) : null;
    const payment = order ? await db.findFirst('Payment', { where: { orderId: order.id, provider: 'PAYPAL' }, orderBy: { createdAt: 'desc' } }) : null;
    if (payment) await markOrderPaid(payment, payload.resource?.id);
  }
  return { received: true };
}

export async function handleMobileMoneyWebhook(provider: 'MTN_MOMO' | 'AIRTEL_MONEY', payload: any, headers: Record<string, string | undefined>) {
  if (isProduction) {
    const expected = provider === 'MTN_MOMO' ? env.momoApiKey : env.airtelClientSecret;
    if (!expected || headers['x-webhook-secret'] !== expected) throw new AppError(400, 'Invalid webhook signature.', 'WEBHOOK_SIGNATURE');
  } else if (headers['x-dev-webhook'] !== 'dev-webhook') {
    throw new AppError(400, 'Invalid development webhook signature.', 'WEBHOOK_SIGNATURE');
  }
  const status = String(payload.status ?? payload.transaction?.status ?? '').toUpperCase();
  const reference = payload.reference ?? payload.externalId ?? payload.transaction?.id;
  const payment = reference ? await db.findFirst('Payment', { where: { providerPaymentId: String(reference), provider } }) : null;
  if (!payment) return { received: true, matched: false };
  if (['SUCCESSFUL', 'SUCCESS', 'COMPLETED', 'PAID'].includes(status)) await markOrderPaid(payment, String(reference));
  else if (['FAILED', 'REJECTED', 'CANCELLED'].includes(status)) {
    await db.update('Payment', { id: payment.id }, { status: 'FAILED' });
    await db.update('Order', { id: payment.orderId }, { paymentStatus: 'FAILED' });
  }
  return { received: true, matched: true };
}

export async function refundPayment(payment: any, amount: number, reason: string) {
  let providerRef: string | null = null;
  if (payment.provider === 'STRIPE' && stripe && payment.providerPaymentId) {
    const refund = await stripe.refunds.create({ payment_intent: payment.providerPaymentId, amount: Math.round(amount * 100), reason: 'requested_by_customer' });
    providerRef = refund.id;
  } else if (payment.provider === 'PAYPAL' && payment.providerPaymentId && env.paypalClientId) {
    const { base, token } = await paypalToken();
    const response = await fetch(`${base}/v1/payments/captures/${payment.providerPaymentId}/refund`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: { value: amount.toFixed(2), currency_code: payment.currency }, note_to_payer: reason }),
    });
    if (!response.ok) throw new AppError(502, 'PayPal refund failed.', 'REFUND_FAILED');
    providerRef = ((await response.json()) as { id: string }).id;
  } else if (isProduction) {
    throw new AppError(503, 'Refunds for this provider require manual settlement through its dashboard.', 'REFUND_MANUAL');
  }
  await db.create('Transaction', { paymentId: payment.id, orderId: payment.orderId, type: 'REFUND', amount, currency: payment.currency, status: 'COMPLETED', reference: providerRef, metadata: { reason, mode: providerRef ? 'provider' : 'development' } });
  return providerRef;
}

export async function paymentForOrder(orderId: string, userId?: string) {
  const order = await db.findFirst('Order', { where: { id: orderId } });
  if (!order || (userId && order.userId !== userId)) throw notFound('Order not found.');
  const payments = await db.findMany('Payment', { where: { orderId }, orderBy: { createdAt: 'desc' } });
  return payments;
}

export async function listTransactions(query: any = {}) {
  const where: any = {};
  if (query.orderId) where.orderId = query.orderId;
  if (query.type) where.type = query.type;
  if (query.userId) {
    const orders = await db.findMany('Order', { where: { userId: query.userId } });
    where.orderId = { in: orders.map((o) => o.id) };
  }
  return db.findMany('Transaction', { where, orderBy: { createdAt: 'desc' }, take: Number(query.limit) || 50 });
}
