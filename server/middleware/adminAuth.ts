import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export const ADMIN_KEY_HEADER = 'x-admin-key';
export const DEFAULT_ADMIN_KEY = 'academia-admin-secret-2026';

/**
 * Admin Authorization Middleware
 * Verifies either:
 *   1. Valid Admin Secret Key ('x-admin-key', Bearer token, '?adminKey=', or body.adminKey)
 *   2. Valid JWT session with role === 'admin' or email listed in ADMIN_EMAILS
 */
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const configuredKey = process.env.ADMIN_SECRET_KEY || DEFAULT_ADMIN_KEY;

  const headerKey = req.headers[ADMIN_KEY_HEADER] as string | undefined;
  const authHeader = req.headers.authorization;
  const queryKey = req.query.adminKey as string | undefined;
  const bodyKey = req.body?.adminKey || req.body?.key;

  const bearerToken =
    authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : undefined;

  const providedKey = headerKey || bearerToken || queryKey || bodyKey;

  if (providedKey && providedKey === configuredKey) {
    next();
    return;
  }

  if (bearerToken) {
    try {
      const secret = process.env.JWT_SECRET || 'academia-jwt-secret-2026';
      const decoded: any = jwt.verify(bearerToken, secret);
      const adminEmails = (process.env.ADMIN_EMAILS || '')
        .split(',')
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean);
      const userEmail = String(decoded?.email || '').trim().toLowerCase();
      if (decoded?.role === 'admin' || (userEmail && adminEmails.includes(userEmail))) {
        (req as any).adminUser = decoded;
        next();
        return;
      }
    } catch {
      // fall through to 401
    }
  }

  res.status(401).json({
    success: false,
    message: 'Unauthorized: Valid Admin Secret Key or Admin session required.',
    code: 'ADMIN_AUTH_REQUIRED',
    hint: `Provide the secret key in the '${ADMIN_KEY_HEADER}' header or as a Bearer token. Default is '${DEFAULT_ADMIN_KEY}'.`,
  });
}
