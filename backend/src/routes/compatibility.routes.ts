import { Router, Request, Response } from 'express';
import { BloodGroup, BLOOD_COMPATIBILITY } from '../services/matchingEngine.js';

export const compatibilityRouter = Router();

interface BloodGroupDetails {
  bloodGroup: BloodGroup;
  rhesus: 'Positive' | 'Negative';
  canReceiveFrom: BloodGroup[];
  canDonateTo: BloodGroup[];
  isUniversalRedCellDonor: boolean;
  isUniversalRedCellRecipient: boolean;
  isUniversalPlasmaDonor: boolean;
  southAsiaFrequency: string;
  clinicalAdvice: string;
}

const COMPATIBILITY_KNOWLEDGE: Record<BloodGroup, BloodGroupDetails> = {
  'O-': {
    bloodGroup: 'O-',
    rhesus: 'Negative',
    canReceiveFrom: ['O-'],
    canDonateTo: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    isUniversalRedCellDonor: true,
    isUniversalRedCellRecipient: false,
    isUniversalPlasmaDonor: false,
    southAsiaFrequency: '2% (Extremely Rare & Precious)',
    clinicalAdvice: 'O- is the Universal Red Blood Cell Donor. It can be transfused into ANY patient regardless of blood type during trauma surgery. However, O- patients can ONLY receive O- blood.',
  },
  'O+': {
    bloodGroup: 'O+',
    rhesus: 'Positive',
    canReceiveFrom: ['O+', 'O-'],
    canDonateTo: ['O+', 'A+', 'B+', 'AB+'],
    isUniversalRedCellDonor: false,
    isUniversalRedCellRecipient: false,
    isUniversalPlasmaDonor: false,
    southAsiaFrequency: '36% (Most Common Type in Population)',
    clinicalAdvice: 'O+ patients can receive red blood cells from O+ and O-. Notifying all O+ and O- donors in your proximity immediately.',
  },
  'A+': {
    bloodGroup: 'A+',
    rhesus: 'Positive',
    canReceiveFrom: ['A+', 'A-', 'O+', 'O-'],
    canDonateTo: ['A+', 'AB+'],
    isUniversalRedCellDonor: false,
    isUniversalRedCellRecipient: false,
    isUniversalPlasmaDonor: false,
    southAsiaFrequency: '21% (High Demand)',
    clinicalAdvice: 'A+ patients can receive blood from 4 compatible groups: A+, A-, O+, and O-. All 4 groups will receive your emergency broadcast.',
  },
  'A-': {
    bloodGroup: 'A-',
    rhesus: 'Negative',
    canReceiveFrom: ['A-', 'O-'],
    canDonateTo: ['A+', 'A-', 'AB+', 'AB-'],
    isUniversalRedCellDonor: false,
    isUniversalRedCellRecipient: false,
    isUniversalPlasmaDonor: false,
    southAsiaFrequency: '2.5% (Scarce & Rare)',
    clinicalAdvice: 'A- patients require Rh-negative blood and can receive from A- and O-. LifeLink will prioritize nearby Rh-negative donors.',
  },
  'B+': {
    bloodGroup: 'B+',
    rhesus: 'Positive',
    canReceiveFrom: ['B+', 'B-', 'O+', 'O-'],
    canDonateTo: ['B+', 'AB+'],
    isUniversalRedCellDonor: false,
    isUniversalRedCellRecipient: false,
    isUniversalPlasmaDonor: false,
    southAsiaFrequency: '32% (Very High Demand in Region)',
    clinicalAdvice: 'B+ patients can safely receive red blood cells from B+, B-, O+, and O-. We are notifying all 4 groups across your 15km perimeter to maximize response rate!',
  },
  'B-': {
    bloodGroup: 'B-',
    rhesus: 'Negative',
    canReceiveFrom: ['B-', 'O-'],
    canDonateTo: ['B+', 'B-', 'AB+', 'AB-'],
    isUniversalRedCellDonor: false,
    isUniversalRedCellRecipient: false,
    isUniversalPlasmaDonor: false,
    southAsiaFrequency: '2.8% (Rare Blood Group)',
    clinicalAdvice: 'B- patients can safely receive from B- and O-. Emergency alerts will dispatch with critical priority to registered Rh-negative donors.',
  },
  'AB+': {
    bloodGroup: 'AB+',
    rhesus: 'Positive',
    canReceiveFrom: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    canDonateTo: ['AB+'],
    isUniversalRedCellDonor: false,
    isUniversalRedCellRecipient: true,
    isUniversalPlasmaDonor: true,
    southAsiaFrequency: '9% (Universal Recipient)',
    clinicalAdvice: 'AB+ is the Universal Recipient! This patient can safely receive red blood cells from ANY blood type. We will alert all active donors in your district.',
  },
  'AB-': {
    bloodGroup: 'AB-',
    rhesus: 'Negative',
    canReceiveFrom: ['AB-', 'A-', 'B-', 'O-'],
    canDonateTo: ['AB+', 'AB-'],
    isUniversalRedCellDonor: false,
    isUniversalRedCellRecipient: false,
    isUniversalPlasmaDonor: false,
    southAsiaFrequency: '1.2% (Rarest Blood Group in Region)',
    clinicalAdvice: 'AB- is the rarest blood group in the region. The patient can receive all Rh-negative types: AB-, A-, B-, and O-.',
  },
};

// GET /api/compatibility/:bloodGroup — Smart compatibility triage and clinical guidance
compatibilityRouter.get('/:bloodGroup', (req: Request, res: Response) => {
  const rawGroup = String(req.params.bloodGroup).toUpperCase().trim();
  // Support both 'B+' and 'B-POS'
  const normalized = rawGroup
    .replace('POS', '+')
    .replace('NEG', '-') as BloodGroup;

  const data = COMPATIBILITY_KNOWLEDGE[normalized];

  if (!data) {
    res.status(400).json({
      success: false,
      message: `Invalid blood group '${rawGroup}'. Valid types: A+, A-, B+, B-, AB+, AB-, O+, O-`,
    });
    return;
  }

  res.json({
    success: true,
    data,
  });
});
