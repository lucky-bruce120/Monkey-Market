import type { NextFunction, Request, Response } from 'express';
import { forbidden, unauthorized } from '../errors.js';
import type { AccessPayload, Role } from '../utils/security.js';
import { verifyAccess } from '../utils/security.js';
import { db } from '../db/store.js';

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.get('authorization');
  const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
  if (!token) return next(unauthorized('Please sign in to continue.'));
  try {
    const payload = verifyAccess(token);
    // Read the current role/status from storage so admin role changes take
    // effect immediately instead of waiting for the access token to expire.
    const user = await db.findFirst('User', { where: { id: payload.sub } });
    if (!user) return next(unauthorized('Account not found.'));
    if (user.status === 'SUSPENDED') return next(forbidden('This account has been suspended. Contact support.'));
    req.user = { ...payload, email: user.email, role: user.role };
    req.rawToken = token;
    next();
  } catch (error) {
    next(error);
  }
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.get('authorization');
  if (header?.startsWith('Bearer ')) {
    try {
      req.user = verifyAccess(header.slice(7));
    } catch {
      // An expired optional token is treated as a guest request.
    }
  }
  next();
}

export function requireRoles(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(unauthorized());
    if (!roles.includes(req.user.role)) return next(forbidden('This action requires a different account type.'));
    next();
  };
}

/** Super administrators may act on behalf of any account. */
export function isPrivileged(user: AccessPayload | undefined) {
  return user?.role === 'SUPER_ADMIN';
}

export async function mustOwnOrPrivileged(req: Request, userId: string) {
  if (!req.user) throw unauthorized();
  if (req.user.sub !== userId && !isPrivileged(req.user)) throw forbidden();
  const target = await db.findFirst('User', { where: { id: userId } });
  if (!target) throw new Error('User not found');
  return target;
}
