import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import crypto from 'crypto';
import { config } from '../config/env.js';
import { requireAuth, AuthRequest, getUserWhereClause } from '../middleware/auth.js';
import { localStore, saveLocalStore } from '../db/localStore.js';

export const authRouter = Router();

// ============================================================================
// EMAIL AUTH — Delegated to Supabase Auth (no custom implementation)
// ============================================================================
//
// LifeLink does NOT implement custom email/password auth.
// All auth is handled by Supabase Auth on the mobile client:
//
//   Sign Up:    await supabase.auth.signUp({ email, password })
//   Sign In:    await supabase.auth.signInWithPassword({ email, password })
//   Google:     await supabase.auth.signInWithOAuth({ provider: 'google' })
//   Reset Pwd:  await supabase.auth.resetPasswordForEmail(email)
//
// After ANY Supabase sign-in, the mobile app calls:
//   POST /api/auth/supabase-sync  →  returns LifeLink JWT
//
// This gives us:
//   ✅ bcrypt password hashing (Supabase handles it)
//   ✅ Email verification links (Supabase handles it)
//   ✅ Password reset flow (Supabase handles it)
//   ✅ Google OAuth (Supabase handles it)
//   ✅ Session management (Supabase handles it)
//   ✅ Zero custom auth vulnerability surface
// ============================================================================

// POST /api/auth/register — REMOVED: use Supabase Auth on the mobile client
authRouter.post('/register', (_req: Request, res: Response) => {
  res.status(410).json({
    success: false,
    message: 'This endpoint is retired. Use Supabase Auth on the mobile client (supabase.auth.signUp), then call POST /api/auth/supabase-sync to get your LifeLink session token.',
    docs: 'https://supabase.com/docs/reference/javascript/auth-signup',
  });
});

// POST /api/auth/login — REMOVED: use Supabase Auth on the mobile client
authRouter.post('/login', (_req: Request, res: Response) => {
  res.status(410).json({
    success: false,
    message: 'This endpoint is retired. Use Supabase Auth on the mobile client (supabase.auth.signInWithPassword or signInWithOAuth), then call POST /api/auth/supabase-sync to get your LifeLink session token.',
    docs: 'https://supabase.com/docs/reference/javascript/auth-signinwithpassword',
  });
});


// In-memory OTP storage for phone verification
// Structure: phone -> { code, expiresAt, attempts }
const otpStore: Record<string, { code: string; expiresAt: number; attempts: number }> = {};

// Periodically purge expired OTP entries to prevent memory leak (every 10 min)
setInterval(() => {
  const now = Date.now();
  for (const phone of Object.keys(otpStore)) {
    if (otpStore[phone].expiresAt < now) delete otpStore[phone];
  }
}, 10 * 60 * 1000).unref();

const SendOtpSchema = z.object({
  // E.164 format: +<country_code><number>, 8-15 digits total
  phone: z.string().regex(/^\+[1-9]\d{7,14}$/, 'Phone must be in E.164 format e.g. +923001234567'),
});

const VerifyOtpSchema = z.object({
  phone: z.string().regex(/^\+[1-9]\d{7,14}$/, 'Phone must be in E.164 format'),
  code: z.string().length(6, 'OTP must be exactly 6 digits').regex(/^\d{6}$/, 'OTP must be numeric'),
});

// Strict rate limit for OTP send — 5 requests per phone per hour max
const otpSendLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  keyGenerator: (req) => req.body?.phone || req.ip || 'unknown',
  message: { success: false, message: 'Too many OTP requests. Please wait before requesting again.' },
  standardHeaders: true,
  legacyHeaders: false,
  validate: { keyGeneratorIpFallback: false },
});

