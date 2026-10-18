import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { config } from '../config/env.js';

export const authRouter = Router();

const RegisterSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(10, 'Valid phone number required'),
  role: z.enum(['donor', 'requester', 'hospital_admin', 'admin']),
  bloodGroup: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

// POST /api/auth/register
authRouter.post('/register', (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = RegisterSchema.parse(req.body);

    const mockUser = {
      id: `usr_${Date.now()}`,
      name: data.name,
      email: data.email,
      phone: data.phone,
      role: data.role,
      bloodGroup: data.bloodGroup,
      isEligible: true,
      isVerified: false,
      totalDonations: 0,
      responseScore: 100,
      lastDonationDate: null,
      createdAt: new Date().toISOString(),
    };

    const token = jwt.sign(
      { id: mockUser.id, role: mockUser.role, bloodGroup: mockUser.bloodGroup },
      config.jwtSecret,
      { expiresIn: '1d' }
    );

    res.status(201).json({
      success: true,
      message: 'Account registered successfully',
      data: { user: mockUser, token },
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/auth/login
authRouter.post('/login', (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = LoginSchema.parse(req.body);

    // Mock authenticated user for development
    const mockUser = {
      id: 'usr_demo_123',
      name: 'Demo User',
      email: data.email,
      phone: '+1234567890',
      role: 'donor',
      bloodGroup: 'O+',
      isEligible: true,
      isVerified: true,
      totalDonations: 3,
      responseScore: 94,
      lastDonationDate: '2026-06-15',
      createdAt: '2026-01-01T00:00:00.000Z',
    };

    const token = jwt.sign(
      { id: mockUser.id, role: mockUser.role, bloodGroup: mockUser.bloodGroup },
      config.jwtSecret,
      { expiresIn: '1d' }
    );

    res.json({
      success: true,
      message: 'Login successful',
      data: { user: mockUser, token },
    });
  } catch (error) {
    next(error);
  }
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
}, 10 * 60 * 1000);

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

    const code = Math.floor(100000 + Math.random() * 900000).toString();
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
        // In dev / test mode without Twilio, return code to facilitate testing
        ...(result.simulated ? { debugOtpCode: code } : {}),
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
  id: z.string().uuid(),
  email: z.string().email(),
  name: z.string().min(1),
  role: z.enum(['donor', 'requester', 'hospital_admin', 'admin']).optional(),
  bloodGroup: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']).optional(),
  phone: z.string().optional(),
});

// POST /api/auth/supabase-sync — Synchronize Supabase Google OAuth profile with PostgreSQL PostGIS
authRouter.post('/supabase-sync', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = SupabaseSyncSchema.parse(req.body);
    const { pool } = await import('../db/pool.js');

    const role = data.role || 'donor';
    const bloodGroup = data.bloodGroup || 'O+';
    const phone = data.phone || `+1${Date.now().toString().slice(-9)}`;

    let userRecord = {
      id: data.id,
      name: data.name,
      email: data.email,
      phone,
      role,
      bloodGroup,
      isVerified: true,
      createdAt: new Date().toISOString(),
    };

    if (pool) {
      try {
        const query = `
          INSERT INTO users (id, name, email, phone, role, blood_group, is_verified)
          VALUES ($1, $2, $3, $4, $5, $6, true)
          ON CONFLICT (email) 
          DO UPDATE SET 
            name = EXCLUDED.name,
            updated_at = NOW()
          RETURNING id, name, email, phone, role, blood_group AS "bloodGroup", is_verified AS "isVerified", created_at AS "createdAt";
        `;
        const result = await pool.query(query, [data.id, data.name, data.email, phone, role, bloodGroup]);
        if (result.rows.length > 0) {
          userRecord = result.rows[0];
        }
      } catch (err: any) {
        console.warn('⚠️ Could not upsert Supabase OAuth user into PostgreSQL:', err.message);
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
