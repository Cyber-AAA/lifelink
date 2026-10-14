import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { matchingEngine, DonorCandidate } from '../services/matchingEngine.js';

export const requestsRouter = Router();

const CreateRequestSchema = z.object({
  hospitalId: z.string().min(1, 'Hospital ID required'),
  bloodGroup: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']),
  unitsNeeded: z.number().int().positive().max(10),
  urgency: z.enum(['critical', 'urgent', 'normal']),
  patientName: z.string().min(2),
  notes: z.string().optional(),
});

// Seed sample active requests for mobile/admin testing
const sampleRequests = [
  {
    id: 'req_001',
    requesterId: 'usr_demo_123',
    hospitalId: 'hosp_central',
    hospitalName: 'City General Hospital',
    bloodGroup: 'B+',
    unitsNeeded: 2,
    urgency: 'critical',
    status: 'open',
    patientName: 'Sarah Jenkins',
    notes: 'Emergency trauma surgery',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'req_002',
    requesterId: 'usr_demo_456',
    hospitalId: 'hosp_metro',
    hospitalName: 'Metropolitan Health Center',
    bloodGroup: 'O-',
    unitsNeeded: 1,
    urgency: 'urgent',
    status: 'matching',
    patientName: 'David Chen',
    notes: 'Pediatric care unit',
    createdAt: new Date(Date.now() - 3600000).toISOString(),
  },
];

// GET /api/requests — List active blood requests
requestsRouter.get('/', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: sampleRequests,
    total: sampleRequests.length,
  });
});

// GET /api/requests/:id — Get details + real-time status
requestsRouter.get('/:id', (req: Request, res: Response) => {
  const request = sampleRequests.find((r) => r.id === req.params.id) || sampleRequests[0];
  res.json({
    success: true,
    data: request,
  });
});

// POST /api/requests — Create emergency request & trigger matching
requestsRouter.post('/', (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = CreateRequestSchema.parse(req.body);

    const newRequest = {
      id: `req_${Date.now()}`,
      requesterId: 'usr_current',
      ...data,
      status: 'open' as const,
      createdAt: new Date().toISOString(),
    };

    // Simulate mock nearby donors for matching
    const mockNearbyDonors: DonorCandidate[] = [
      {
        id: 'donor_01',
        name: 'Alex Rivera',
        bloodGroup: data.bloodGroup,
        distanceKm: 2.8,
        daysSinceLastDonation: 110,
        acceptedCount: 9,
        notifiedCount: 10,
        isEligible: true,
      },
      {
        id: 'donor_02',
        name: 'Maria Santos',
        bloodGroup: 'O-',
        distanceKm: 4.1,
        daysSinceLastDonation: 95,
        acceptedCount: 5,
        notifiedCount: 6,
        isEligible: true,
      },
    ];

    const rankedMatches = matchingEngine.rankDonors(mockNearbyDonors, data.bloodGroup);

    res.status(201).json({
      success: true,
      message: 'Blood request dispatched to matching engine',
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

// POST /api/requests/:id/respond — Donor accepts/declines
requestsRouter.post('/:id/respond', (req: Request, res: Response) => {
  const { status, donorId } = req.body;

  res.json({
    success: true,
    message: status === 'accepted' ? 'Request accepted! QR code generated.' : 'Response recorded.',
    data: {
      requestId: req.params.id,
      donorId: donorId || 'donor_current',
      status: status || 'accepted',
      qrConfirmationCode: status === 'accepted' ? `LL-QR-${req.params.id}-${Date.now()}` : null,
      confirmedAt: new Date().toISOString(),
    },
  });
});