// Strict rate limit for OTP verify — 10 attempts per IP per 15 min
const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { success: false, message: 'Too many verification attempts. Please wait 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// POST /api/auth/otp/send — Dispatch SMS verification OTP
authRouter.post('/otp/send', otpSendLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { phone } = SendOtpSchema.parse(req.body);
    const { smsService } = await import('../services/smsService.js');

    const code = crypto.randomInt(100000, 1000000).toString();
    otpStore[phone] = {
      code,
      expiresAt: Date.now() + 10 * 60 * 1000, // 10 minutes
      attempts: 0,
    };

    const result = await smsService.sendOtp(phone, code);

    res.json({
      success: true,
      message: 'OTP verification code dispatched via SMS',
      data: {
        phone,
        simulated: result.simulated ?? false,
        expiresInSeconds: 600,
        // In dev / test mode only, return code to facilitate automated testing — NEVER in production
        ...(result.simulated && process.env.NODE_ENV !== 'production' ? { debugOtpCode: code } : {}),
      },
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/auth/otp/verify — Verify OTP code, upsert user in PostgreSQL, and return session JWT
authRouter.post('/otp/verify', otpVerifyLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { phone, code } = VerifyOtpSchema.parse(req.body);
    const stored = otpStore[phone];

    if (!stored) {
      res.status(400).json({ success: false, message: 'No OTP requested for this phone number' });
      return;
    }

    if (Date.now() > stored.expiresAt) {
      delete otpStore[phone];
      res.status(400).json({ success: false, message: 'OTP has expired. Please request a new code.' });
      return;
    }

    // Brute-force guard — lock after 5 wrong attempts
    if (stored.attempts >= 5) {
      delete otpStore[phone];
      res.status(429).json({
        success: false,
        message: 'Too many incorrect attempts. Please request a new OTP.',
      });
      return;
    }

    if (stored.code !== code) {
      stored.attempts += 1;
      const remaining = 5 - stored.attempts;
      res.status(400).json({
        success: false,
        message: `Invalid verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
      });
      return;
    }

    // ✅ Correct — consume the OTP immediately (single use)
    delete otpStore[phone];

    const { pool } = await import('../db/pool.js');
    let userRecord: {
      id: string;
      name: string;
      email: string | null;
      phone: string;
      role: string;
      bloodGroup: string;
      isVerified: boolean;
      createdAt: string;
    } = localStore.users[`phone:${phone}`]
      ? {
          ...localStore.users[`phone:${phone}`],
          phone,
          isVerified: true,
        }
      : {
          id: `phone:${phone}`,
          name: 'LifeLink Member',
          email: null,
          phone,
          role: 'donor',
          bloodGroup: 'O+',
          isVerified: true,
          createdAt: new Date().toISOString(),
        };

    if (pool) {
      try {
        const upsertRes = await pool.query(
          `
          INSERT INTO users (name, email, phone, role, blood_group, is_verified)
          VALUES ('LifeLink Member', NULL, $1, 'donor', 'O+', true)
          ON CONFLICT (phone)
          DO UPDATE SET
            is_verified = true,
            updated_at = NOW()
          RETURNING id, name, email, phone, role, blood_group AS "bloodGroup", is_verified AS "isVerified", COALESCE(is_banned, false) AS "isBanned", created_at AS "createdAt";
        `,
          [phone]
        );
        if (upsertRes.rows.length > 0) {
          if (upsertRes.rows[0].isBanned) {
            res.status(403).json({ success: false, message: 'Account is banned. Please contact support.' });
            return;
          }
          userRecord = upsertRes.rows[0];
        }
      } catch (err: any) {
        if (process.env.NODE_ENV === 'production') {
          console.error('❌ Could not upsert OTP user into PostgreSQL:', err.message);
          res.status(500).json({
            success: false,
            message: 'Failed to synchronize verified phone user with database.',
          });
          return;
        }
        console.warn('⚠️ Could not persist OTP user to DB, continuing with dev fallback:', err.message);
      }
    } else if (process.env.NODE_ENV === 'production') {
      res.status(500).json({
        success: false,
        message: 'Server configuration error: DATABASE_URL is required in production.',
      });
      return;
    }

    const token = jwt.sign(
      { id: userRecord.id, phone: userRecord.phone, role: userRecord.role, bloodGroup: userRecord.bloodGroup },
      config.jwtSecret,
      { expiresIn: '30d' }
    );

    localStore.users[userRecord.id] = {
      ...localStore.users[userRecord.id],
      ...userRecord,
    };
    saveLocalStore();

    res.json({
      success: true,
      message: 'Phone verified successfully',
      data: {
        phone: userRecord.phone,
        verified: true,
        user: userRecord,
        token,
      },
    });
  } catch (error) {
    next(error);
  }
});

const SupabaseSyncSchema = z.object({
  id: z.string().uuid().optional(),
  email: z.string().email().optional(),
  name: z.string().min(1).max(100).optional(),
  bloodGroup: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']).optional(),
  phone: z.string().regex(/^\+[1-9]\d{7,14}$/, 'Phone must be in E.164 format').optional(),
});

// POST /api/auth/supabase-sync — Synchronize Supabase Google OAuth profile with PostgreSQL PostGIS
// Security hardened:
// 1. Requires Authorization: Bearer <supabase_access_token>
// 2. Verified id & email extracted exclusively from Supabase Auth API
// 3. Client-supplied 'role' is rejected/ignored — new users are always 'donor'
// 4. isVerified is set strictly from Supabase confirmed_at timestamp
// 5. DB failures return 500 — never issue a token on unpersisted/failed state
// 6. Banned users receive 403 and no JWT
authRouter.post('/supabase-sync', async (req: Request, res: Response, next: NextFunction) => {
  try {
    // 1. Extract Supabase access token from Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ success: false, message: 'Supabase access token required in Authorization header.' });
      return;
    }
    const supabaseAccessToken = authHeader.slice('Bearer '.length).trim();
    if (!supabaseAccessToken) {
      res.status(401).json({ success: false, message: 'Supabase access token required in Authorization header.' });
      return;
    }

    const { memoryBannedUserIds } = await import('../middleware/auth.js');

    // 2. Verify token against Supabase Auth API — fetches the real user identity
    const supabaseUrl = process.env.SUPABASE_URL;
    if (!supabaseUrl) {
      if (process.env.NODE_ENV === 'production') {
        res.status(500).json({
          success: false,
          message: 'Server configuration error: SUPABASE_URL is required in production.',
        });
        return;
      }

      // Dev / Test mode without Supabase connection:
      // Always enforce role: 'donor' — prevent any role escalation
      const data = SupabaseSyncSchema.parse(req.body);
      const devEmail = data.email || 'developer@example.com';
      const devUserId = data.id || `dev:${devEmail}`;
      if (memoryBannedUserIds.has(devUserId)) {
        res.status(403).json({ success: false, message: 'Account is banned. Please contact support.' });
        return;
      }
      const devName = data.name || 'LifeLink Member';
      const devToken = jwt.sign(
        { id: devUserId, role: 'donor', bloodGroup: data.bloodGroup || 'O+' },
        config.jwtSecret,
        { expiresIn: '30d' }
      );
      res.json({
        success: true,
        message: 'Dev mode: Supabase URL not configured — issued restricted donor token',
        data: {
          user: {
            id: devUserId,
            name: devName,
            email: devEmail,
            phone: data.phone || null,
            role: 'donor',
            bloodGroup: data.bloodGroup || 'O+',
            isVerified: false,
            createdAt: new Date().toISOString(),
          },
          token: devToken,
        },
      });
      return;
    }

    let supabaseVerifyRes: globalThis.Response;
    try {
      supabaseVerifyRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
        headers: {
          Authorization: `Bearer ${supabaseAccessToken}`,
          apikey: process.env.SUPABASE_ANON_KEY || '',
        },
      });
    } catch (err: any) {
      res.status(503).json({
        success: false,
        code: 'SUPABASE_UNREACHABLE',
        message: 'Unable to reach Supabase Auth service. Please try Phone OTP sign-in or verify SUPABASE_URL.',
        detail: process.env.NODE_ENV !== 'production' ? err?.message : undefined,
      });
      return;
    }

    if (!supabaseVerifyRes.ok) {
      res.status(401).json({ success: false, message: 'Invalid or expired Supabase access token.' });
      return;
    }

    const supabaseUser = await supabaseVerifyRes.json() as {
      id?: string;
      email?: string;
      user_metadata?: { full_name?: string; name?: string };
      email_confirmed_at?: string;
      phone_confirmed_at?: string;
      confirmed_at?: string;
    };

    if (!supabaseUser?.id || !supabaseUser?.email) {
      res.status(401).json({ success: false, message: 'Supabase user identity is missing required id or email.' });
      return;
    }

    // 3. Safe parameters: verified id and email come exclusively from Supabase token
    const data = SupabaseSyncSchema.parse(req.body);
    const { pool } = await import('../db/pool.js');

    const resolvedName =
      data.name?.trim() ||
      supabaseUser.user_metadata?.full_name ||
      supabaseUser.user_metadata?.name ||
      'LifeLink Member';
    const bloodGroup = data.bloodGroup || 'O+';
    const phone = data.phone || null;
    const verifiedId = supabaseUser.id;
    const verifiedEmail = supabaseUser.email;
    const isVerified = Boolean(
      supabaseUser.email_confirmed_at ||
      supabaseUser.phone_confirmed_at ||
      supabaseUser.confirmed_at ||
      false
    );

    let userRecord: Record<string, any> = {
      id: verifiedId,
      name: resolvedName,
      email: verifiedEmail,
      phone,
      role: 'donor', // Default: new sync users are always donors
      bloodGroup,
      isVerified,
      isBanned: false,
      createdAt: new Date().toISOString(),
    };

    if (pool) {
      try {
        // Role is hardcoded to 'donor' for new rows.
        // On conflict (existing user logging in), role is NOT overwritten,
        // preserving existing admin/hospital_admin privileges assigned in DB.
        const query = `
          INSERT INTO users (id, name, email, phone, role, blood_group, is_verified)
          VALUES ($1, $2, $3, $4, 'donor', $5, $6)
          ON CONFLICT (email) 
          DO UPDATE SET 
            name = EXCLUDED.name,
            phone = COALESCE(users.phone, EXCLUDED.phone),
            is_verified = (users.is_verified OR EXCLUDED.is_verified),
            updated_at = NOW()
          RETURNING id, name, email, phone, role, blood_group AS "bloodGroup", is_verified AS "isVerified", COALESCE(is_banned, false) AS "isBanned", created_at AS "createdAt";
        `;
        const result = await pool.query(query, [verifiedId, resolvedName, verifiedEmail, phone, bloodGroup, isVerified]);
        if (result.rows.length > 0) {
          userRecord = result.rows[0];
          if (userRecord.isBanned) {
            res.status(403).json({ success: false, message: 'Account is banned. Please contact support.' });
            return;
          }
        } else {
          res.status(500).json({ success: false, message: 'Database synchronization failed to return user record.' });
          return;
        }
      } catch (err: any) {
        console.error('❌ Could not upsert Supabase OAuth user into PostgreSQL:', err.message);
        res.status(500).json({
          success: false,
          message: 'Failed to synchronize user profile with database. Please try again.',
        });
        return;
      }
    } else if (process.env.NODE_ENV === 'production') {
      res.status(500).json({
        success: false,
        message: 'Server configuration error: DATABASE_URL is required in production.',
      });
      return;
    } else if (memoryBannedUserIds.has(verifiedId)) {
      res.status(403).json({ success: false, message: 'Account is banned. Please contact support.' });
      return;
    }

    const token = jwt.sign(
      { id: userRecord.id, role: userRecord.role, bloodGroup: userRecord.bloodGroup, phone: userRecord.phone || undefined },
      config.jwtSecret,
      { expiresIn: '30d' }
    );

    res.json({
      success: true,
      message: 'Supabase OAuth user synced successfully',
      data: {
        user: userRecord,
        token,
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/auth/me — Fetch the authenticated user's profile
authRouter.get('/me', requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const authUser = req.user!;
    const { pool } = await import('../db/pool.js');
    const lookup = getUserWhereClause(authUser.id);

    if (pool && lookup) {
      try {
        const result = await pool.query(
          `SELECT
             id,
             name,
             email,
             phone,
             role,
             blood_group AS "bloodGroup",
             is_eligible AS "isEligible",
             is_verified AS "isVerified",
             total_donations AS "totalDonations",
             response_score AS "responseScore",
             last_donation_date AS "lastDonationDate",
             COALESCE(is_available_p2p, true) AS "isAvailableP2P",
             COALESCE(chat_permission, 'all') AS "chatPermission",
             ST_Y(location::geometry) AS latitude,
             ST_X(location::geometry) AS longitude,
             created_at AS "createdAt"
           FROM users
           WHERE ${lookup.column} = $1;`,
          [lookup.value]
        );
        if (result.rows.length > 0) {
          res.json({ success: true, data: result.rows[0] });
          return;
        }
      } catch (err: any) {
        console.warn('⚠️ Could not fetch profile from DB, returning token claims:', err.message);
      }
    }

    const savedUser = localStore.users[authUser.id] || {};
    const savedPrefs = localStore.donorPrefs[authUser.id] || {};
    res.json({
      success: true,
      data: {
        id: authUser.id,
        name: savedUser.name || (authUser.id.startsWith('dev:') ? authUser.id.slice(4).split('@')[0] : 'LifeLink Member'),
        email: savedUser.email ?? (authUser.id.startsWith('dev:') ? authUser.id.slice(4) : null),
        phone: savedUser.phone || authUser.phone || (authUser.id.startsWith('phone:') ? authUser.id.slice(6) : null),
        role: savedUser.role || authUser.role,
        bloodGroup: savedUser.bloodGroup || authUser.bloodGroup || 'O+',
        isEligible: savedUser.isEligible ?? true,
        isVerified: savedUser.isVerified ?? true,
        totalDonations: savedUser.totalDonations ?? 0,
        responseScore: savedUser.responseScore ?? 100,
        lastDonationDate: savedUser.lastDonationDate ?? null,
        isAvailableP2P: savedPrefs.isAvailableP2P ?? savedUser.isAvailableP2P ?? true,
        chatPermission: savedPrefs.chatPermission || savedUser.chatPermission || 'all',
        latitude: savedUser.latitude,
        longitude: savedUser.longitude,
        createdAt: savedUser.createdAt || new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

const UpdateMeSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  email: z.string().email().optional(),
  phone: z.string().regex(/^\+[1-9]\d{7,14}$/, 'Phone must be in E.164 format').optional(),
  bloodGroup: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']).optional(),
  isAvailableP2P: z.boolean().optional(),
  chatPermission: z.enum(['all', 'accepted_only']).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});

// PATCH /api/auth/me — Update the authenticated user's own profile & GPS location
authRouter.patch('/me', requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const authUser = req.user!;
    const data = UpdateMeSchema.parse(req.body);
    const { pool } = await import('../db/pool.js');
    const lookup = getUserWhereClause(authUser.id);

    if (pool && lookup) {
      try {
        const sets: string[] = ['updated_at = NOW()'];
        const values: any[] = [];
        let idx = 1;

        if (data.name !== undefined) {
          sets.push(`name = $${idx++}`);
          values.push(data.name.trim());
        }
        if (data.email !== undefined) {
          sets.push(`email = $${idx++}`);
          values.push(data.email.trim());
        }
        if (data.phone !== undefined) {
          sets.push(`phone = $${idx++}`);
          values.push(data.phone);
        }
        if (data.bloodGroup !== undefined) {
          sets.push(`blood_group = $${idx++}`);
          values.push(data.bloodGroup);
        }
        if (data.isAvailableP2P !== undefined) {
          sets.push(`is_available_p2p = $${idx++}`);
          values.push(data.isAvailableP2P);
        }
        if (data.chatPermission !== undefined) {
          sets.push(`chat_permission = $${idx++}`);
          values.push(data.chatPermission);
        }
        if (data.latitude !== undefined && data.longitude !== undefined) {
          sets.push(`location = ST_SetSRID(ST_MakePoint($${idx++}, $${idx++}), 4326)`);
          values.push(data.longitude, data.latitude);
        }

        values.push(lookup.value);
        const result = await pool.query(
          `UPDATE users SET ${sets.join(', ')}
           WHERE ${lookup.column} = $${idx}
           RETURNING id, name, email, phone, role, blood_group AS "bloodGroup",
                     is_eligible AS "isEligible", is_verified AS "isVerified",
                     total_donations AS "totalDonations", response_score AS "responseScore",
                     last_donation_date AS "lastDonationDate",
                     COALESCE(is_available_p2p, true) AS "isAvailableP2P",
                     COALESCE(chat_permission, 'all') AS "chatPermission",
                     ST_Y(location::geometry) AS latitude,
                     ST_X(location::geometry) AS longitude,
                     created_at AS "createdAt";`,
          values
        );

        if (result.rows.length > 0) {
          res.json({ success: true, message: 'Profile updated successfully', data: result.rows[0] });
          return;
        }
      } catch (err: any) {
        if (err?.code === '23505') {
          res.status(409).json({ success: false, message: 'Email or phone is already linked to another account.' });
          return;
        }
        console.warn('⚠️ Could not update profile in DB, continuing with fallback:', err.message);
      }
    }

    const existingLocal = localStore.users[authUser.id] || {};
    const updatedLocal = {
      ...existingLocal,
      id: authUser.id,
      name: data.name?.trim() ?? existingLocal.name ?? 'LifeLink Member',
      email: data.email?.trim() ?? existingLocal.email ?? null,
      phone: data.phone ?? existingLocal.phone ?? authUser.phone ?? null,
      role: existingLocal.role || authUser.role,
      bloodGroup: data.bloodGroup ?? existingLocal.bloodGroup ?? authUser.bloodGroup ?? 'O+',
      isAvailableP2P: data.isAvailableP2P ?? existingLocal.isAvailableP2P ?? true,
      chatPermission: data.chatPermission ?? existingLocal.chatPermission ?? 'all',
      latitude: data.latitude ?? existingLocal.latitude,
      longitude: data.longitude ?? existingLocal.longitude,
      createdAt: existingLocal.createdAt || new Date().toISOString(),
    };
    localStore.users[authUser.id] = updatedLocal;
    if (data.isAvailableP2P !== undefined || data.chatPermission !== undefined) {
      localStore.donorPrefs[authUser.id] = {
        ...localStore.donorPrefs[authUser.id],
        ...(data.isAvailableP2P !== undefined ? { isAvailableP2P: data.isAvailableP2P } : {}),
        ...(data.chatPermission !== undefined ? { chatPermission: data.chatPermission } : {}),
      };
    }
    saveLocalStore();

    res.json({
      success: true,
      message: 'Profile updated',
      data: updatedLocal,
    });
  } catch (error) {
    next(error);
  }
});

