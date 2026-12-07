import { Router, Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { pool } from '../db/pool.js';

export const certificatesRouter = Router();

// In-memory fallback certificate registry
export const memoryCertificates: Record<string, {
  id: string;
  hash: string;
  requestId: string;
  donorId: string;
  donorName: string;
  bloodGroup: string;
  hospitalName: string;
  units: number;
  donationDate: string;
  livesSavedEstimate: number;
  verificationUrl: string;
  socialShareText: string;
}> = {
  'A9F241BC89DE1204': {
    id: 'cert_demo_001',
    hash: 'A9F241BC89DE1204',
    requestId: 'req_001',
    donorId: 'b0000000-0000-0000-0000-000000000001',
    donorName: 'Ahmad Khan',
    bloodGroup: 'B+',
    hospitalName: 'Mayo Hospital Emergency Department',
    units: 1,
    donationDate: new Date().toISOString().split('T')[0],
    livesSavedEstimate: 3,
    verificationUrl: 'https://lifelink.app/verify/A9F241BC89DE1204',
    socialShareText: 'I just donated blood to save a life at Mayo Hospital Emergency Department via LifeLink! 🩸 #LifeSaver #LifeLinkHero',
  },
};

/**
 * Generate a new digital certificate for a confirmed donation
 */
export function generateCertificateRecord(params: {
  requestId: string;
  donorId: string;
  donorName?: string;
  bloodGroup?: string;
  hospitalName?: string;
  units?: number;
}) {
  const hash = crypto
    .createHash('sha256')
    .update(`${params.requestId}:${params.donorId}:${Date.now()}`)
    .digest('hex')
    .slice(0, 16)
    .toUpperCase();

  const record = {
    id: `cert_${Date.now()}`,
    hash,
    requestId: params.requestId,
    donorId: params.donorId,
    donorName: params.donorName || 'Verified LifeSaver',
    bloodGroup: params.bloodGroup || 'O+',
    hospitalName: params.hospitalName || 'Mayo Emergency Center',
    units: params.units || 1,
    donationDate: new Date().toISOString().split('T')[0],
    livesSavedEstimate: (params.units || 1) * 3,
    verificationUrl: `https://lifelink.app/verify/${hash}`,
    socialShareText: `I just donated blood to save a life at ${params.hospitalName || 'the regional emergency hospital'} via LifeLink! 🩸 #LifeSaver #LifeLinkHero`,
  };

  memoryCertificates[hash] = record;
  return record;
}

// GET /api/certificates/:hash — Public digital verification of donor certificate
certificatesRouter.get('/:hash', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const hash = String(req.params.hash).toUpperCase();

    if (pool) {
      try {
        const result = await pool.query(
          `SELECT 
             id,
             hash,
             request_id AS "requestId",
             donor_id AS "donorId",
             donor_name AS "donorName",
             blood_group AS "bloodGroup",
             hospital_name AS "hospitalName",
             units,
             donation_date AS "donationDate"
           FROM certificates
           WHERE hash = $1;`,
          [hash]
        );

        if (result.rows.length > 0) {
          const row = result.rows[0];
          const livesSaved = (row.units || 1) * 3;
          res.json({
            success: true,
            data: {
              ...row,
              donationDate: new Date(row.donationDate).toISOString().split('T')[0],
              livesSavedEstimate: livesSaved,
              status: 'VERIFIED_OFFICIAL_TRANSFUSION',
              verificationUrl: `https://lifelink.app/verify/${hash}`,
              socialShareText: `I just donated blood to save a life at ${row.hospitalName} via LifeLink! 🩸 #LifeSaver #LifeLinkHero`,
            },
          });
          return;
        }
      } catch (err: any) {
        console.warn('⚠️ DB certificate lookup error, using memory registry:', err.message);
      }
    }

    if (memoryCertificates[hash]) {
      res.json({
        success: true,
        data: {
          ...memoryCertificates[hash],
          status: 'VERIFIED_OFFICIAL_TRANSFUSION',
        },
      });
      return;
    }

    res.status(404).json({
      success: false,
      message: 'Certificate not found or verification hash invalid.',
    });
  } catch (err) {
    next(err);
  }
});
