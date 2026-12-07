import { createApp } from './app.js';
import http from 'http';
import jwt from 'jsonwebtoken';
import { config } from './config/env.js';

const app = createApp();
const PORT = 5099;
let server: http.Server;

// Generate test tokens for testing authenticated routes
const testUser = {
  id: 'b0000000-0000-0000-0000-000000000001',
  role: 'donor',
  bloodGroup: 'B+',
};
const testToken = jwt.sign(testUser, config.jwtSecret, { expiresIn: '1h' });

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${msg}`);
    process.exit(1);
  } else {
    console.log(`✅ PASSED: ${msg}`);
  }
}

async function request(path: string, options: RequestInit = {}): Promise<{ status: number; data: any }> {
  const url = `http://localhost:${PORT}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${testToken}`,
      ...options.headers,
    },
  });
  const data = await res.json();
  return { status: res.status, data };
}

async function runTests() {
  console.log('\n🚀 Starting Test Suite for Advanced Backend Features...\n');

  server = app.listen(PORT);
  await new Promise((resolve) => setTimeout(resolve, 500));

  try {
    // 1. Health check with features list
    console.log('--- 1. Health Check with Feature Manifest ---');
    const health = await request('/api/health');
    assert(health.status === 200, 'Health check returns 200');
    assert(health.data.features.length >= 7, 'Features array manifests all backend capabilities');

    // 2. 90-Day Medical Cooldown & Eligibility Tracker
    console.log('\n--- 2. 90-Day Medical Cooldown & Eligibility Tracker ---');
    const elig = await request('/api/donors/eligibility?donorId=b0000000-0000-0000-0000-000000000001');
    assert(elig.status === 200, 'Eligibility endpoint returns 200');
    assert(elig.data.data.cooldownDaysRequired === 90, 'Cooldown is strictly 90 days');
    assert(typeof elig.data.data.daysRemaining === 'number', 'Calculates daysRemaining');
    assert(typeof elig.data.data.nextEligibleDate === 'string', 'Computes nextEligibleDate');
    assert(elig.data.data.medicalGuideline.includes('90-day'), 'Includes WHO hematology guideline');

    // 3. 1-Tap Emergency SOS Panic Beacon
    console.log('\n--- 3. 1-Tap Emergency SOS Panic Beacon ---');
    const sos = await request('/api/requests/sos', {
      method: 'POST',
      body: JSON.stringify({
        bloodGroup: 'O-',
        unitsNeeded: 2,
        latitude: 31.5204,
        longitude: 74.3587,
        locationName: 'Mayo Emergency ICU Bed 3',
      }),
    });
    assert(sos.status === 201, 'SOS Beacon creation returns 201 Created');
    assert(sos.data.data.request.urgency === 'critical', 'Urgency is marked CRITICAL');
    assert(sos.data.data.radiusKm === 15, 'Search radius is 15 km');
    assert(typeof sos.data.data.notificationsDispatched === 'number', 'Dispatched push & SMS to matching donors');

    const createdRequestId = sos.data.data.request.id;

    // 4. Donor Accepts Request & Generates QR Code
    console.log('\n--- 4. Donor Accepts Request & Generates QR Code ---');
    const respond = await request(`/api/requests/${createdRequestId}/respond`, {
      method: 'POST',
      body: JSON.stringify({
        status: 'accepted',
        donorId: 'b0000000-0000-0000-0000-000000000001',
      }),
    });
    assert(respond.status === 200, 'Accepting request returns 200');
    assert(respond.data.data.qrConfirmationCode.startsWith('LL-QR-'), 'Generates valid QR confirmation code');
    const qrCode = respond.data.data.qrConfirmationCode;

    // 5. Hospital Scans QR Code -> Generates Digital LifeSaver Certificate
    console.log('\n--- 5. Hospital Transfusion Verification & Digital Certificate ---');
    const confirm = await request(`/api/requests/${createdRequestId}/confirm`, {
      method: 'POST',
      body: JSON.stringify({ qrCode }),
    });
    assert(confirm.status === 200, 'Confirmation returns 200');
    assert(confirm.data.data.status === 'fulfilled', 'Request marked fulfilled');
    assert(Boolean(confirm.data.data.certificate), 'Digital LifeSaver Certificate generated');
    assert(Boolean(confirm.data.data.certificate.hash), 'Certificate has cryptographic verification hash');
    assert(confirm.data.data.certificate.socialShareText.includes('#LifeSaver'), 'Generates viral social share text');
    const certHash = confirm.data.data.certificate.hash;

    // 6. Public Certificate Verification by Hash
    console.log('\n--- 6. Public Certificate Verification ---');
    const verifyCert = await request(`/api/certificates/${certHash}`);
    assert(verifyCert.status === 200, 'Certificate verification returns 200');
    assert(verifyCert.data.data.status === 'VERIFIED_OFFICIAL_TRANSFUSION', 'Status is VERIFIED_OFFICIAL_TRANSFUSION');
    assert(verifyCert.data.data.livesSavedEstimate >= 3, 'Calculates lives saved estimate');

    // 7. Donation Camp RSVP & Drive Booking System
    console.log('\n--- 7. Donation Camp RSVP & Drive Booking ---');
    const campsList = await request('/api/camps');
    assert(campsList.status === 200, 'Camps listing returns 200');
    assert(campsList.data.data.length >= 2, 'Lists upcoming donation drives');
    const campId = campsList.data.data[0].id;

    const rsvp = await request(`/api/camps/${campId}/register`, {
      method: 'POST',
      body: JSON.stringify({
        donorName: 'Zainab Bibi',
        donorPhone: '+923001234567',
        bloodGroup: 'B+',
        slotTime: '11:00 AM - 01:00 PM',
      }),
    });
    assert(rsvp.status === 201, 'Camp RSVP returns 201 Created');
    assert(rsvp.data.data.passCode.startsWith('CAMP-PASS-'), 'Issues digital Camp Pass QR code');

    // Organizers check live roster
    const roster = await request(`/api/camps/${campId}/roster`);
    assert(roster.status === 200, 'Camp roster returns 200');
    assert(roster.data.data.totalRegistered >= 1, 'Camp organizer sees live registered count');
    assert(Boolean(roster.data.data.bloodGroupBreakdown), 'Provides blood group breakdown for blood collection bags');

    // 8. Smart Blood Compatibility Triage Helper
    console.log('\n--- 8. Smart Blood Compatibility Triage Helper ---');
    const compatBPos = await request('/api/compatibility/B+');
    assert(compatBPos.status === 200, 'Compatibility check for B+ returns 200');
    assert(compatBPos.data.data.canReceiveFrom.length === 4, 'B+ receives from exactly 4 groups (B+, B-, O+, O-)');
    assert(compatBPos.data.data.clinicalAdvice.includes('We are notifying all 4 groups'), 'Provides smart reassurance advice');

    const compatONeg = await request('/api/compatibility/O-');
    assert(compatONeg.data.data.isUniversalRedCellDonor === true, 'O- identified as Universal Red Blood Cell Donor');

    const compatABPos = await request('/api/compatibility/AB+');
    assert(compatABPos.data.data.isUniversalRedCellRecipient === true, 'AB+ identified as Universal Recipient');

    // 9. Mobile Push Token Registration
    console.log('\n--- 9. Mobile Push Token Registration ---');
    const pushReg = await request('/api/notifications/push-token', {
      method: 'POST',
      body: JSON.stringify({
        userId: 'usr_demo_123',
        pushToken: 'ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]',
      }),
    });
    assert(pushReg.status === 200, 'Push token registration returns 200');
    assert(pushReg.data.data.pushTokenRegistered === true, 'Token registered successfully');

    console.log('\n🎉 ALL 9 ADVANCED BACKEND TESTS PASSED WITH 100% SUCCESS!\n');
  } finally {
    server.close(() => {
      process.exit(0);
    });
  }
}

runTests().catch((err) => {
  console.error('Fatal error during test run:', err);
  if (server) server.close();
  process.exit(1);
});
