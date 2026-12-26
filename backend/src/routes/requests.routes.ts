import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { dbMatchingEngine } from '../services/dbMatchingEngine.js';
import { pool } from '../db/pool.js';
import { localStore, saveLocalStore } from '../db/localStore.js';
import { BloodGroup } from '../services/matchingEngine.js';
import { socketService } from '../services/socketService.js';
import { notificationService } from '../services/notificationService.js';
import { generateCertificateRecord } from './certificates.routes.js';
import { requireAuth, AuthRequest } from '../middleware/auth.js';
import rateLimit from 'express-rate-limit';

export const requestsRouter = Router();

const isUuid = (val?: string): boolean =>
  typeof val === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

// [C2] Strict rate limit for the SOS beacon — max 3 per hour per authenticated user IP
const sosRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3,
  keyGenerator: (req) => (req as AuthRequest).user?.id || req.ip || 'anon',
  message: { success: false, message: 'SOS beacon limit reached (3/hour). Please contact emergency services directly.' },
  standardHeaders: true,
  legacyHeaders: false,
  validate: { keyGeneratorIpFallback: false },
});

const SosRequestSchema = z.object({
  bloodGroup: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']),
  unitsNeeded: z.number().int().min(1).max(10).default(2),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  locationName: z.string().optional().default('Emergency GPS Location'),
});

const CreateRequestSchema = z.object({
  hospitalId: z.string().uuid('Invalid hospital ID format').optional(),
  locationName: z.string().min(2).max(200, 'Location name too long').optional(),
  bloodGroup: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']),
  unitsNeeded: z.number().int().positive().max(10),
  urgency: z.enum(['critical', 'urgent', 'normal']),
  patientName: z.string().min(2).max(100, 'Patient name too long'),
  notes: z.string().max(500, 'Notes too long — max 500 characters').optional(),
  chatPermission: z.enum(['all', 'accepted_only']).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  latitude: z.number().min(-90).max(90).optional(),
});

const ConfirmDonationSchema = z.object({
  qrCode: z.string().min(5, 'QR confirmation code required'),
  hospitalId: z.string().optional(),
});

// Persistent local fallback stores (survives server restarts when DB is offline)
const sampleRequests = localStore.requests;
export const memoryResponses: Record<string, any> = localStore.responses;
export const memoryRequestPermissions: Record<string, { requesterId: string; chatPermission: 'all' | 'accepted_only' }> =
  localStore.requestPermissions;

const RequestFilterSchema = z.object({
  status: z.enum(['open', 'matching', 'partially_fulfilled', 'fulfilled', 'expired', 'cancelled']).optional(),
  bloodGroup: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']).optional(),
});

// Normalize '+' decoded as space in unencoded URL query strings (e.g. ?bloodGroup=O+ -> "O ")
function normalizeBloodGroupQuery(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (/^(A|B|AB|O)$/.test(trimmed) && raw.endsWith(' ')) {
    return `${trimmed}+`;
  }
  return trimmed;
}

