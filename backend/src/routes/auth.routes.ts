import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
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
const otpStore: Record<string, { code: string; expiresAt: number }> = {};

const SendOtpSchema = z.object({
  phone: z.string().min(8, 'Valid phone number required with country code'),
});

const VerifyOtpSchema = z.object({
  phone: z.string().min(8),
  code: z.string().length(6, 'OTP must be 6 digits'),
});

// POST /api/auth/otp/send — Dispatch SMS verification OTP
authRouter.post('/otp/send', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { phone } = SendOtpSchema.parse(req.body);
    const { smsService } = await import('../services/smsService.js');

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    otpStore[phone] = {
      code,
      expiresAt: Date.now() + 10 * 60 * 1000, // 10 minutes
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
authRouter.post('/otp/verify', async (req: Request, res: Response, next: NextFunction) => {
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

    if (stored.code !== code) {
      res.status(400).json({ success: false, message: 'Invalid verification code' });
      return;
    }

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
