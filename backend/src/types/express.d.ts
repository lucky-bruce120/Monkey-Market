import type { AccessPayload } from '../utils/security.js';

declare global {
  namespace Express {
    interface Request {
      user?: AccessPayload;
      rawToken?: string;
      guestId?: string;
    }
  }
}
export {};
