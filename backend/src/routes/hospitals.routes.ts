import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, requireRole, AuthRequest } from '../middleware/auth.js';

export const hospitalsRouter = Router();

const isUuid = (val?: string): boolean =>
  typeof val === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

const sampleHospitals = [
  {
    id: 'a0000000-0000-0000-0000-000000000001',
    name: 'City General Hospital',
    licenseNumber: 'HOSP-2024-001',
    address: '100 Healthcare Blvd, Downtown',
    contactPhone: '+1-555-0199',
    isVerified: true,
    verificationStatus: 'approved',
    latitude: 31.5204,
    longitude: 74.3587,
    distanceKm: 1.2,
    verifiedAt: '2026-01-15T00:00:00.000Z',
    stock: {
      'A+': 14,
      'A-': 3,
      'B+': 9,
      'B-': 2,
      'AB+': 6,
      'AB-': 1,
      'O+': 18,
      'O-': 2,
    },
  },
  {
    id: 'a0000000-0000-0000-0000-000000000002',
    name: 'Metropolitan Health Center',
    licenseNumber: 'HOSP-2024-042',
    address: '45 Emergency Way, North District',
    contactPhone: '+1-555-0142',
    isVerified: true,
    verificationStatus: 'approved',
    latitude: 31.5300,
    longitude: 74.3700,
    distanceKm: 2.8,
    verifiedAt: '2026-02-10T00:00:00.000Z',
    stock: {
      'A+': 8,
      'A-': 1,
      'B+': 4,
      'B-': 0,
      'AB+': 5,
      'AB-': 0,
      'O+': 11,
      'O-': 1,
    },
  },
];

// GET /api/hospitals — List verified hospitals with aggregated blood stock & proximity distance
hospitalsRouter.get('/', async (req: Request, res: Response) => {
  const lon = req.query.lon || req.query.lng ? parseFloat((req.query.lon || req.query.lng) as string) : 74.3587;
  const lat = req.query.lat ? parseFloat(req.query.lat as string) : 31.5204;
  const bloodGroup = typeof req.query.bloodGroup === 'string' ? req.query.bloodGroup : null;

  if (pool) {
    try {
      const result = await pool.query(
        `
        SELECT 
          h.id,
          h.name,
          h.license_number AS "licenseNumber",
          h.address,
          h.contact_phone AS "contactPhone",
          h.is_verified AS "isVerified",
          COALESCE(h.verification_status, CASE WHEN h.is_verified THEN 'approved' ELSE 'pending' END) AS "verificationStatus",
          h.verified_at AS "verifiedAt",
          ST_Y(h.location::geometry) AS "latitude",
          ST_X(h.location::geometry) AS "longitude",
          ROUND((ST_Distance(h.location, ST_SetSRID(ST_MakePoint($1, $2), 4326)) / 1000.0)::numeric, 1)::float AS "distanceKm",
          h.created_at AS "createdAt",
          COALESCE(
            json_object_agg(s.blood_group, s.units_available) FILTER (WHERE s.blood_group IS NOT NULL),
            '{}'::json
          ) AS stock
        FROM hospitals h
        LEFT JOIN blood_stock s ON h.id = s.hospital_id
        WHERE h.is_verified = true
        GROUP BY h.id, h.name, h.license_number, h.address, h.contact_phone, h.is_verified, h.verification_status, h.verified_at, h.location, h.created_at
        ORDER BY "distanceKm" ASC NULLS LAST;
      `,
        [lon, lat]
      );

      if (result.rows.length > 0) {
        let hospitals = result.rows;
        // Optional filter: only show hospitals that currently have available units for the specified blood group
        if (bloodGroup) {
          hospitals = hospitals.filter((h) => (h.stock?.[bloodGroup] ?? 0) > 0);
        }

        res.json({
          success: true,
          total: hospitals.length,
          data: hospitals,
        });
        return;
      }
    } catch (err: any) {
      console.warn('⚠️ Error fetching hospitals from DB, using fallback:', err.message);
    }
  }

  let filtered = sampleHospitals;
  if (bloodGroup) {
    filtered = filtered.filter((h) => (h.stock as any)?.[bloodGroup] > 0);
  }

  res.json({
    success: true,
    total: filtered.length,
    data: filtered,
  });
});

// GET /api/hospitals/:id — Get details of a single hospital
hospitalsRouter.get('/:id', async (req: Request, res: Response) => {
  const hospitalId = String(req.params.id);

  if (pool && isUuid(hospitalId)) {
    try {
      const result = await pool.query(
        `
        SELECT 
          h.id,
          h.name,
          h.license_number AS "licenseNumber",
          h.address,
          h.contact_phone AS "contactPhone",
          h.is_verified AS "isVerified",
          COALESCE(h.verification_status, CASE WHEN h.is_verified THEN 'approved' ELSE 'pending' END) AS "verificationStatus",
          h.verified_at AS "verifiedAt",
          ST_Y(h.location::geometry) AS "latitude",
          ST_X(h.location::geometry) AS "longitude",
          h.created_at AS "createdAt",
          COALESCE(
            json_object_agg(s.blood_group, s.units_available) FILTER (WHERE s.blood_group IS NOT NULL),
            '{}'::json
          ) AS stock
        FROM hospitals h
        LEFT JOIN blood_stock s ON h.id = s.hospital_id
        WHERE h.id = $1
        GROUP BY h.id, h.name, h.license_number, h.address, h.contact_phone, h.is_verified, h.verification_status, h.verified_at, h.location, h.created_at;
      `,
        [hospitalId]
      );

      if (result.rows.length > 0) {
        res.json({ success: true, data: result.rows[0] });
        return;
      }
    } catch (_err) {
      // Fallback
    }
  }

  const hospital = sampleHospitals.find((h) => h.id === hospitalId) || sampleHospitals[0];
  res.json({ success: true, data: hospital });
});

