import { Router, Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, AuthRequest } from '../middleware/auth.js';

export const campsRouter = Router();

const isUuid = (val?: string): boolean =>
  typeof val === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

interface Camp {
  id: string;
  title: string;
  organizer: string;
  address: string;
  latitude: number;
  longitude: number;
  startTime: string;
  endTime: string;
  maxRegistrations: number;
  currentRegistrations: number;
  slots: string[];
}

const defaultCamps: Camp[] = [
  {
    id: 'camp_001',
    title: 'Lahore University Mega Blood Drive',
    organizer: 'Red Crescent & LifeLink Youth Alliance',
    address: 'Main Sports Complex, DHA Phase 5, Lahore',
    latitude: 31.4707,
    longitude: 74.4101,
    startTime: '2026-11-01T09:00:00.000Z',
    endTime: '2026-11-01T17:00:00.000Z',
    maxRegistrations: 150,
    currentRegistrations: 68,
    slots: ['09:00 - 11:00 AM', '11:00 AM - 01:00 PM', '02:00 - 04:00 PM', '04:00 - 05:00 PM'],
  },
  {
    id: 'camp_002',
    title: 'Liberty Roundabout Community LifeSaver Camp',
    organizer: 'Services Hospital Regional Blood Center',
    address: 'Liberty Market Pavilion, Gulberg III, Lahore',
    latitude: 31.5102,
    longitude: 74.3441,
    startTime: '2026-11-08T10:00:00.000Z',
    endTime: '2026-11-08T18:00:00.000Z',
    maxRegistrations: 200,
    currentRegistrations: 114,
    slots: ['10:00 - 12:00 PM', '12:00 - 02:00 PM', '02:00 - 04:00 PM', '04:00 - 06:00 PM'],
  },
  {
    id: 'camp_003',
    title: 'Corporate Park Emergency Blood Initiative',
    organizer: 'Sundas Foundation & Tech LifeLink',
    address: 'Arfa Software Technology Park, Ferozepur Rd, Lahore',
    latitude: 31.4759,
    longitude: 74.3436,
    startTime: '2026-11-15T09:30:00.000Z',
    endTime: '2026-11-15T16:30:00.000Z',
    maxRegistrations: 120,
    currentRegistrations: 45,
    slots: ['09:30 - 11:30 AM', '11:30 AM - 01:30 PM', '02:00 - 04:30 PM'],
  },
];

// In-memory registrations store
const memoryRegistrations: Record<string, any[]> = {};

const RegisterCampSchema = z.object({
  donorId: z.string().optional(),
  donorName: z.string().min(2, 'Name is required').max(100),
  donorPhone: z.string().regex(/^\+?[1-9]\d{7,14}$/, 'Valid phone number required'),
  bloodGroup: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']),
  slotTime: z.string().min(2, 'Slot time required'),
});

// GET /api/camps — List upcoming donation camps & drives
campsRouter.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    if (pool) {
      try {
        const result = await pool.query(`
          SELECT 
            id,
            title,
            organizer,
            address,
            ROUND(ST_Y(location::geometry)::numeric, 6)::float AS latitude,
            ROUND(ST_X(location::geometry)::numeric, 6)::float AS longitude,
            start_time AS "startTime",
            end_time AS "endTime",
            max_registrations AS "maxRegistrations",
            current_registrations AS "currentRegistrations"
          FROM donation_camps
          ORDER BY start_time ASC;
        `);

        if (result.rows.length > 0) {
          const enriched = result.rows.map((r, i) => ({
            ...r,
            slots: defaultCamps[i % defaultCamps.length].slots,
            spotsRemaining: Math.max(0, r.maxRegistrations - r.currentRegistrations),
          }));

          res.json({ success: true, data: enriched });
          return;
        }
      } catch (err: any) {
        console.warn('⚠️ DB camps query error, using fallback:', err.message);
      }
    }

    const data = defaultCamps.map(c => ({
      ...c,
      spotsRemaining: Math.max(0, c.maxRegistrations - c.currentRegistrations),
    }));

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

