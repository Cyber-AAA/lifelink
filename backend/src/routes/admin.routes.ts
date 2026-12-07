import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, requireRole, AuthRequest, memoryBannedUserIds } from '../middleware/auth.js';

export const adminRouter = Router();

// All /api/admin/* routes strictly require an authenticated user with DB-verified 'admin' role
adminRouter.use(requireAuth, requireRole('admin'));

const isUuid = (val?: string): boolean =>
  typeof val === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

// In-memory fallback stores for offline dev/testing when DATABASE_URL is not configured
const memoryUsers = [
  {
    id: 'usr_demo_1',
    name: 'Sarah Jenkins',
    email: 'sarah.jenkins@example.com',
    role: 'requester',
    bloodGroup: 'B+',
    isBanned: false,
  },
  {
    id: 'usr_demo_2',
    name: 'Alex Rivera',
    email: 'alex.rivera@example.com',
    role: 'donor',
    bloodGroup: 'O-',
    isBanned: false,
  },
  {
    id: 'usr_demo_3',
    name: 'Mei Tanaka',
    email: 'mei.tanaka@example.com',
    role: 'hospital_admin',
    bloodGroup: 'A+',
    isBanned: false,
  },
  {
    id: 'usr_demo_4',
    name: 'Omar Haddad',
    email: 'omar.haddad@example.com',
    role: 'donor',
    bloodGroup: 'AB-',
    isBanned: true,
  },
];

const memoryHospitals = [
  {
    id: 'hosp_pending_1',
    name: 'Riverside Community Hospital',
    licenseNumber: 'HOSP-2026-014',
    address: '42 River Road, North District',
    contactPhone: '+1-555-0142',
    verificationStatus: 'pending' as 'pending' | 'approved' | 'rejected',
    isVerified: false,
    verifiedAt: null as string | null,
    submittedAt: '2026-11-02T09:15:00.000Z',
  },
  {
    id: 'hosp_pending_2',
    name: 'Greenfield Medical Center',
    licenseNumber: 'HOSP-2026-027',
    address: '7 Meadow Lane, Greenfield',
    contactPhone: '+1-555-0177',
    verificationStatus: 'pending' as 'pending' | 'approved' | 'rejected',
    isVerified: false,
    verifiedAt: null as string | null,
    submittedAt: '2026-11-08T14:40:00.000Z',
  },
];

const memoryFraudFlags = [
  {
    id: 'ff_001',
    rule: 'multiple_accounts_same_phone',
    severity: 'high' as const,
    subject: 'usr_demo_4',
    detail: 'Two accounts registered with the same phone number',
    flaggedAt: '2026-12-03T09:00:00.000Z',
    dismissed: false,
  },
  {
    id: 'ff_002',
    rule: 'unverified_hospital_request',
    severity: 'medium' as const,
    subject: 'hosp_pending_2',
    detail: 'Greenfield Medical Center posted a request before verification.',
    flaggedAt: '2026-12-04T11:20:00.000Z',
    dismissed: false,
  },
];

// ============================================================================
// 1. USERS MANAGEMENT
// ============================================================================

// GET /api/admin/users — List users for admin moderation
adminRouter.get('/users', async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (pool) {
      const result = await pool.query(`
        SELECT
          id,
          name,
          email,
          phone,
          role,
          blood_group AS "bloodGroup",
          COALESCE(is_banned, false) AS "isBanned",
          is_verified AS "isVerified",
          created_at AS "createdAt"
        FROM users
        ORDER BY created_at DESC
        LIMIT 200;
      `);

      res.json({
        success: true,
        message: 'Users retrieved',
        total: result.rows.length,
        data: result.rows,
      });
      return;
    }

    res.json({
      success: true,
      message: 'Users retrieved',
      total: memoryUsers.length,
      data: memoryUsers,
    });
  } catch (error) {
    next(error);
  }
});

const BanUserSchema = z.object({
  isBanned: z.boolean(),
});

// PUT /api/admin/users/:id/ban — Ban or unban a user
adminRouter.put('/users/:id/ban', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = String(req.params.id);
    const { isBanned } = BanUserSchema.parse(req.body);

    if (userId === req.user!.id && isBanned) {
      res.status(400).json({
        success: false,
        message: 'Administrators cannot ban their own account.',
      });
      return;
    }

    if (pool) {
      if (!isUuid(userId)) {
        res.status(400).json({ success: false, message: 'Invalid user ID format.' });
        return;
      }

      const result = await pool.query(
        `
        UPDATE users
        SET is_banned = $1,
            updated_at = NOW()
        WHERE id = $2
        RETURNING id, COALESCE(is_banned, false) AS "isBanned";
      `,
        [isBanned, userId]
      );

      if (result.rows.length === 0) {
        res.status(404).json({ success: false, message: 'User not found.' });
        return;
      }

      res.json({
        success: true,
        message: isBanned ? 'User banned' : 'User unbanned',
        data: result.rows[0],
      });
      return;
    }

    const user = memoryUsers.find((u) => u.id === userId);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    user.isBanned = isBanned;
    if (isBanned) {
      memoryBannedUserIds.add(userId);
    } else {
      memoryBannedUserIds.delete(userId);
    }

    res.json({
      success: true,
      message: isBanned ? 'User banned' : 'User unbanned',
      data: {
        id: user.id,
        isBanned: user.isBanned,
      },
    });
  } catch (error) {
    next(error);
  }
});

// ============================================================================
// 2. HOSPITAL VERIFICATION
// ============================================================================

const HospitalStatusQuerySchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected', 'all']).optional().default('pending'),
});

