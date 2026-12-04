import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

export interface AuthenticatedUser {
  id: string;
  role: string;
  bloodGroup: string;
  phone?: string;
}

export interface AuthRequest extends Request {
  user?: AuthenticatedUser;
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ success: false, message: 'Authentication required' });
    return;
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, config.jwtSecret) as AuthenticatedUser;

    // Check DB for latest role and status (supports admin role assignment and immediate ban enforcement)
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(decoded.id);
    if (isUuid) {
      try {
        const { pool } = await import('../db/pool.js');
        if (pool) {
          const userRes = await pool.query('SELECT role FROM users WHERE id = $1', [decoded.id]);
          if (userRes.rows.length > 0) {
            decoded.role = userRes.rows[0].role;
          }
        }
      } catch (_e) {
        // Fallback to token claims if DB lookup is temporarily unavailable
      }
    } else {
      // Non-UUID identities (e.g. phone:..., dev:email) are issued by /auth/otp/verify and
      // /auth/supabase-sync, which hardcode role:'donor'. A revoked or role-changed token
      // would otherwise be trusted forever, so verify against the DB on phone/email match.
      try {
        const { pool } = await import('../db/pool.js');
        if (pool) {
          let userRes;
          if (decoded.id.startsWith('phone:')) {
            const phone = decoded.id.slice('phone:'.length);
            userRes = await pool.query('SELECT role FROM users WHERE phone = $1', [phone]);
          } else if (decoded.id.startsWith('dev:')) {
            const email = decoded.id.slice('dev:'.length);
            userRes = await pool.query('SELECT role FROM users WHERE email = $1', [email]);
          }
          if (userRes && userRes.rows.length > 0) {
            decoded.role = userRes.rows[0].role;
          }
        }
      } catch (_e) {
        // Fallback to token claims if DB lookup is temporarily unavailable
      }
    }

    req.user = decoded;
    next();
  } catch (_error) {
    res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
}

/**
 * Middleware factory: requires the authenticated user to have one of the allowed roles.
 * Must be used AFTER requireAuth.
 */
export function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${roles.join(' or ')}.`,
      });
      return;
    }
    next();
  };
}
