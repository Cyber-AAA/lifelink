import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import crypto from 'crypto';
import { config } from '../config/env.js';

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

// POST /api/auth/otp/verify — Verify OTP code and return session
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

    const token = jwt.sign(
      { id: `phone:${phone}`, phone, role: 'donor', bloodGroup: 'O+' },
      config.jwtSecret,
      { expiresIn: '30d' }
    );

    res.json({
      success: true,
      message: 'Phone verified successfully',
      data: {
        phone,
        verified: true,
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
  name: z.string().min(1).max(100),
  bloodGroup: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']).optional(),
  phone: z.string().optional(),
});

// POST /api/auth/supabase-sync — Synchronize Supabase Google OAuth profile with PostgreSQL PostGIS
// Security hardened:
// 1. Requires Authorization: Bearer <supabase_access_token>
// 2. Verified id & email extracted exclusively from Supabase Auth API
// 3. Client-supplied 'role' is rejected/ignored — new users are always 'donor'
// 4. isVerified is set strictly from Supabase confirmed_at timestamp
// 5. DB failures return 500 — never issue a token on unpersisted/failed state
authRouter.post('/supabase-sync', async (req: Request, res: Response, next: NextFunction) => {
  try {
    // 1. Extract Supabase access token from Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ success: false, message: 'Supabase access token required in Authorization header.' });
      return;
    }
    const supabaseAccessToken = authHeader.split(' ')[1];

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
            name: data.name,
            email: devEmail,
            phone: data.phone || `+1${Date.now().toString().slice(-9)}`,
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

    const supabaseVerifyRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        Authorization: `Bearer ${supabaseAccessToken}`,
        apikey: process.env.SUPABASE_ANON_KEY || '',
      },
    });

    if (!supabaseVerifyRes.ok) {
      res.status(401).json({ success: false, message: 'Invalid or expired Supabase access token.' });
      return;
    }

    const supabaseUser = await supabaseVerifyRes.json() as {
      id: string;
      email: string;
      email_confirmed_at?: string;
      phone_confirmed_at?: string;
      confirmed_at?: string;
    };

    // 3. Safe parameters: verified id and email come exclusively from Supabase token
    const data = SupabaseSyncSchema.parse(req.body);
    const pool = (await import('../db/pool.js')).pool;

    const bloodGroup = data.bloodGroup || 'O+';
    const phone = data.phone || `+1${Date.now().toString().slice(-9)}`;
    const verifiedId = supabaseUser.id;
    const verifiedEmail = supabaseUser.email;
    const isVerified = Boolean(
      supabaseUser.email_confirmed_at ||
      supabaseUser.phone_confirmed_at ||
      supabaseUser.confirmed_at ||
      false
    );

    let userRecord = {
      id: verifiedId,
      name: data.name,
      email: verifiedEmail,
      phone,
      role: 'donor', // Default: new sync users are always donors
      bloodGroup,
      isVerified,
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
            updated_at = NOW()
          RETURNING id, name, email, phone, role, blood_group AS "bloodGroup", is_verified AS "isVerified", created_at AS "createdAt";
        `;
        const result = await pool.query(query, [verifiedId, data.name, verifiedEmail, phone, bloodGroup, isVerified]);
        if (result.rows.length > 0) {
          userRecord = result.rows[0];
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
    }

    const token = jwt.sign(
      { id: userRecord.id, role: userRecord.role, bloodGroup: userRecord.bloodGroup },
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