// GET /api/admin/hospitals/pending — List hospitals awaiting verification (or filter by ?status=)
adminRouter.get('/hospitals/pending', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const rawStatus = typeof req.query.status === 'string' && req.query.status.trim() !== '' ? req.query.status.trim() : undefined;
    const { status } = HospitalStatusQuerySchema.parse({ status: rawStatus });

    if (pool) {
      const whereClause =
        status === 'all'
          ? ''
          : `WHERE COALESCE(verification_status, CASE WHEN is_verified THEN 'approved' ELSE 'pending' END) = $1`;
      const params = status === 'all' ? [] : [status];

      const result = await pool.query(
        `
        SELECT
          id,
          name,
          license_number AS "licenseNumber",
          address,
          contact_phone AS "contactPhone",
          COALESCE(verification_status, CASE WHEN is_verified THEN 'approved' ELSE 'pending' END) AS "verificationStatus",
          is_verified AS "isVerified",
          verified_at AS "verifiedAt",
          created_at AS "submittedAt",
          created_at AS "createdAt"
        FROM hospitals
        ${whereClause}
        ORDER BY created_at DESC;
      `,
        params
      );

      res.json({
        success: true,
        message: 'Pending hospitals retrieved',
        total: result.rows.length,
        data: result.rows,
      });
      return;
    }

    const filtered = status === 'all' ? memoryHospitals : memoryHospitals.filter((h) => h.verificationStatus === status);

    res.json({
      success: true,
      message: 'Pending hospitals retrieved',
      total: filtered.length,
      data: filtered,
    });
  } catch (error) {
    next(error);
  }
});

const VerifyHospitalSchema = z.object({
  status: z.enum(['approved', 'rejected']),
});

// PUT /api/admin/hospitals/:id/verify — Approve or reject hospital verification
adminRouter.put('/hospitals/:id/verify', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const hospitalId = String(req.params.id);
    const { status } = VerifyHospitalSchema.parse(req.body);
    const isVerified = status === 'approved';

    if (pool) {
      if (!isUuid(hospitalId)) {
        res.status(400).json({ success: false, message: 'Invalid hospital ID format.' });
        return;
      }

      const result = await pool.query(
        `
        UPDATE hospitals
        SET verification_status = $1,
            is_verified = $2,
            verified_at = CASE WHEN $1 = 'approved' THEN NOW() ELSE NULL END
        WHERE id = $3
        RETURNING
          id,
          verification_status AS "verificationStatus",
          is_verified AS "isVerified",
          verified_at AS "verifiedAt";
      `,
        [status, isVerified, hospitalId]
      );

      if (result.rows.length === 0) {
        res.status(404).json({ success: false, message: 'Hospital not found.' });
        return;
      }

      res.json({
        success: true,
        message: 'Hospital verification status updated',
        data: result.rows[0],
      });
      return;
    }

    const hospital = memoryHospitals.find((h) => h.id === hospitalId);
    if (!hospital) {
      res.status(404).json({ success: false, message: 'Hospital not found.' });
      return;
    }

    hospital.verificationStatus = status;
    hospital.isVerified = isVerified;
    hospital.verifiedAt = isVerified ? new Date().toISOString() : null;

    res.json({
      success: true,
      message: 'Hospital verification status updated',
      data: {
        id: hospital.id,
        verificationStatus: hospital.verificationStatus,
        isVerified: hospital.isVerified,
        verifiedAt: hospital.verifiedAt,
      },
    });
  } catch (error) {
    next(error);
  }
});

// ============================================================================
// 3. FRAUD FLAGS MODERATION
// ============================================================================

// GET /api/admin/fraud-flags — List active (undismissed) fraud flags
adminRouter.get('/fraud-flags', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const includeDismissed = req.query.includeDismissed === 'true';

    if (pool) {
      const whereClause = includeDismissed ? '' : 'WHERE dismissed = false';
      const result = await pool.query(`
        SELECT
          id,
          rule,
          severity,
          subject,
          detail,
          flagged_at AS "flaggedAt",
          dismissed
        FROM fraud_flags
        ${whereClause}
        ORDER BY flagged_at DESC
        LIMIT 200;
      `);

      res.json({
        success: true,
        message: 'Fraud flags retrieved',
        total: result.rows.length,
        data: result.rows,
      });
      return;
    }

    const filtered = includeDismissed ? memoryFraudFlags : memoryFraudFlags.filter((f) => !f.dismissed);

    res.json({
      success: true,
      message: 'Fraud flags retrieved',
      total: filtered.length,
      data: filtered,
    });
  } catch (error) {
    next(error);
  }
});

// PUT /api/admin/fraud-flags/:id/dismiss — Dismiss a fraud flag
adminRouter.put('/fraud-flags/:id/dismiss', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const flagId = String(req.params.id);

    if (pool) {
      if (!isUuid(flagId)) {
        res.status(400).json({ success: false, message: 'Invalid fraud flag ID format.' });
        return;
      }

      const result = await pool.query(
        `
        UPDATE fraud_flags
        SET dismissed = true
        WHERE id = $1
        RETURNING id, dismissed;
      `,
        [flagId]
      );

      if (result.rows.length === 0) {
        res.status(404).json({ success: false, message: 'Fraud flag not found.' });
        return;
      }

      res.json({
        success: true,
        message: 'Fraud flag dismissed',
        data: result.rows[0],
      });
      return;
    }

    const flag = memoryFraudFlags.find((f) => f.id === flagId);
    if (!flag) {
      res.status(404).json({ success: false, message: 'Fraud flag not found.' });
      return;
    }

    flag.dismissed = true;

    res.json({
      success: true,
      message: 'Fraud flag dismissed',
      data: {
        id: flag.id,
        dismissed: true,
      },
    });
  } catch (error) {
    next(error);
  }
});
