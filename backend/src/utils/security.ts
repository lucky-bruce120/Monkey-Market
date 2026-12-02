import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createHash, randomUUID } from 'node:crypto';
import { env } from '../config/env.js';
import { unauthorized } from '../errors.js';

export type Role = 'CUSTOMER' | 'SELLER' | 'ADMIN' | 'SUPER_ADMIN';
export type AccessPayload = { sub: string; email: string; role: Role; name?: string };

export const hashPassword = (password: string) => bcrypt.hash(password, 12);
export const comparePassword = (password: string, hash: string) => bcrypt.compare(password, hash);
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export function signAccess(payload: AccessPayload) {
  return jwt.sign(payload, env.jwtAccessSecret, { expiresIn: env.accessTtl as jwt.SignOptions['expiresIn'], issuer: 'monkey-market' });
}
export function signRefresh(userId: string) {
  return jwt.sign({ sub: userId, jti: randomUUID(), type: 'refresh' }, env.jwtRefreshSecret, {
    expiresIn: `${env.refreshTtlDays}d` as jwt.SignOptions['expiresIn'],
    issuer: 'monkey-market',
  });
}
export function verifyAccess(token: string): AccessPayload {
  try {
    return jwt.verify(token, env.jwtAccessSecret, { issuer: 'monkey-market' }) as AccessPayload;
  } catch {
    throw unauthorized('Your session has expired. Please sign in again.');
  }
}
export function verifyRefresh(token: string): { sub: string; jti: string } {
  try {
    return jwt.verify(token, env.jwtRefreshSecret, { issuer: 'monkey-market' }) as { sub: string; jti: string };
  } catch {
    throw unauthorized('Your refresh token is invalid or expired.');
  }
}

export function generateVerificationToken() {
  return randomUUID().replace(/-/g, '') + randomUUID().replace(/-/g, '');
}
