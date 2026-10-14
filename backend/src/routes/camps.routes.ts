import { Router, Request, Response } from 'express';

export const campsRouter = Router();

const sampleCamps = [
  {
    id: 'camp_001',
    title: 'City Center Community Blood Drive',
    organizer: 'Red Cross & LifeLink Alliance',
    address: 'Grand Plaza, Central Avenue',
    startTime: '2026-11-01T09:00:00.000Z',
    endTime: '2026-11-01T17:00:00.000Z',
    maxRegistrations: 100,
    currentRegistrations: 42,
  },
  {
    id: 'camp_002',
    title: 'University Campus Life Drive',
    organizer: 'Student Healthcare Society',
    address: 'Student Pavilion, North Campus',
    startTime: '2026-11-08T10:00:00.000Z',
    endTime: '2026-11-08T16:00:00.000Z',
    maxRegistrations: 150,
    currentRegistrations: 89,
  },
];

// GET /api/camps — List upcoming donation camps
campsRouter.get('/', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: sampleCamps,
  });
});
