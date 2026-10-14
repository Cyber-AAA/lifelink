import { Router, Request, Response } from 'express';

export const hospitalsRouter = Router();

const sampleHospitals = [
  {
    id: 'hosp_central',
    name: 'City General Hospital',
    licenseNumber: 'HOSP-2024-001',
    address: '100 Healthcare Blvd, Metro City',
    isVerified: true,
    contactPhone: '+1-555-0199',
    verifiedAt: '2026-01-15T00:00:00.000Z',
    stock: {
      'A+': 12,
      'A-': 4,
      'B+': 8,
      'B-': 2,
      'AB+': 5,
      'AB-': 1,
      'O+': 18,
      'O-': 3,
    },
  },
  {
    id: 'hosp_metro',
    name: 'Metropolitan Health Center',
    licenseNumber: 'HOSP-2024-042',
    address: '45 Emergency Way, Downtown',
    isVerified: true,
    contactPhone: '+1-555-0142',
    verifiedAt: '2026-02-10T00:00:00.000Z',
    stock: {
      'A+': 7,
      'A-': 1,
      'B+': 3,
      'B-': 0,
      'AB+': 4,
      'AB-': 0,
      'O+': 10,
      'O-': 1,
    },
  },
];

// GET /api/hospitals — List hospitals
hospitalsRouter.get('/', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: sampleHospitals,
  });
});

// GET /api/hospitals/:id/stock — Get live blood inventory
hospitalsRouter.get('/:id/stock', (req: Request, res: Response) => {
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