// GET /api/requests — List active blood requests (supports optional ?status= and ?bloodGroup= filters)
requestsRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawStatus = typeof req.query.status === 'string' && req.query.status.trim() !== '' ? req.query.status.trim() : undefined;
    const rawBloodGroup = normalizeBloodGroupQuery(req.query.bloodGroup);
    const { status: statusFilter, bloodGroup: bloodGroupFilter } = RequestFilterSchema.parse({
      status: rawStatus,
      bloodGroup: rawBloodGroup,
    });

    if (pool) {
      try {
        const conditions: string[] = [];
        const params: any[] = [];

        if (statusFilter) {
          params.push(statusFilter);
          conditions.push(`r.status = $${params.length}`);
        }
        if (bloodGroupFilter) {
          params.push(bloodGroupFilter);
          conditions.push(`r.blood_group = $${params.length}`);
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
        const result = await pool.query(
          `
          SELECT 
            r.id,
            r.requester_id AS "requesterId",
            r.hospital_id AS "hospitalId",
            h.name AS "hospitalName",
            r.location_name AS "locationName",
            r.blood_group AS "bloodGroup",
            r.units_needed AS "unitsNeeded",
            r.urgency,
            r.status,
            r.patient_name AS "patientName",
            r.notes,
            r.chat_permission AS "chatPermission",
            r.created_at AS "createdAt"
          FROM blood_requests r
          LEFT JOIN hospitals h ON r.hospital_id = h.id
          ${whereClause}
          ORDER BY r.created_at DESC
          LIMIT 100;
        `,
          params
        );

        if (result.rows.length > 0 || statusFilter || bloodGroupFilter) {
          res.json({
            success: true,
            data: result.rows,
            total: result.rows.length,
          });
          return;
        }
      } catch (err: any) {
        console.warn('⚠️ Error fetching requests from DB, using fallback:', err.message);
      }
    }

    const filtered = sampleRequests.filter((r) => {
      if (statusFilter && r.status !== statusFilter) return false;
      if (bloodGroupFilter && r.bloodGroup !== bloodGroupFilter) return false;
      return true;
    });

    res.json({
      success: true,
      data: filtered,
      total: filtered.length,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/requests/:id — Get details + real-time status
requestsRouter.get('/:id', async (req: Request, res: Response) => {
  const requestId = String(req.params.id);
  if (pool && isUuid(requestId)) {
    try {
      const result = await pool.query(
        `
        SELECT 
          r.id,
          r.requester_id AS "requesterId",
          r.hospital_id AS "hospitalId",
          h.name AS "hospitalName",
          r.location_name AS "locationName",
          r.blood_group AS "bloodGroup",
          r.units_needed AS "unitsNeeded",
          r.urgency,
          r.status,
          r.patient_name AS "patientName",
          r.notes,
          r.chat_permission AS "chatPermission",
          r.created_at AS "createdAt"
        FROM blood_requests r
        LEFT JOIN hospitals h ON r.hospital_id = h.id
        WHERE r.id = $1;
      `,
        [requestId]
      );

      if (result.rows.length > 0) {
        res.json({ success: true, data: result.rows[0] });
        return;
      }
    } catch (_err) {
      // Fallback
    }
  }

  const request = sampleRequests.find((r) => r.id === requestId);
  if (!request) {
    res.status(404).json({
      success: false,
      message: 'Blood request not found.',
    });
    return;
  }
  res.json({
    success: true,
    data: request,
  });
});

// POST /api/requests — Create emergency request, trigger PostGIS & dispatch notifications
// [C3 FIX] — Requires authentication; requesterId is taken from the verified JWT
requestsRouter.post('/', requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = CreateRequestSchema.parse(req.body);

    const lon = data.longitude ?? 74.3587; // Downtown hospital coordinate
    const lat = data.latitude ?? 31.5204;

    let requestId = `req_${Date.now()}`;
    let hospitalName = data.locationName || 'City Medical Facility';

    // Insert into PostgreSQL if connected
    if (pool) {
      try {
        if (data.hospitalId) {
          const hospRes = await pool.query('SELECT name FROM hospitals WHERE id = $1', [data.hospitalId]);
          if (hospRes.rows.length > 0) {
            hospitalName = hospRes.rows[0].name;
          }
        }

        const chatPermission = data.chatPermission || 'all';

        const insertRes = await pool.query(
          `
          INSERT INTO blood_requests (requester_id, hospital_id, location_name, blood_group, units_needed, urgency, patient_name, notes, chat_permission, location)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, ST_SetSRID(ST_MakePoint($10, $11), 4326))
          RETURNING id, created_at;
        `,
          [isUuid(req.user!.id) ? req.user!.id : null, data.hospitalId || null, data.locationName || hospitalName, data.bloodGroup, data.unitsNeeded, data.urgency, data.patientName, data.notes || '', chatPermission, lon, lat]
        );

        if (insertRes.rows.length > 0) {
          requestId = insertRes.rows[0].id;
        }
      } catch (err: any) {
        console.warn('⚠️ Could not insert into database, continuing with memory ID:', err.message);
      }
    }

    const newRequest = {
      id: requestId,
      requesterId: req.user!.id,  // [C3] Use verified identity — never trust client-supplied
      hospitalName,
      ...data,
      chatPermission: data.chatPermission || 'all',
      status: 'open' as const,
      createdAt: new Date().toISOString(),
    };

    memoryRequestPermissions[requestId] = {
      requesterId: req.user!.id,
      chatPermission: newRequest.chatPermission,
    };
    if (!sampleRequests.some((r) => r.id === requestId)) {
      sampleRequests.unshift(newRequest);
    }
    saveLocalStore();

    // 1. Run PostGIS proximity + multi-factor ranking
    const rankedMatches = await dbMatchingEngine.findAndRankDonors({
      bloodGroup: data.bloodGroup as BloodGroup,
      longitude: lon,
      latitude: lat,
      radiusMeters: 30000, // 30 km radius
    });

    // 2. Real-time WebSocket Alert Broadcast
    socketService.broadcastEmergencyAlert(newRequest, rankedMatches);

    // 3. Dispatch Push Notifications (FCM / Socket) to all matched donors
    await notificationService.dispatchToMatchedDonors(newRequest, rankedMatches);

    res.status(201).json({
      success: true,
      message: 'Blood request dispatched to PostGIS matching engine and donors notified in real-time',
      data: {
        request: newRequest,
        matchedDonorsCount: rankedMatches.length,
        topMatches: rankedMatches,
      },
    });
  } catch (error) {
    next(error);
  }
});


const UpdateChatPermissionSchema = z.object({
  chatPermission: z.enum(['all', 'accepted_only']),
});

// PATCH /api/requests/:id/chat-permission — Toggle chat permission ('all' or 'accepted_only')
// [H3 FIX] — Requires authentication AND ownership of the blood request
requestsRouter.patch('/:id/chat-permission', requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const requestId = String(req.params.id);
    const { chatPermission } = UpdateChatPermissionSchema.parse(req.body);
    const callerId = req.user!.id;

    // Ownership guard: only the requester (or admin) may change their own request
    if (pool && isUuid(requestId)) {
      try {
        const ownerRes = await pool.query(
          'SELECT requester_id FROM blood_requests WHERE id = $1',
          [requestId]
        );
        if (ownerRes.rows.length > 0) {
          const ownerId = ownerRes.rows[0].requester_id;
          if (ownerId && ownerId !== callerId && req.user!.role !== 'admin') {
            res.status(403).json({
              success: false,
              message: 'Forbidden: You can only update chat permissions for your own blood requests.',
            });
            return;
          }
        }
        await pool.query('UPDATE blood_requests SET chat_permission = $1 WHERE id = $2', [chatPermission, requestId]);
      } catch (err: any) {
        console.warn('⚠️ Could not update chat permission in DB, updating memory cache:', err.message);
      }
    } else if (memoryRequestPermissions[requestId]) {
      const ownerId = memoryRequestPermissions[requestId].requesterId;
      if (ownerId && ownerId !== callerId && req.user!.role !== 'admin') {
        res.status(403).json({
          success: false,
          message: 'Forbidden: You can only update chat permissions for your own blood requests.',
        });
        return;
      }
    }

    memoryRequestPermissions[requestId] = {
      requesterId: memoryRequestPermissions[requestId]?.requesterId || callerId,
      chatPermission,
    };
    const existingReq = sampleRequests.find((r) => r.id === requestId);
    if (existingReq) {
      existingReq.chatPermission = chatPermission;
    }
    saveLocalStore();

    // Broadcast permission change to request room
    socketService.notifyRequestRoom(requestId, 'chat:permission-changed', {
      requestId,
      chatPermission,
    });

    res.json({
      success: true,
      message: `Blood request chat permission set to '${chatPermission}'`,
      data: { requestId, chatPermission },
    });
  } catch (error) {
    next(error);
  }
});


