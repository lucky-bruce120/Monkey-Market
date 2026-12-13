import type { Request } from 'express';
import { randomInt } from 'node:crypto';
import { env, isProduction } from '../config/env.js';
import { db } from '../db/store.js';
import { badRequest, conflict, forbidden, notFound, unauthorized } from '../errors.js';
import { comparePassword, generateVerificationToken, hashPassword, hashToken, signAccess, signRefresh, verifyRefresh, type AccessPayload } from '../utils/security.js';
import { sendPasswordReset, sendSellerPending, sendVerification, sendVerificationCode } from './email.js';
import { ensureSellerProfile, uniqueStoreSlug } from './seller.service.js';

const REFRESH_MS = env.refreshTtlDays * 86_400_000;

function publicUser(user: any) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    status: user.status,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
  };
}

async function issueTokens(user: any, req?: Request) {
  const payload: AccessPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    name: user.profile ? `${user.profile.firstName} ${user.profile.lastName}` : undefined,
  };
  const accessToken = signAccess(payload);
  const refreshToken = signRefresh(user.id);
  await db.create('RefreshToken', {
    userId: user.id,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_MS).toISOString(),
    userAgent: req?.get('user-agent') ?? null,
    ip: req?.ip ?? null,
  });
  return { accessToken, refreshToken, expiresIn: env.accessTtl, user: publicUser(user) };
}

async function createBaseUser(input: any, role: 'CUSTOMER' | 'SELLER') {
  const existing = await db.findFirst('User', { where: { email: input.email.toLowerCase() } });
  if (existing) throw conflict('An account with this email already exists.');
  const verificationToken = generateVerificationToken();
  const user = await db.create('User', {
    email: input.email.toLowerCase(),
    passwordHash: await hashPassword(input.password),
    role,
    status: 'ACTIVE',
    emailVerified: false,
    verificationToken,
  });
  await db.create('UserProfile', {
    userId: user.id,
    firstName: input.firstName,
    lastName: input.lastName,
    phone: input.phone ?? null,
    locale: input.locale ?? 'en',
    currency: input.currency ?? 'RWF',
    country: input.country ?? 'RW',
    timezone: input.timezone ?? 'UTC',
    avatarUrl: null,
  });
  const cart = await db.create('Cart', { userId: user.id, guestId: null, currency: input.currency ?? 'USD', couponCode: null });
  await db.create('Wishlist', { userId: user.id });
  return { user, cart, verificationToken };
}

async function mergeGuestCart(guestId: string | undefined, userId: string, userCartId: string) {
  if (!guestId) return;
  const guestCart = await db.findFirst('Cart', { where: { guestId } });
  if (!guestCart) return;
  const guestItems = await db.findMany('CartItem', { where: { cartId: guestCart.id } });
  for (const item of guestItems) {
    const duplicate = await db.findFirst('CartItem', {
      where: { cartId: userCartId, productId: item.productId, variantId: item.variantId ?? null },
    });
    if (duplicate) await db.update('CartItem', { id: duplicate.id }, { quantity: Math.min(99, duplicate.quantity + item.quantity) });
    else await db.create('CartItem', { cartId: userCartId, productId: item.productId, variantId: item.variantId ?? null, quantity: item.quantity });
  }
  await db.deleteMany('CartItem', { cartId: guestCart.id });
  await db.delete('Cart', { id: guestCart.id });
}

export async function registerCustomer(input: any, req?: Request) {
  const { user, verificationToken } = await createBaseUser(input, 'CUSTOMER');
  await sendVerification(user.email, verificationToken);
  await mergeGuestCart(input.guestId, user.id, (await db.findFirst('Cart', { where: { userId: user.id } })).id);
  return { ...(await issueTokens(user, req)), devVerificationToken: isProduction ? undefined : verificationToken };
}

export async function registerSeller(input: any, req?: Request) {
  const slug = await uniqueStoreSlug(input.storeName);
  const { user, verificationToken } = await createBaseUser(input, 'SELLER');
  const seller = await db.create('Seller', {
    userId: user.id,
    businessName: input.businessName,
    taxId: input.taxId ?? null,
    status: 'PENDING',
    commissionRate: 10,
    verifiedAt: null,
  });
  await db.create('Store', {
    sellerId: seller.id,
    name: input.storeName,
    slug,
    description: input.storeDescription ?? '',
    logoUrl: null,
    bannerUrl: null,
    location: input.location ?? null,
    country: input.country ?? 'US',
  });
  await sendVerification(user.email, verificationToken);
  await sendSellerPending(user.email);
  return { ...(await issueTokens(user, req)), devVerificationToken: isProduction ? undefined : verificationToken };
}

export async function login(input: any, req?: Request) {
  const user = await db.findFirst('User', { where: { email: input.email.toLowerCase() }, include: { profile: true } });
  if (!user || !(await comparePassword(input.password, user.passwordHash))) throw unauthorized('Incorrect email or password.');
  if (user.status === 'SUSPENDED') throw forbidden('This account has been suspended. Contact support.');
  if (user.role === 'SELLER') await ensureSellerProfile(user.id);
  const cart = await db.findFirst('Cart', { where: { userId: user.id } });
  await mergeGuestCart(input.guestId, user.id, cart?.id);
  return issueTokens(user, req);
}

export async function refreshSession(token: string, req?: Request) {
  const payload = verifyRefresh(token);
  const hash = hashToken(token);
  const session = await db.findFirst('RefreshToken', { where: { tokenHash: hash } });
  if (!session || session.revokedAt || new Date(session.expiresAt).getTime() < Date.now()) throw unauthorized('Session expired. Please sign in again.');
  await db.update('RefreshToken', { id: session.id }, { revokedAt: new Date().toISOString() });
  const user = await db.findFirst('User', { where: { id: payload.sub }, include: { profile: true } });
  if (!user) throw unauthorized('Account not found.');
  return issueTokens(user, req);
}