// POST /api/camps/:id/register — RSVP & Book a donation slot
// [H2 FIX] — Requires authentication; donorId is taken from the verified JWT
campsRouter.post('/:id/register', requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const campId = String(req.params.id);
    const parsed = RegisterCampSchema.parse(req.body);
    const { donorName, donorPhone, bloodGroup, slotTime } = parsed;
    const donorId = req.user!.id;  // [H2] Always use authenticated user's identity

    const registrationId = crypto.randomUUID();
    const passCode = `CAMP-PASS-${campId.slice(-3).toUpperCase()}-${bloodGroup.replace('+', 'POS').replace('-', 'NEG')}-${Math.floor(1000 + Math.random() * 9000)}`;

    const registrationRecord = {
      id: registrationId,
      campId,
      donorId,
      donorName,
      donorPhone,
      bloodGroup,
      slotTime,
      passCode,
      status: 'registered',
      createdAt: new Date().toISOString(),
    };

    // 1. Update In-Memory
    if (!memoryRegistrations[campId]) memoryRegistrations[campId] = [];
    memoryRegistrations[campId].push(registrationRecord);

    const targetCamp = defaultCamps.find(c => c.id === campId);
    if (targetCamp) targetCamp.currentRegistrations += 1;

    // 2. Persist to DB if active and campId is a valid UUID
    if (pool && isUuid(campId)) {
      try {
        const dbDonorId = isUuid(donorId) ? donorId : null;
        await pool.query(
          `INSERT INTO camp_registrations (id, camp_id, donor_id, donor_name, donor_phone, blood_group, slot_time, pass_code)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8);`,
          [registrationId, campId, dbDonorId, donorName, donorPhone, bloodGroup, slotTime, passCode]
        );

        await pool.query(
          `UPDATE donation_camps SET current_registrations = current_registrations + 1 WHERE id = $1;`,
          [campId]
        );
      } catch (err: any) {
        console.warn('⚠️ Could not persist camp registration to DB:', err.message);
      }
    }

    res.status(201).json({
      success: true,
      message: `🎉 Slot booked successfully for ${slotTime}! Present your digital Camp Pass upon arrival.`,
      data: {
        registration: registrationRecord,
        passCode,
        instructions: 'Please arrive 10 minutes before your slot time. Drink plenty of water and bring a valid photo ID.',
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/camps/:id/roster — Live headcount and donor roster for camp organizers
campsRouter.get('/:id/roster', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const campId = String(req.params.id);

    if (pool && isUuid(campId)) {
      try {
        const result = await pool.query(
          `SELECT 
             id,
             donor_name AS "donorName",
             donor_phone AS "donorPhone",
             blood_group AS "bloodGroup",
             slot_time AS "slotTime",
             pass_code AS "passCode",
             status,
             created_at AS "createdAt"
           FROM camp_registrations
           WHERE camp_id = $1
           ORDER BY created_at ASC;`,
          [campId]
        );

        if (result.rows.length > 0) {
          const breakdown: Record<string, number> = {};
          result.rows.forEach(r => {
            breakdown[r.bloodGroup] = (breakdown[r.bloodGroup] || 0) + 1;
          });

          res.json({
            success: true,
            data: {
              campId,
              totalRegistered: result.rows.length,
              bloodGroupBreakdown: breakdown,
              roster: result.rows,
            },
          });
          return;
        }
      } catch (err: any) {
        console.warn('⚠️ DB roster query error, checking fallback:', err.message);
      }
    }

    const roster = memoryRegistrations[campId] || [
      {
        id: 'reg_demo_1',
        donorName: 'Dr. Sana Akhtar',
        donorPhone: '+92 300 1234567',
        bloodGroup: 'O-',
        slotTime: '10:00 - 12:00 PM',
        status: 'registered',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'reg_demo_2',
        donorName: 'Kamran Yousaf',
        donorPhone: '+92 301 9876543',
        bloodGroup: 'B+',
        slotTime: '10:00 - 12:00 PM',
        status: 'registered',
        createdAt: new Date().toISOString(),
      },
    ];

    const breakdown: Record<string, number> = {};
    roster.forEach(r => {
      breakdown[r.bloodGroup] = (breakdown[r.bloodGroup] || 0) + 1;
    });

    res.json({
      success: true,
      data: {
        campId,
        totalRegistered: roster.length,
        bloodGroupBreakdown: breakdown,
        roster,
      },
    });
  } catch (error) {
    next(error);
  }
});