// POST /api/requests/sos — 1-Tap Emergency SOS Panic Beacon
// [C2 FIX] — Requires authentication + strict rate limit (3 SOS per hour)
requestsRouter.post('/sos', requireAuth, sosRateLimiter, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const parsed = SosRequestSchema.parse(req.body);
    const { bloodGroup, unitsNeeded, latitude, longitude, locationName } = parsed;

    const sosId = `sos_${Date.now()}`;
    const sosRequest: any = {
      id: sosId,
      requesterId: req.user!.id,  // [C2] Always set from verified JWT
      patientName: 'CRITICAL EMERGENCY TRAUMA (SOS BEACON)',
      hospitalName: locationName || 'Emergency GPS Coordinates',
      locationName: locationName || 'Emergency GPS Coordinates',
      bloodGroup,
      unitsNeeded,
      urgency: 'critical',
      status: 'open',
      notes: '🚨 1-Tap Rapid Panic Beacon triggered. Highest dispatch siren priority.',
      chatPermission: 'all',
      latitude,
      longitude,
      createdAt: new Date().toISOString(),
    };

    if (pool) {
      try {
        const insertQuery = `
          INSERT INTO blood_requests (
            requester_id, blood_group, units_needed, urgency, status, patient_name, notes, chat_permission, location
          )
          VALUES (
            $1, $2, $3, 'critical', 'open', 'CRITICAL EMERGENCY TRAUMA (SOS BEACON)', $4, 'all',
            ST_SetSRID(ST_MakePoint($5, $6), 4326)
          )
          RETURNING id, created_at AS "createdAt";
        `;
        const result = await pool.query(insertQuery, [
          req.user!.id,
          bloodGroup,
          unitsNeeded,
          sosRequest.notes,
          longitude,
          latitude,
        ]);
        if (result.rows.length > 0) {
          sosRequest.id = result.rows[0].id;
        }
      } catch (err: any) {
        console.warn('⚠️ Could not insert SOS request into DB:', err.message);
      }
    }

    memoryRequestPermissions[sosRequest.id] = {
      requesterId: req.user!.id,
      chatPermission: 'all',
    };
    if (!sampleRequests.some((r) => r.id === sosRequest.id)) {
      sampleRequests.unshift(sosRequest);
    }
    saveLocalStore();

    // 1. PostGIS Find and Rank matching donors within 15 km
    const matchedDonors = await dbMatchingEngine.findAndRankDonors({
      bloodGroup: bloodGroup as BloodGroup,
      longitude,
      latitude,
      radiusMeters: 15000,
    });

    // 2. Broadcast Siren on Socket
    socketService.broadcastEmergencySOS({
      sosId: sosRequest.id,
      bloodGroup,
      unitsNeeded,
      latitude,
      longitude,
      timestamp: new Date().toISOString(),
    });

    // 3. Dispatch Push Notifications & SMS to all matched donors
    const dispatchedCount = await notificationService.dispatchToMatchedDonors(sosRequest, matchedDonors);

    res.status(201).json({
      success: true,
      message: '🚨 CRITICAL EMERGENCY SOS BEACON ACTIVE! Surrounding donors alerted immediately.',
      data: {
        request: sosRequest,
        radiusKm: 15,
        matchingDonorsCount: matchedDonors.length,
        notificationsDispatched: dispatchedCount,
      },
    });
  } catch (error) {
    next(error);
  }
});

