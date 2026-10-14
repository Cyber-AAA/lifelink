export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';

// Blood Compatibility Matrix: Map recipient blood group to compatible donor groups
export const BLOOD_COMPATIBILITY: Record<BloodGroup, BloodGroup[]> = {
  'A+': ['A+', 'A-', 'O+', 'O-'],
  'A-': ['A-', 'O-'],
  'B+': ['B+', 'B-', 'O+', 'O-'],
  'B-': ['B-', 'O-'],
  'AB+': ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], // Universal recipient
  'AB-': ['A-', 'B-', 'AB-', 'O-'],
  'O+': ['O+', 'O-'],
  'O-': ['O-'], // Universal donor
};

export interface DonorCandidate {
  id: string;
  name: string;
  bloodGroup: BloodGroup;
  distanceKm: number;
  daysSinceLastDonation: number;
  acceptedCount: number;
  notifiedCount: number;
  isEligible: boolean;
}

export interface MatchScoreResult {
  donor: DonorCandidate;
  score: number;
  breakdown: {
    compatibilityScore: number;
    proximityScore: number;
    availabilityScore: number;
    reliabilityScore: number;
    recencyPenalty: number;
  };
}

export class MatchingEngine {
  // Weights defined in project architecture
  private readonly W1 = 0.30; // Compatibility
  private readonly W2 = 0.25; // Proximity
  private readonly W3 = 0.25; // Availability
  private readonly W4 = 0.15; // Reliability
  private readonly W5 = 0.05; // Recency penalty
  private readonly MAX_RADIUS_KM = 50;

  /**
   * Check if donor blood is compatible with requested blood group
   */
  isCompatible(donorBlood: BloodGroup, neededBlood: BloodGroup): boolean {
    const compatibleList = BLOOD_COMPATIBILITY[neededBlood] || [];
    return compatibleList.includes(donorBlood);
  }

  /**
   * Calculate single donor match score
   */
  calculateScore(donor: DonorCandidate, neededBlood: BloodGroup): MatchScoreResult {
    // 1. Compatibility: 1.0 for exact match, 0.7 for compatible alternative
    let compatibilityScore = 0;
    if (donor.bloodGroup === neededBlood) {
      compatibilityScore = 1.0;
    } else if (this.isCompatible(donor.bloodGroup, neededBlood)) {
      compatibilityScore = 0.7;
    }

    // 2. Proximity: 1 - (distance / maxRadius), bounded [0, 1]
    const clampedDistance = Math.min(donor.distanceKm, this.MAX_RADIUS_KM);
    const proximityScore = Math.max(0, 1 - clampedDistance / this.MAX_RADIUS_KM);

    // 3. Availability: 90 days cooldown required
    const availabilityScore = Math.min(1.0, donor.daysSinceLastDonation / 90);

    // 4. Reliability: historical response acceptance rate
    const reliabilityScore =
      donor.notifiedCount > 0
        ? Math.min(1.0, donor.acceptedCount / donor.notifiedCount)
        : 0.8; // Default initial trust for new donors

    // 5. Recency Penalty: prefer rested donors (donated > 120 days ago) over bare-minimum 90 days
    const recencyPenalty =
      donor.daysSinceLastDonation < 120
        ? Math.max(0, (120 - donor.daysSinceLastDonation) / 120)
        : 0;

    const totalScore =
      this.W1 * compatibilityScore +
      this.W2 * proximityScore +
      this.W3 * availabilityScore +
      this.W4 * reliabilityScore -
      this.W5 * recencyPenalty;

    return {
      donor,
      score: Math.max(0, Math.min(1, Math.round(totalScore * 100) / 100)),
      breakdown: {
        compatibilityScore,
        proximityScore,
        availabilityScore,
        reliabilityScore,
        recencyPenalty,
      },
    };
  }

  /**
   * Rank and filter matched donors
   */
  rankDonors(donors: DonorCandidate[], neededBlood: BloodGroup): MatchScoreResult[] {
    return donors
      .filter((d) => d.isEligible && this.isCompatible(d.bloodGroup, neededBlood))
      .map((d) => this.calculateScore(d, neededBlood))
      .sort((a, b) => b.score - a.score);
  }
}

export const matchingEngine = new MatchingEngine();
