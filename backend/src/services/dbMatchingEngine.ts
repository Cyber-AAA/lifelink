import { pool } from '../db/pool.js';
import { matchingEngine, BLOOD_COMPATIBILITY, BloodGroup, DonorCandidate, MatchScoreResult } from './matchingEngine.js';

export interface SpatialQueryParams {
  bloodGroup: BloodGroup;
  longitude: number;
  latitude: number;
  radiusMeters?: number; // Default 25,000 meters (25 km)
}

export class DBMatchingEngine {
  /**
   * Query database using PostGIS ST_DWithin and rank by multi-factor score
   */
  async findAndRankDonors(params: SpatialQueryParams): Promise<MatchScoreResult[]> {
    const { bloodGroup, longitude, latitude, radiusMeters = 25000 } = params;
    const compatibleGroups = BLOOD_COMPATIBILITY[bloodGroup] || [bloodGroup];

    // If database connection is active, query PostgreSQL + PostGIS
    if (pool) {
      try {
        const queryText = `
          SELECT 
            u.id,
            u.name,
            u.blood_group AS "bloodGroup",
            u.is_eligible AS "isEligible",
            u.response_score AS "responseScore",
            u.total_donations AS "totalDonations",
            COALESCE(CURRENT_DATE - u.last_donation_date, 180)::int AS "daysSinceLastDonation",
            ROUND((ST_Distance(u.location, ST_SetSRID(ST_MakePoint($1, $2), 4326)) / 1000.0)::numeric, 2)::float AS "distanceKm"
          FROM users u
          WHERE u.role = 'donor'
            AND u.is_eligible = true
            AND u.blood_group = ANY($3::varchar[])
            AND (u.last_donation_date IS NULL OR u.last_donation_date <= CURRENT_DATE - INTERVAL '90 days')
            AND ST_DWithin(u.location, ST_SetSRID(ST_MakePoint($1, $2), 4326), $4)
          ORDER BY "distanceKm" ASC
          LIMIT 50;
        `;

        const result = await pool.query(queryText, [longitude, latitude, compatibleGroups, radiusMeters]);

        const candidates: DonorCandidate[] = result.rows.map((row) => ({
          id: row.id,
          name: row.name,
          bloodGroup: row.bloodGroup as BloodGroup,
          distanceKm: row.distanceKm,
          daysSinceLastDonation: row.daysSinceLastDonation,
          acceptedCount: Math.round((row.responseScore / 100) * 10),
          notifiedCount: 10,
          isEligible: row.isEligible,
        }));

        return matchingEngine.rankDonors(candidates, bloodGroup);
      } catch (err: any) {
        console.warn('⚠️ PostGIS query failed, falling back to in-memory candidates:', err.message);
      }
    }

    // Fallback: in-memory mock candidates if database is offline
    const mockCandidates: DonorCandidate[] = [
      {
        id: 'donor_01',
        name: 'Alex Rivera (Demo)',
        bloodGroup: bloodGroup,
        distanceKm: 2.8,
        daysSinceLastDonation: 115,
        acceptedCount: 9,
        notifiedCount: 10,
        isEligible: true,
      },
      {
        id: 'donor_02',
        name: 'Maria Santos (Demo)',
        bloodGroup: 'O-',
        distanceKm: 4.1,
        daysSinceLastDonation: 102,
        acceptedCount: 5,
        notifiedCount: 6,
        isEligible: true,
      },
      {
        id: 'donor_03',
        name: 'Tariq Malik (Demo)',
        bloodGroup: bloodGroup,
        distanceKm: 7.5,
        daysSinceLastDonation: 95,
        acceptedCount: 7,
        notifiedCount: 8,
        isEligible: true,
      },
    ];

    return matchingEngine.rankDonors(mockCandidates, bloodGroup);
  }
}

export const dbMatchingEngine = new DBMatchingEngine();