export async function logout(token: string) {
  await db.updateMany('RefreshToken', { tokenHash: hashToken(token), revokedAt: null }, { revokedAt: new Date().toISOString() });
}

export async function logoutAll(userId: string) {
  await db.updateMany('RefreshToken', { userId, revokedAt: null }, { revokedAt: new Date().toISOString() });
}

export async function getMe(userId: string) {
  let user = await db.findFirst('User', {
    where: { id: userId },
    include: { profile: true, seller: { include: { store: true } } },
  });
  if (!user) throw notFound('Account not found.');
  if (user.role === 'SELLER' && !user.seller) {
    await ensureSellerProfile(userId);
    user = await db.findFirst('User', {
      where: { id: userId },
      include: { profile: true, seller: { include: { store: true } } },
    });
  }
  return { ...publicUser(user), profile: user.profile ?? null, seller: user.seller ?? null };
}

export async function updateProfile(userId: string, input: any) {
  const profile = await db.findFirst('UserProfile', { where: { userId } });
  if (!profile) throw notFound('Profile not found.');
  const updated = await db.update('UserProfile', { id: profile.id }, { ...input, avatarUrl: input.avatarUrl || null });
  const user = await db.update('User', { id: userId }, {});
  return { profile: updated, user: publicUser(user) };
}

export async function verifyEmail(token: string) {
  const user = await db.findFirst('User', { where: { verificationToken: token } });
  if (!user) throw badRequest('This verification link is invalid or has already been used.');
  await db.update('User', { id: user.id }, { emailVerified: true, status: 'ACTIVE', verificationToken: null });
  return { verified: true };
}

export async function resendVerification(email: string) {
  const user = await db.findFirst('User', { where: { email: email.toLowerCase() } });
  if (!user || user.emailVerified) return { sent: false };
  const token = user.verificationToken ?? generateVerificationToken();
  await db.update('User', { id: user.id }, { verificationToken: token });
  await sendVerification(user.email, token);
  return { sent: true, devVerificationToken: isProduction ? undefined : token };
}

export async function forgotPassword(email: string) {
  const user = await db.findFirst('User', { where: { email: email.toLowerCase() } });
  if (!user) return { sent: false }; // do not disclose account existence
  const token = generateVerificationToken();
  await db.update('User', { id: user.id }, { passwordResetToken: token, passwordResetExpires: new Date(Date.now() + 60 * 60 * 1000).toISOString() });
  await sendPasswordReset(user.email, token);
  return { sent: true, devResetToken: isProduction ? undefined : token };
}

export async function resetPassword(token: string, password: string) {
  const user = await db.findFirst('User', { where: { passwordResetToken: token } });
  if (!user || !user.passwordResetExpires || new Date(user.passwordResetExpires).getTime() < Date.now()) throw badRequest('This reset link has expired.');
  await db.update('User', { id: user.id }, { passwordHash: await hashPassword(password), passwordResetToken: null, passwordResetExpires: null });
  await db.updateMany('RefreshToken', { userId: user.id }, { revokedAt: new Date().toISOString() });
  return { reset: true };
}

export async function changePassword(userId: string, current: string, next: string) {
  const user = await db.findFirst('User', { where: { id: userId } });
  if (!user || !(await comparePassword(current, user.passwordHash))) throw badRequest('Current password is incorrect.');
  await db.update('User', { id: userId }, { passwordHash: await hashPassword(next) });
  await db.updateMany('RefreshToken', { userId }, { revokedAt: new Date().toISOString() });
  return { changed: true };
}

export async function requestVerificationCode(userId: string) {
  const user = await db.findFirst('User', { where: { id: userId } });
  if (!user) throw notFound('Account not found.');
  if (user.emailVerified) return { sent: false };
  const code = String(randomInt(100000, 1000000));
  await db.update('User', { id: user.id }, { verificationToken: code });
  await db.create('Notification', {
    userId: user.id,
    type: 'VERIFICATION',
    title: 'Verification code requested',
    body: `Your verification code is ${code}. Enter it to verify your account.`,
    data: { requestedByUserId: user.id, verificationCode: code, verifyUrl: `/verify-email?token=${encodeURIComponent(code)}` },
    isRead: false,
  });
  await sendVerificationCode(user.email, code);
  return { sent: true, devVerificationCode: isProduction ? undefined : code };
}

export async function generateVerificationCodeForUser(adminId: string, targetUserId: string) {
  const admin = await db.findFirst('User', { where: { id: adminId } });
  if (!admin || admin.role !== 'SUPER_ADMIN') throw forbidden('Only a super administrator can generate verification codes.');
  const user = await db.findFirst('User', { where: { id: targetUserId } });
  if (!user) throw notFound('Account not found.');
  const code = String(randomInt(100000, 1000000));
  await db.update('User', { id: user.id }, { verificationToken: code });
  await sendVerificationCode(user.email, code);
  await db.create('Notification', {
    userId: user.id,
    type: 'VERIFICATION',
    title: 'Verification code sent',
    body: `Your verification code is ${code}. Enter it to verify your account.`,
    data: { sentByAdminId: adminId, verificationCode: code, verifyUrl: `/verify-email?token=${encodeURIComponent(code)}` },
    isRead: false,
  });
  return { sent: true, devVerificationCode: isProduction ? undefined : code };
}