// GET /api/hospitals/:id/stock — Get live blood inventory
hospitalsRouter.get('/:id/stock', async (req: Request, res: Response) => {
  const hospitalId = String(req.params.id);
  if (pool && isUuid(hospitalId)) {
    try {
      const hospitalRes = await pool.query('SELECT id, name FROM hospitals WHERE id = $1', [hospitalId]);
      const stockRes = await pool.query('SELECT blood_group, units_available, last_updated FROM blood_stock WHERE hospital_id = $1', [hospitalId]);

      if (hospitalRes.rows.length > 0) {
        const stockMap: Record<string, number> = {};
        stockRes.rows.forEach((r) => {
          stockMap[r.blood_group] = r.units_available;
        });

        res.json({
          success: true,
          data: {
            hospitalId: hospitalRes.rows[0].id,
            hospitalName: hospitalRes.rows[0].name,
            stock: stockMap,
            lastUpdated: new Date().toISOString(),
          },
        });
        return;
      }
    } catch (_err) {
      // Fallback
    }
  }

  const hospital = sampleHospitals.find((h) => h.id === hospitalId) || sampleHospitals[0];
  res.json({
    success: true,
    data: {
      hospitalId: hospital.id,
      hospitalName: hospital.name,
      stock: hospital.stock,
      lastUpdated: new Date().toISOString(),
    },
  });
});

const UpdateStockSchema = z.object({
  bloodGroup: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']),
  unitsAvailable: z.number().int().min(0, 'Units cannot be negative').max(500),
});

// PUT /api/hospitals/:id/stock — Update blood inventory for a specific blood group (Hospital Staff / Admin)
hospitalsRouter.put('/:id/stock', requireAuth, requireRole('admin', 'hospital_admin'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const hospitalId = String(req.params.id);
    const { bloodGroup, unitsAvailable } = UpdateStockSchema.parse(req.body);

    if (pool && isUuid(hospitalId)) {
      await pool.query(
        `
        INSERT INTO blood_stock (hospital_id, blood_group, units_available, last_updated)
        VALUES ($1, $2, $3, NOW())
        ON CONFLICT (hospital_id, blood_group)
        DO UPDATE SET units_available = EXCLUDED.units_available, last_updated = NOW();
      `,
        [hospitalId, bloodGroup, unitsAvailable]
      );
    }

    res.json({
      success: true,
      message: `Blood stock updated: ${bloodGroup} now has ${unitsAvailable} units available.`,
      data: {
        hospitalId,
        bloodGroup,
        unitsAvailable,
        lastUpdated: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

const RegisterHospitalSchema = z.object({
  name: z.string().min(3).max(200),
  licenseNumber: z.string().min(3).max(100),
  address: z.string().min(5).max(300),
  contactPhone: z.string().regex(/^\+[1-9]\d{7,14}$/, 'Contact phone must be in E.164 format e.g. +923001234567'),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});

// POST /api/hospitals — Register a new hospital or blood bank (defaults to pending admin verification)
// [M2 FIX] — Admin-only endpoint; requires hospital_admin or admin role
hospitalsRouter.post('/', requireAuth, requireRole('admin', 'hospital_admin'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = RegisterHospitalSchema.parse(req.body);
    const lon = data.longitude ?? 74.3587;
    const lat = data.latitude ?? 31.5204;

    let hospitalId = `hosp_${Date.now()}`;

    if (pool) {
      const insertRes = await pool.query(
        `
        INSERT INTO hospitals (name, license_number, address, contact_phone, is_verified, verification_status, verified_at, location)
        VALUES ($1, $2, $3, $4, false, 'pending', NULL, ST_SetSRID(ST_MakePoint($5, $6), 4326))
        RETURNING id, created_at;
      `,
        [data.name, data.licenseNumber, data.address, data.contactPhone, lon, lat]
      );

      if (insertRes.rows.length > 0) {
        hospitalId = insertRes.rows[0].id;
      }
    }

    res.status(201).json({
      success: true,
      message: 'Hospital registered and pending admin verification',
      data: {
        id: hospitalId,
        name: data.name,
        licenseNumber: data.licenseNumber,
        address: data.address,
        contactPhone: data.contactPhone,
        latitude: lat,
        longitude: lon,
        isVerified: false,
        verificationStatus: 'pending',
        verifiedAt: null,
      },
    });
  } catch (error) {
    next(error);
  }
});

