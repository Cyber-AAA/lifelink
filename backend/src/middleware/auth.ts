import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { localStore, saveLocalStore } from '../db/localStore.js';

export interface AuthenticatedUser {
  id: string;
  role: string;
  bloodGroup: string;
  phone?: string;
}

export interface AuthRequest extends Request {
  user?: AuthenticatedUser;
}

export function getUserWhereClause(userId: string): { column: 'id' | 'phone' | 'email'; value: string } | null {
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
    return { column: 'id', value: userId };
  }
  if (userId.startsWith('phone:')) {
    return { column: 'phone', value: userId.slice('phone:'.length) };
  }
  if (userId.startsWith('dev:')) {
    return { column: 'email', value: userId.slice('dev:'.length) };
  }
  return null;
}

// Persistent fallback ban set used when PostgreSQL is offline
export const memoryBannedUserIds = new Set<string>(localStore.bannedUserIds);

export function setMemoryUserBanned(userId: string, isBanned: boolean): void {
  if (isBanned) {
    memoryBannedUserIds.add(userId);
  } else {
    memoryBannedUserIds.delete(userId);
  }
  localStore.bannedUserIds = Array.from(memoryBannedUserIds);
  saveLocalStore();
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ success: false, code: 'AUTH_REQUIRED', message: 'Authentication required' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ success: false, code: 'AUTH_REQUIRED', message: 'Authentication required' });
    return;
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret) as AuthenticatedUser;

    // Check DB for latest role, blood group, phone, and ban status (supports admin role assignment and bans)
    const lookup = getUserWhereClause(decoded.id);
    if (lookup) {
      try {
        const { pool } = await import('../db/pool.js');
        if (pool) {
          const userRes = await pool.query(
            `SELECT id, role, blood_group AS "bloodGroup", phone, COALESCE(is_banned, false) AS "isBanned" FROM users WHERE ${lookup.column} = $1`,
            [lookup.value]
          );
          if (userRes.rows.length > 0) {
            if (userRes.rows[0].isBanned) {
              res.status(403).json({ success: false, message: 'Account is banned. Please contact support.' });
              return;
            }
            decoded.id = userRes.rows[0].id;
            decoded.role = userRes.rows[0].role;
            decoded.bloodGroup = userRes.rows[0].bloodGroup;
            if (userRes.rows[0].phone) {
              decoded.phone = userRes.rows[0].phone;
            }
          }
        } else if (memoryBannedUserIds.has(decoded.id)) {
          res.status(403).json({ success: false, message: 'Account is banned. Please contact support.' });
          return;
        }
      } catch (_e) {
        // Fallback to token claims if DB lookup is temporarily unavailable
      }
    } else if (memoryBannedUserIds.has(decoded.id)) {
      res.status(403).json({ success: false, message: 'Account is banned. Please contact support.' });
      return;
    }

    req.user = decoded;
    next();
  } catch (error: any) {
    if (error?.name === 'TokenExpiredError') {
      res.status(401).json({
        success: false,
        code: 'TOKEN_EXPIRED',
        message: 'Your session has expired. Please sign in again.',
      });
      return;
    }
    res.status(401).json({
      success: false,
      code: 'TOKEN_INVALID',
      message: 'Invalid or expired token. Please sign in again.',
    });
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
