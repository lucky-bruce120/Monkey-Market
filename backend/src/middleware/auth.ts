import type { NextFunction, Request, Response } from 'express';
import { forbidden, unauthorized } from '../errors.js';
import type { AccessPayload, Role } from '../utils/security.js';
import { verifyAccess } from '../utils/security.js';
import { db } from '../db/store.js';

export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.get('authorization');
  const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
  if (!token) return next(unauthorized('Please sign in to continue.'));
  try {
    req.user = verifyAccess(token);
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

/** Admins and super-admins may act on behalf of any account. */
export function isPrivileged(user: AccessPayload | undefined) {
  return user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';
}

export async function mustOwnOrPrivileged(req: Request, userId: string) {
  if (!req.user) throw unauthorized();
  if (req.user.sub !== userId && !isPrivileged(req.user)) throw forbidden();
  const target = await db.findFirst('User', { where: { id: userId } });
  if (!target) throw new Error('User not found');
  return target;
}
