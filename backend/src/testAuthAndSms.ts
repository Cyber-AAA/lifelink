import http from 'http';
import { createApp } from './app.js';

async function testAuthAndSms() {
  console.log('\n=============================================================');
  console.log('📱 LIFELINK — TWILIO SMS & GOOGLE/SUPABASE AUTH TEST');
  console.log('=============================================================\n');

  const TEST_PORT = 5003;
  const app = createApp();
  const server = http.createServer(app);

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
    console.log(`✅ [Test 3 Success] ${syncData.message}`);
    console.log(`   User in PostgreSQL: ${syncData.data.user.name} (${syncData.data.user.email})`);
    console.log(`   ID: ${syncData.data.user.id}`);

    console.log('\n=============================================================');
    console.log('🏆 ALL TESTS PASSED: SMS Service & Supabase Auth Sync Verified!');
    console.log('=============================================================\n');
  } finally {
    server.close(() => {
      process.exit(0);
    });
  }
}

testAuthAndSms().catch((err) => {
  console.error('❌ Test failed:', err);
  if (server) server.close();
  process.exit(1);
});
