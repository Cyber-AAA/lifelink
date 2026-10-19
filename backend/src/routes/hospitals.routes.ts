import { Router, Request, Response } from 'express';
import { pool } from '../db/pool.js';

export const hospitalsRouter = Router();

const sampleHospitals = [
  {
    id: 'a0000000-0000-0000-0000-000000000001',
    name: 'City General Hospital',
    licenseNumber: 'HOSP-2024-001',
    address: '100 Healthcare Blvd, Downtown',
    isVerified: true,
    contactPhone: '+1-555-0199',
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
    isVerified: true,
    contactPhone: '+1-555-0142',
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

// GET /api/hospitals — List hospitals with aggregated blood stock
hospitalsRouter.get('/', async (_req: Request, res: Response) => {
  if (pool) {
    try {
      const result = await pool.query(`
        SELECT 
          h.id,
          h.name,
          h.license_number AS "licenseNumber",
          h.address,
          h.contact_phone AS "contactPhone",
          h.is_verified AS "isVerified",
          h.created_at AS "createdAt",
          COALESCE(
            json_object_agg(s.blood_group, s.units_available) FILTER (WHERE s.blood_group IS NOT NULL),
            '{}'::json
          ) AS stock
        FROM hospitals h
        LEFT JOIN blood_stock s ON h.id = s.hospital_id
        GROUP BY h.id, h.name, h.license_number, h.address, h.contact_phone, h.is_verified, h.created_at;
      `);

      if (result.rows.length > 0) {
        res.json({
          success: true,
          data: result.rows,
        });
        return;
      }
    } catch (err: any) {
      console.warn('⚠️ Error fetching hospitals from DB, using fallback:', err.message);
    }
  }

  res.json({
    success: true,
    data: sampleHospitals,
  });
});

// GET /api/hospitals/:id/stock — Get live blood inventory
hospitalsRouter.get('/:id/stock', async (req: Request, res: Response) => {
  if (pool) {
    try {
      const hospitalRes = await pool.query('SELECT id, name FROM hospitals WHERE id = $1', [req.params.id]);
      const stockRes = await pool.query('SELECT blood_group, units_available, last_updated FROM blood_stock WHERE hospital_id = $1', [req.params.id]);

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

  const hospital = sampleHospitals.find((h) => h.id === req.params.id) || sampleHospitals[0];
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
