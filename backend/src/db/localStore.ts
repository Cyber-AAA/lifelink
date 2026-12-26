import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface LocalStoreData {
  requests: any[];
  responses: Record<string, any>;
  requestPermissions: Record<string, { requesterId: string; chatPermission: 'all' | 'accepted_only' }>;
  messages: Record<string, any[]>;
  camps: any[];
  campRegistrations: Record<string, any[]>;
  certificates: Record<string, any>;
  hospitals: any[];
  donorPrefs: Record<string, { isAvailableP2P?: boolean; chatPermission?: 'all' | 'accepted_only' }>;
  users: Record<string, any>;
  pushTokens: Record<string, string>;
  adminUsers: any[];
  adminHospitals: any[];
  adminFraudFlags: any[];
  bannedUserIds: string[];
}

function getStorePath(): string {
  if (process.env.LOCAL_STORE_PATH && process.env.LOCAL_STORE_PATH.trim() !== '') {
    return path.resolve(process.env.LOCAL_STORE_PATH);
  }
  return path.resolve(__dirname, '../../data/fallback-store.json');
}

function isPersistenceEnabled(): boolean {
  return process.env.DISABLE_LOCAL_PERSIST !== 'true' && process.env.NODE_ENV !== 'test';
}

export function createDefaultStore(): LocalStoreData {
  return {
    requests: [
      {
        id: 'req_001',
        requesterId: 'usr_demo_123',
        hospitalId: 'a0000000-0000-0000-0000-000000000001',
        hospitalName: 'City General Hospital',
        bloodGroup: 'B+',
        unitsNeeded: 2,
        urgency: 'critical',
        status: 'open',
        patientName: 'Sarah Jenkins',
        notes: 'Emergency trauma surgery',
        chatPermission: 'all',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'req_002',
        requesterId: 'usr_demo_456',
        hospitalId: 'a0000000-0000-0000-0000-000000000002',
        hospitalName: 'Metropolitan Health Center',
        bloodGroup: 'O-',
        unitsNeeded: 1,
        urgency: 'urgent',
        status: 'matching',
        patientName: 'David Chen',
        notes: 'Pediatric care unit',
        chatPermission: 'all',
        createdAt: new Date(Date.now() - 3600000).toISOString(),
      },
    ],
    responses: {},
    requestPermissions: {},
    messages: {},
    camps: [
      {
        id: 'camp_001',
        title: 'Lahore University Mega Blood Drive',
        organizer: 'Red Crescent & LifeLink Youth Alliance',
        address: 'Main Sports Complex, DHA Phase 5, Lahore',
        latitude: 31.4707,
        longitude: 74.4101,
        startTime: '2026-11-01T09:00:00.000Z',
        endTime: '2026-11-01T17:00:00.000Z',
        maxRegistrations: 150,
        currentRegistrations: 68,
        slots: ['09:00 - 11:00 AM', '11:00 AM - 01:00 PM', '02:00 - 04:00 PM', '04:00 - 05:00 PM'],
      },
      {
        id: 'camp_002',
        title: 'Liberty Roundabout Community LifeSaver Camp',
        organizer: 'Services Hospital Regional Blood Center',
        address: 'Liberty Market Pavilion, Gulberg III, Lahore',
        latitude: 31.5102,
        longitude: 74.3441,
        startTime: '2026-11-08T10:00:00.000Z',
        endTime: '2026-11-08T18:00:00.000Z',
        maxRegistrations: 200,
        currentRegistrations: 114,
        slots: ['10:00 - 12:00 PM', '12:00 - 02:00 PM', '02:00 - 04:00 PM', '04:00 - 06:00 PM'],
      },
      {
        id: 'camp_003',
        title: 'Corporate Park Emergency Blood Initiative',
        organizer: 'Sundas Foundation & Tech LifeLink',
        address: 'Arfa Software Technology Park, Ferozepur Rd, Lahore',
        latitude: 31.4759,
        longitude: 74.3436,
        startTime: '2026-11-15T09:30:00.000Z',
        endTime: '2026-11-15T16:30:00.000Z',
        maxRegistrations: 120,
        currentRegistrations: 45,
        slots: ['09:30 - 11:30 AM', '11:30 AM - 01:30 PM', '02:00 - 04:30 PM'],
      },
    ],
    campRegistrations: {},
    certificates: {
      A9F241BC89DE1204: {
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
        socialShareText:
          'I just donated blood to save a life at Mayo Hospital Emergency Department via LifeLink! 🩸 #LifeSaver #LifeLinkHero',
      },
    },
    hospitals: [
      {
        id: 'a0000000-0000-0000-0000-000000000001',
        name: 'City General Hospital',
        licenseNumber: 'HOSP-2024-001',
        address: '100 Healthcare Blvd, Downtown',
        contactPhone: '+1-555-0199',
        isVerified: true,
        verificationStatus: 'approved',
        latitude: 31.5204,
        longitude: 74.3587,
        distanceKm: 1.2,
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
        contactPhone: '+1-555-0142',
        isVerified: true,
        verificationStatus: 'approved',
        latitude: 31.53,
        longitude: 74.37,
        distanceKm: 2.8,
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
    ],
    donorPrefs: {},
    users: {},
    pushTokens: {},
    adminUsers: [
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
    ],
    adminHospitals: [
      {
        id: 'hosp_pending_1',
        name: 'Riverside Community Hospital',
        licenseNumber: 'HOSP-2026-014',
        address: '42 River Road, North District',
        contactPhone: '+1-555-0142',
        verificationStatus: 'pending',
        isVerified: false,
        verifiedAt: null,
        submittedAt: '2026-11-02T09:15:00.000Z',
      },
      {
        id: 'hosp_pending_2',
        name: 'Greenfield Medical Center',
        licenseNumber: 'HOSP-2026-027',
        address: '7 Meadow Lane, Greenfield',
        contactPhone: '+1-555-0177',
        verificationStatus: 'pending',
        isVerified: false,
        verifiedAt: null,
        submittedAt: '2026-11-08T14:40:00.000Z',
      },
    ],
    adminFraudFlags: [
      {
        id: 'ff_001',
        rule: 'multiple_accounts_same_phone',
        severity: 'high',
        subject: 'usr_demo_4',
        detail: 'Two accounts registered with the same phone number',
        flaggedAt: '2026-12-03T09:00:00.000Z',
        dismissed: false,
      },
      {
        id: 'ff_002',
        rule: 'unverified_hospital_request',
        severity: 'medium',
        subject: 'hosp_pending_2',
        detail: 'Greenfield Medical Center posted a request before verification.',
        flaggedAt: '2026-12-04T11:20:00.000Z',
        dismissed: false,
      },
    ],
    bannedUserIds: ['usr_demo_4'],
  };
}

function loadStore(): LocalStoreData {
  const defaults = createDefaultStore();
  if (!isPersistenceEnabled()) {
    return defaults;
  }

  const filePath = getStorePath();
  if (!fs.existsSync(filePath)) {
    return defaults;
  }

  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalStoreData>;
    return {
      requests: Array.isArray(parsed.requests) ? parsed.requests : defaults.requests,
      responses: parsed.responses && typeof parsed.responses === 'object' ? parsed.responses : defaults.responses,
      requestPermissions:
        parsed.requestPermissions && typeof parsed.requestPermissions === 'object'
          ? parsed.requestPermissions
          : defaults.requestPermissions,
      messages: parsed.messages && typeof parsed.messages === 'object' ? parsed.messages : defaults.messages,
      camps: Array.isArray(parsed.camps) ? parsed.camps : defaults.camps,
      campRegistrations:
        parsed.campRegistrations && typeof parsed.campRegistrations === 'object'
          ? parsed.campRegistrations
          : defaults.campRegistrations,
      certificates:
        parsed.certificates && typeof parsed.certificates === 'object' ? parsed.certificates : defaults.certificates,
      hospitals: Array.isArray(parsed.hospitals) ? parsed.hospitals : defaults.hospitals,
      donorPrefs:
        parsed.donorPrefs && typeof parsed.donorPrefs === 'object' ? parsed.donorPrefs : defaults.donorPrefs,
      users: parsed.users && typeof parsed.users === 'object' ? parsed.users : defaults.users,
      pushTokens:
        parsed.pushTokens && typeof parsed.pushTokens === 'object' ? parsed.pushTokens : defaults.pushTokens,
      adminUsers: Array.isArray(parsed.adminUsers) ? parsed.adminUsers : defaults.adminUsers,
      adminHospitals: Array.isArray(parsed.adminHospitals) ? parsed.adminHospitals : defaults.adminHospitals,
      adminFraudFlags: Array.isArray(parsed.adminFraudFlags) ? parsed.adminFraudFlags : defaults.adminFraudFlags,
      bannedUserIds: Array.isArray(parsed.bannedUserIds) ? parsed.bannedUserIds : defaults.bannedUserIds,
    };
  } catch (err: any) {
    console.warn(`⚠️ Failed to load local fallback store from ${filePath}, using defaults:`, err.message);
    return defaults;
  }
}

export const localStore: LocalStoreData = loadStore();

/**
 * Atomically persist the local fallback store to disk so data survives server restarts
 * even when PostgreSQL/Supabase is unreachable.
 */
export function saveLocalStore(): void {
  if (!isPersistenceEnabled()) return;

  const filePath = getStorePath();
  const dir = path.dirname(filePath);
  const tmpPath = `${filePath}.tmp`;

  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(tmpPath, JSON.stringify(localStore, null, 2), 'utf8');
    fs.renameSync(tmpPath, filePath);
  } catch (err: any) {
    console.warn(`⚠️ Failed to persist local fallback store to ${filePath}:`, err.message);
  }
}

export function getLocalStoreInfo(): { enabled: boolean; path: string } {
  return {
    enabled: isPersistenceEnabled(),
    path: getStorePath(),
  };
}
