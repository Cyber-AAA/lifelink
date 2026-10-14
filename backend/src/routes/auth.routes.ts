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