const RespondSchema = z.object({
  status: z.enum(['accepted', 'declined']).default('accepted'),
});

// POST /api/requests/:id/respond — Donor accepts/declines & generates QR Code
// [C1 FIX] — Requires authentication; donorId always taken from the verified JWT token
requestsRouter.post('/:id/respond', requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { status } = RespondSchema.parse(req.body);
    const donorId = req.user!.id;  // [C1] Never trust body.donorId — use JWT identity
    const requestId = String(req.params.id);
    const qrCode = status === 'accepted' ? `LL-QR-${requestId}-${donorId.slice(-6)}-${Date.now()}` : null;

    if (pool && isUuid(requestId) && isUuid(donorId)) {
      try {
        // 1. Upsert into request_responses — avoid duplicate rows per donor+request
        await pool.query(
          `
          INSERT INTO request_responses (request_id, donor_id, status, qr_confirmation_code, responded_at)
          VALUES ($1, $2, $3, $4, NOW())
          ON CONFLICT (request_id, donor_id)
          DO UPDATE SET
            status = EXCLUDED.status,
            qr_confirmation_code = EXCLUDED.qr_confirmation_code,
            responded_at = NOW();
        `,
          [requestId, donorId, status, qrCode]
        );

        // 2. Update blood_requests status when accepted
        if (status === 'accepted') {
          await pool.query(
            `
            UPDATE blood_requests 
            SET status = 'partially_fulfilled' 
            WHERE id = $1 AND status = 'open';
          `,
            [requestId]
          );
        }
      } catch (err: any) {
        console.warn('⚠️ DB response update error, continuing with memory cache:', err.message);
      }
    }

    // Save to persistent local store for QR confirmation & chat-permission lookups
    if (qrCode) {
      memoryResponses[qrCode] = {
        requestId,
        donorId,
        status: 'accepted',
        qrCode,
        acceptedAt: new Date().toISOString(),
      };
      const existingReq = sampleRequests.find((r) => r.id === requestId);
      if (existingReq && existingReq.status === 'open') {
        existingReq.status = 'partially_fulfilled';
      }
      saveLocalStore();
    }

    // Real-time broadcast to request room: Requester sees progress bar move!
    socketService.notifyRequestRoom(requestId, 'donor:accepted', {
      requestId,
      donorId,
      status,
      qrConfirmationCode: qrCode,
    });

    res.json({
      success: true,
      message: status === 'accepted' ? 'Request accepted! QR code generated for hospital verification.' : 'Response recorded.',
      data: {
        requestId,
        donorId,
        status,
        qrConfirmationCode: qrCode,
        confirmedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/requests/:id/confirm — Hospital scans QR code to verify donation
// [C5 FIX] — Removes the insecure 'LL-QR-' prefix bypass that let forged codes succeed when DB was offline
// [H5 FIX] — Fetches actual bloodGroup, hospitalName, and donorName from DB instead of hardcoded values
requestsRouter.post('/:id/confirm', requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { qrCode } = ConfirmDonationSchema.parse(req.body);
    const requestId = String(req.params.id);

    let confirmedDonorId = 'donor_unknown';
    let confirmedDonorName: string | undefined;
    let verified = false;
    let certBloodGroup = 'O+';
    let certHospitalName = 'General Hospital';
    let certUnits = 1;

    if (pool && isUuid(requestId)) {
      try {
        // 1. Verify QR code in request_responses
        const respRes = await pool.query(
          `
          SELECT rr.donor_id, rr.request_id,
                 br.blood_group, br.hospital_id,
                 h.name AS hospital_name,
                 u.name AS donor_name
          FROM request_responses rr
          JOIN blood_requests br ON br.id = rr.request_id
          LEFT JOIN hospitals h ON h.id = br.hospital_id
          LEFT JOIN users u ON u.id = rr.donor_id
          WHERE rr.qr_confirmation_code = $1 AND rr.request_id = $2;
        `,
          [qrCode, requestId]
        );

        if (respRes.rows.length > 0) {
          confirmedDonorId = respRes.rows[0].donor_id;
          confirmedDonorName = respRes.rows[0].donor_name || undefined;
          verified = true;
          // [H5] Use real values from DB
          certBloodGroup = respRes.rows[0].blood_group || certBloodGroup;
          certHospitalName = respRes.rows[0].hospital_name || certHospitalName;
          const hospId = respRes.rows[0].hospital_id || null;

          // Mark response as confirmed
          await pool.query(
            `
            UPDATE request_responses 
            SET donation_confirmed = true, confirmed_at = NOW(), status = 'donated'
            WHERE qr_confirmation_code = $1;
          `,
            [qrCode]
          );

          // Mark blood_request as fulfilled
          await pool.query(
            `
            UPDATE blood_requests 
            SET status = 'fulfilled'
            WHERE id = $1;
          `,
            [requestId]
          );

          // Increment donor's total donations and update last donation date
          await pool.query(
            `
            UPDATE users 
            SET total_donations = total_donations + 1, 
                last_donation_date = CURRENT_DATE,
                response_score = LEAST(100, response_score + 2)
            WHERE id = $1;
          `,
            [confirmedDonorId]
          );

          // Log into donation_history
          await pool.query(
            `
            INSERT INTO donation_history (donor_id, request_id, hospital_id, units, donation_date)
            VALUES ($1, $2, $3, 1, CURRENT_DATE);
          `,
            [confirmedDonorId, requestId, hospId]
          );
        }
      } catch (err: any) {
        console.warn('⚠️ DB confirmation query error, checking fallback:', err.message);
      }
    }

    // Memory/local fallback — for QR codes generated while DB was offline or non-UUID IDs
    if (!verified && memoryResponses[qrCode] && memoryResponses[qrCode].requestId === requestId) {
      confirmedDonorId = memoryResponses[qrCode].donorId;
      memoryResponses[qrCode].donationConfirmed = true;
      memoryResponses[qrCode].confirmedAt = new Date().toISOString();
      memoryResponses[qrCode].status = 'donated';
      const existingReq = sampleRequests.find((r) => r.id === requestId);
      if (existingReq) {
        existingReq.status = 'fulfilled';
        certBloodGroup = existingReq.bloodGroup || certBloodGroup;
        certHospitalName = existingReq.hospitalName || existingReq.locationName || certHospitalName;
      }
      saveLocalStore();
      verified = true;
    }

    // [C5] Removed insecure 'LL-QR-' bypass — if nothing verifies, reject hard
    if (!verified) {
      res.status(400).json({
        success: false,
        message: 'Invalid or expired QR confirmation code.',
      });
      return;
    }

    // Generate verifiable Digital LifeSaver Certificate & Social Share Card
    // [H5] Now uses real bloodGroup, donorName, and hospitalName fetched from DB
    const certificate = generateCertificateRecord({
      requestId,
      donorId: confirmedDonorId,
      donorName: confirmedDonorName,
      bloodGroup: certBloodGroup,
      hospitalName: certHospitalName,
      units: certUnits,
    });

    if (pool && isUuid(requestId) && isUuid(confirmedDonorId)) {
      try {
        await pool.query(
          `INSERT INTO certificates (hash, request_id, donor_id, donor_name, blood_group, hospital_name, units, donation_date)
           VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_DATE)
           ON CONFLICT (hash) DO NOTHING;`,
          [
            certificate.hash,
            requestId,
            confirmedDonorId,
            certificate.donorName,
            certificate.bloodGroup,
            certificate.hospitalName,
            certificate.units,
          ]
        );
      } catch (err: any) {
        console.warn('⚠️ Could not insert certificate into DB:', err.message);
      }
    }

    // Broadcast celebration to request room: Requester sees 'Fulfilled'!
    socketService.notifyRequestRoom(requestId, 'donation:confirmed', {
      requestId,
      donorId: confirmedDonorId,
      status: 'fulfilled',
      confirmedAt: new Date().toISOString(),
      certificate,
    });

    // Send direct badge celebration alert to donor
    socketService.notifyUser(confirmedDonorId, 'badge:earned', {
      badge: '🏅 LifeSaver Milestone',
      message: 'Your donation has been verified by the hospital! Your LifeSaver Certificate is ready to share.',
      certificate,
    });

    res.json({
      success: true,
      message: '✅ Donation verified successfully! Blood request fulfilled and LifeSaver Certificate generated.',
      data: {
        requestId,
        donorId: confirmedDonorId,
        status: 'fulfilled',
        donationConfirmed: true,
        confirmedAt: new Date().toISOString(),
        certificate,
      },
    });
  } catch (error) {
    next(error);
  }
});

