import http from 'http';
import { createApp } from './app.js';

let server: http.Server;

async function testAuthAndSms() {
  console.log('\n=============================================================');
  console.log('📱 LIFELINK — TWILIO SMS & GOOGLE/SUPABASE AUTH TEST');
  console.log('=============================================================\n');

  const TEST_PORT = 5003;
  const app = createApp();
  server = http.createServer(app);

  await new Promise<void>((resolve) => {
    server.listen(TEST_PORT, () => {
      console.log(`🚀 [Test Server] Started on http://127.0.0.1:${TEST_PORT}`);
      resolve();
    });
  });

  const API_BASE = `http://127.0.0.1:${TEST_PORT}/api`;

  try {
    // 1. Test SMS OTP Send
    console.log('📲 [Test 1] Requesting SMS Phone Verification OTP...');
    const testPhone = '+923001234567';
    const sendOtpRes = await fetch(`${API_BASE}/auth/otp/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: testPhone }),
    });
    const sendOtpData: any = await sendOtpRes.json();
    console.log(`✅ [Test 1 Success] ${sendOtpData.message}`);
    console.log(`   Simulated: ${sendOtpData.data.simulated}`);
    const debugCode = sendOtpData.data.debugOtpCode;

    // 2. Test SMS OTP Verify
    console.log('\n🔑 [Test 2] Verifying OTP code...');
    const verifyOtpRes = await fetch(`${API_BASE}/auth/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: testPhone, code: debugCode }),
    });
    const verifyOtpData: any = await verifyOtpRes.json();
    console.log(`✅ [Test 2 Success] ${verifyOtpData.message}`);
    console.log(`   Token generated: ${verifyOtpData.data.token.slice(0, 20)}...`);
    console.log(`   User ID: ${verifyOtpData.data.user?.id}`);

    // 2b. Test GET & PATCH /api/auth/me with the issued token
    console.log('\n👤 [Test 2b] Fetching and updating authenticated profile (/api/auth/me)...');
    const meRes = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${verifyOtpData.data.token}` },
    });
    const meData: any = await meRes.json();
    if (!meRes.ok || !meData.success) {
      throw new Error(`GET /auth/me failed: ${JSON.stringify(meData)}`);
    }
    const patchMeRes = await fetch(`${API_BASE}/auth/me`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${verifyOtpData.data.token}`,
      },
      body: JSON.stringify({ name: 'Ahmad Khan', bloodGroup: 'B+' }),
    });
    const patchMeData: any = await patchMeRes.json();
    if (!patchMeRes.ok || patchMeData.data?.name !== 'Ahmad Khan') {
      throw new Error(`PATCH /auth/me failed: ${JSON.stringify(patchMeData)}`);
    }
    console.log(`✅ [Test 2b Success] Profile endpoint verified (${patchMeData.data.name}, ${patchMeData.data.bloodGroup})`);

    // 3. Test Supabase Google OAuth Sync
    console.log('\n🌐 [Test 3] Synchronizing Supabase Google OAuth profile with PostgreSQL...');
    const googleUser = {
      id: 'e0000000-0000-0000-0000-000000000099',
      email: 'alex.rivera.donor@example.com',
      name: 'Alex Rivera',
      role: 'donor' as const,
      bloodGroup: 'O+' as const,
      phone: '+923009876543',
    };
    const syncRes = await fetch(`${API_BASE}/auth/supabase-sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer mock_supabase_access_token_for_test',
      },
      body: JSON.stringify(googleUser),
    });
    const syncData: any = await syncRes.json();
    if (process.env.SUPABASE_URL) {
      if (syncRes.status !== 401) {
        throw new Error(`Expected 401 for invalid Supabase token when SUPABASE_URL is set, got ${syncRes.status}: ${JSON.stringify(syncData)}`);
      }
      console.log(`✅ [Test 3 Success] Live Supabase Auth verified mock token rejection (HTTP 401): ${syncData.message}`);
    } else {
      if (!syncRes.ok || !syncData.data?.user) {
        throw new Error(`Expected 200 OK in dev mode, got ${syncRes.status}: ${JSON.stringify(syncData)}`);
      }
      console.log(`✅ [Test 3 Success] ${syncData.message}`);
      console.log(`   User in PostgreSQL: ${syncData.data.user.name} (${syncData.data.user.email})`);
      console.log(`   ID: ${syncData.data.user.id}`);
    }

    console.log('\n=============================================================');
    console.log('🏆 ALL TESTS PASSED: SMS Service, Profile /me & Supabase Auth Sync Verified!');
    console.log('=============================================================\n');
  } finally {
    const { pool } = await import('./db/pool.js');
    if (pool) await pool.end().catch(() => {});
    server.close(() => process.exit(0));
  }
}

testAuthAndSms().catch((err) => {
  console.error('❌ Test failed:', err);
  if (server) server.close();
  process.exit(1);
});
