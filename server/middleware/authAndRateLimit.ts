import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'academiapyq-jwt-secret-2026';

export interface AuthenticatedActor {
  id: string;
  email?: string;
  role: 'student' | 'admin' | 'guest';
  isGuest: boolean;
}

export interface AuthedRequest extends Request {
  authUser?: AuthenticatedActor;
}

function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const t = authHeader.slice(7).trim();
    if (t) return t;
  }
  const alt = req.headers['x-auth-token'];
  if (typeof alt === 'string' && alt.trim()) {
    return alt.trim();
  }
  return null;
}

/**
 * Verifies either an @iiitnr.edu.in student/admin JWT or a signed Student Pass guest JWT.
 */
export function requireAuthOrGuest(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
): void {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({
      success: false,
      message: 'Authentication required. Sign in with @iiitnr.edu.in or obtain a Student Pass guest token.',
    });
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as {
      id?: string;
      guestId?: string;
      email?: string;
      role?: string;
    };

    if (decoded.role === 'guest' && decoded.guestId) {
      req.authUser = {
        id: decoded.guestId,
        role: 'guest',
        isGuest: true,
      };
      next();
      return;
    }

    if (decoded.id) {
      req.authUser = {
        id: decoded.id,
        email: decoded.email,
        role: decoded.role === 'admin' ? 'admin' : 'student',
        isGuest: false,
      };
      next();
      return;
    }

    res.status(401).json({ success: false, message: 'Invalid session token.' });
  } catch {
    res.status(401).json({ success: false, message: 'Session token expired or invalid.' });
  }
}

function rateLimitKeyGenerator(req: Request): string {
  const authed = (req as AuthedRequest).authUser;
  if (authed?.id) return `usr:${authed.id}`;
  return `ip:${req.ip || 'unknown'}`;
}

/**
 * Split Rate Limiter #1: 8 requests/minute per user/IP on AI generation routes
 */
export const aiGenerationLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: rateLimitKeyGenerator,
  message: {
    success: false,
    message: 'Too many AI challenge requests. Please wait a few seconds before trying again.',
  },
});

/**
 * Split Rate Limiter #2: 20 requests/minute per user/IP on grading & auth routes
 */
export const gradingAndAuthLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: rateLimitKeyGenerator,
  message: {
    success: false,
    message: 'Too many requests. Please slow down and try again shortly.',
  },
});
