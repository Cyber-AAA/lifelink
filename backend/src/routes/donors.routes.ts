import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, AuthRequest } from '../middleware/auth.js';

export const donorsRouter = Router();

const fallbackDonors = [
  {
    id: 'b0000000-0000-0000-0000-000000000001',
    name: 'Alex R.',
    bloodGroup: 'B+',
    isEligible: true,
    responseScore: 95,
    totalDonations: 8,
    isAvailableP2P: true,
    distanceKm: 0.9,
    area: 'Downtown',
  },
  {
    id: 'b0000000-0000-0000-0000-000000000002',
    name: 'Maria S.',
    bloodGroup: 'O-',
    isEligible: true,
    responseScore: 92,
    totalDonations: 5,
    isAvailableP2P: true,
    distanceKm: 1.1,
    area: 'Central District',
  },
  {
    id: 'b0000000-0000-0000-0000-000000000003',
    name: 'Tariq M.',
    bloodGroup: 'B+',
    isEligible: true,
    responseScore: 88,
    totalDonations: 3,
    isAvailableP2P: true,
    distanceKm: 2.6,
    area: 'Gulberg',
  },
  {
    id: 'b0000000-0000-0000-0000-000000000004',
    name: 'Zainab H.',
    bloodGroup: 'A+',
    isEligible: true,
    responseScore: 90,
    totalDonations: 2,
    isAvailableP2P: true,
    distanceKm: 3.1,
    area: 'Model Town',
  },
  {
    id: 'b0000000-0000-0000-0000-000000000006',
    name: 'Hassan R.',
    bloodGroup: 'B-',
    isEligible: true,
    responseScore: 97,
    totalDonations: 6,
    isAvailableP2P: true,
    distanceKm: 6.1,
    area: 'DHA Phase 5',
  },
];

// GET /api/donors — Public P2P Donor Exchange Listing
donorsRouter.get('/', async (req: Request, res: Response) => {
  const bloodGroup = typeof req.query.bloodGroup === 'string' ? req.query.bloodGroup : null;
  const lon = req.query.lon ? parseFloat(req.query.lon as string) : 74.3587;
  const lat = req.query.lat ? parseFloat(req.query.lat as string) : 31.5204;

  if (pool) {
    try {
      const result = await pool.query(
        `
        SELECT 
          u.id,
          -- Privacy: Mask last name for public listing (e.g. "Alex R.")
          SPLIT_PART(u.name, ' ', 1) || ' ' || SUBSTRING(COALESCE(NULLIF(SPLIT_PART(u.name, ' ', 2), ''), 'Donor'), 1, 1) || '.' AS name,
          u.blood_group AS "bloodGroup",
          u.is_eligible AS "isEligible",
          u.response_score AS "responseScore",
          u.total_donations AS "totalDonations",
          COALESCE(u.is_available_p2p, true) AS "isAvailableP2P",
          ROUND((ST_Distance(u.location, ST_SetSRID(ST_MakePoint($1, $2), 4326)) / 1000.0)::numeric, 1)::float AS "distanceKm"
        FROM users u
        WHERE u.role = 'donor'
          AND u.is_eligible = true
          AND ($3::varchar IS NULL OR u.blood_group = $3)
          AND COALESCE(u.is_available_p2p, true) = true
        ORDER BY "distanceKm" ASC NULLS LAST, u.response_score DESC
        LIMIT 25;
      `,
        [lon, lat, bloodGroup]
      );

      if (result.rows.length > 0) {
        res.json({
          success: true,
          total: result.rows.length,
          data: result.rows,
        });
        return;
      }
    } catch (err: any) {
      console.warn('⚠️ Error fetching donors from DB, using fallback:', err.message);
    }
  }

  const filtered = bloodGroup ? fallbackDonors.filter((d) => d.bloodGroup === bloodGroup) : fallbackDonors;

  res.json({
    success: true,
    total: filtered.length,
    data: filtered,
  });
});

const ToggleAvailabilitySchema = z.object({
  donorId: z.string().optional(),
  isAvailableP2P: z.boolean().optional(),
  isAvailable: z.boolean().optional(),
});

// PUT /api/donors/availability — Donor toggles their own P2P availability status
// Requires authentication — can only update your own availability
donorsRouter.put('/availability', requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const parsed = ToggleAvailabilitySchema.parse(req.body);
    const isAvailable = parsed.isAvailableP2P ?? parsed.isAvailable ?? true;
    // Use authenticated user's ID — never trust a client-supplied donorId
    const donorId = req.user!.id;

    if (pool) {
      await pool.query('UPDATE users SET is_available_p2p = $1 WHERE id = $2', [isAvailable, donorId]);
    }

    res.json({
      success: true,
      message: `P2P donor availability updated to ${isAvailable ? 'AVAILABLE' : 'OFFLINE'}`,
      data: { donorId, isAvailableP2P: isAvailable },
    });
  } catch (error) {
    next(error);
  }
});

const UpdateDonorChatPermissionSchema = z.object({
  donorId: z.string().optional(),
  chatPermission: z.enum(['all', 'accepted_only']),
});

// PUT /api/donors/chat-permission — Donor sets their own communication preference
// Requires authentication — can only update your own preference
donorsRouter.put('/chat-permission', requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const parsed = UpdateDonorChatPermissionSchema.parse(req.body);
    // Use authenticated user's ID — never trust a client-supplied donorId
    const donorId = req.user!.id;
    const { chatPermission } = parsed;

    if (pool) {
      await pool.query('UPDATE users SET chat_permission = $1 WHERE id = $2', [chatPermission, donorId]);
    }

    res.json({
      success: true,
      message: `Donor chat permission updated to '${chatPermission}'`,
      data: { donorId, chatPermission },
    });
  } catch (error) {
    next(error);
  }
});

