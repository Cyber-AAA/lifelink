import http from 'http';
import jwt from 'jsonwebtoken';

// Force Mock Memory Fallback mode BEFORE importing pool/app so we test the exact offline repro as well
process.env.DATABASE_URL = '';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${msg}`);
    process.exit(1);
  }
  console.log(`✅ PASSED: ${msg}`);
}

async function run() {
  const { createApp } = await import('./app.js');
  const { config } = await import('./config/env.js');

  const app = createApp();
  const PORT = 5098;
  const server = http.createServer(app);

  // Spin up a local mock Supabase Auth server to test server-side token verification & claim extraction
  let mockSupabaseValid = true;
  const mockSupabaseServer = http.createServer((req, res) => {
    if (req.url === '/auth/v1/user') {
      if (!mockSupabaseValid || req.headers.authorization !== 'Bearer valid_supabase_token') {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ message: 'Invalid JWT' }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          id: '11111111-1111-1111-1111-111111111111',
          email: 'verified.supabase@example.com',
          confirmed_at: '2026-10-01T00:00:00.000Z',
          user_metadata: { full_name: 'Verified Supabase User' },
        })
      );
      return;
    }
    res.writeHead(404);
    res.end();
  });

  await new Promise<void>((resolve) => server.listen(PORT, resolve));
  await new Promise<void>((resolve) => mockSupabaseServer.listen(5097, resolve));

  const API_BASE = `http://127.0.0.1:${PORT}/api`;
  const origSupabaseUrl = process.env.SUPABASE_URL;
  const origNodeEnv = process.env.NODE_ENV;

  try {
    console.log('\n=============================================================');
    console.log('🧪 LIFELINK — VERIFYING ALL 3 REPORTED ISSUES');
    console.log('=============================================================\n');

    // ------------------------------------------------------------------
    // ISSUE 1: GET /api/requests?status=...&bloodGroup=... filtering
    // ------------------------------------------------------------------
    console.log('--- Issue 1: GET /api/requests Query Filtering ---');
    const allReqRes = await fetch(`${API_BASE}/requests`);
    const allReqJson: any = await allReqRes.json();
    assert(allReqRes.status === 200 && allReqJson.total === 2, 'GET /api/requests returns all 2 sample requests');

    const exactReproRes = await fetch(`${API_BASE}/requests?status=matching&bloodGroup=O-`);
    const exactReproJson: any = await exactReproRes.json();
    assert(
      exactReproRes.status === 200 &&
        exactReproJson.total === 1 &&
        exactReproJson.data.length === 1 &&
        exactReproJson.data[0].id === 'req_002',
      'GET /api/requests?status=matching&bloodGroup=O- returns only req_002 (total: 1)'
    );

    const openBPosRes = await fetch(`${API_BASE}/requests?status=open&bloodGroup=${encodeURIComponent('B+')}`);
    const openBPosJson: any = await openBPosRes.json();
    assert(
      openBPosRes.status === 200 && openBPosJson.total === 1 && openBPosJson.data[0].id === 'req_001',
      'GET /api/requests?status=open&bloodGroup=B%2B returns only req_001'
    );

    const unencodedPlusRes = await fetch(`${API_BASE}/requests?bloodGroup=B+`);
    const unencodedPlusJson: any = await unencodedPlusRes.json();
    assert(
      unencodedPlusRes.status === 200 && unencodedPlusJson.total === 1 && unencodedPlusJson.data[0].id === 'req_001',
      'GET /api/requests?bloodGroup=B+ (unencoded +) normalizes and returns req_001'
    );

    const emptyMatchRes = await fetch(`${API_BASE}/requests?status=fulfilled&bloodGroup=AB-`);
    const emptyMatchJson: any = await emptyMatchRes.json();
    assert(
      emptyMatchRes.status === 200 && emptyMatchJson.total === 0 && emptyMatchJson.data.length === 0,
      'GET /api/requests?status=fulfilled&bloodGroup=AB- returns empty array with total: 0'
    );

    // ------------------------------------------------------------------
    // ISSUE 2: /api/auth/supabase-sync Security Hardening (#1 / #7)
    // ------------------------------------------------------------------
    console.log('\n--- Issue 2: /api/auth/supabase-sync Security Hardening ---');
    process.env.SUPABASE_URL = 'http://127.0.0.1:5097';

    const noAuthRes = await fetch(`${API_BASE}/auth/supabase-sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Hacker', role: 'admin' }),
    });
    assert(noAuthRes.status === 401, 'Rejects missing Authorization header with 401');

    const emptyBearerRes = await fetch(`${API_BASE}/auth/supabase-sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer   ' },
      body: JSON.stringify({ name: 'Hacker', role: 'admin' }),
    });
    assert(emptyBearerRes.status === 401, 'Rejects empty Bearer token with 401');

    const badTokenRes = await fetch(`${API_BASE}/auth/supabase-sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer forged_token' },
      body: JSON.stringify({
        id: '99999999-9999-9999-9999-999999999999',
        email: 'spoofed@example.com',
        name: 'Spoofer',
        role: 'admin',
      }),
    });
    assert(badTokenRes.status === 401, 'Rejects invalid Supabase token via server-side verification (401)');

    const validSyncRes = await fetch(`${API_BASE}/auth/supabase-sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid_supabase_token' },
      body: JSON.stringify({
        id: '99999999-9999-9999-9999-999999999999',
        email: 'attacker@evil.com',
        role: 'admin',
        name: 'Legit User',
        bloodGroup: 'O-',
      }),
    });
    const validSyncJson: any = await validSyncRes.json();
    assert(validSyncRes.status === 200, 'Accepts valid Supabase token (200)');
    assert(
      validSyncJson.data?.user?.id === '11111111-1111-1111-1111-111111111111',
      'Ignores client-supplied id and extracts id from verified Supabase identity'
    );
    assert(
      validSyncJson.data?.user?.email === 'verified.supabase@example.com',
      'Ignores client-supplied email and extracts email from verified Supabase identity'
    );
    assert(
      validSyncJson.data?.user?.role === 'donor',
      'Ignores client-supplied role:"admin" and hardcodes default role:"donor"'
    );

    // Verify fail-closed in production when DATABASE_URL is absent
    process.env.NODE_ENV = 'production';
    const prodNoDbRes = await fetch(`${API_BASE}/auth/supabase-sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid_supabase_token' },
      body: JSON.stringify({ name: 'Prod User' }),
    });
    assert(prodNoDbRes.status === 500, 'Fails closed with 500 in production when database is unavailable');
    process.env.NODE_ENV = origNodeEnv;

    // ------------------------------------------------------------------
    // ISSUE 3: Admin Endpoints (/api/admin/*) & RBAC
    // ------------------------------------------------------------------
    console.log('\n--- Issue 3: Admin Endpoints & RBAC ---');
    const donorToken = jwt.sign({ id: 'usr_demo_2', role: 'donor', bloodGroup: 'O-' }, config.jwtSecret, { expiresIn: '1h' });
    const hospToken = jwt.sign({ id: 'usr_demo_3', role: 'hospital_admin', bloodGroup: 'A+' }, config.jwtSecret, { expiresIn: '1h' });
    const adminToken = jwt.sign({ id: 'usr_admin_1', role: 'admin', bloodGroup: 'O+' }, config.jwtSecret, { expiresIn: '1h' });

    const unauthAdmin = await fetch(`${API_BASE}/admin/users`);
    assert(unauthAdmin.status === 401, 'GET /api/admin/users rejects unauthenticated callers (401)');

    const donorAdmin = await fetch(`${API_BASE}/admin/users`, {
      headers: { Authorization: `Bearer ${donorToken}` },
    });
    assert(donorAdmin.status === 403, 'GET /api/admin/users rejects donor role (403)');

    const hospAdmin = await fetch(`${API_BASE}/admin/hospitals/pending`, {
      headers: { Authorization: `Bearer ${hospToken}` },
    });
    assert(hospAdmin.status === 403, 'GET /api/admin/hospitals/pending rejects hospital_admin role (403)');

    // Admin Users list + Ban / Unban
    const usersRes = await fetch(`${API_BASE}/admin/users`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const usersJson: any = await usersRes.json();
    assert(usersRes.status === 200 && Array.isArray(usersJson.data) && usersJson.data.length >= 1, 'Admin GET /api/admin/users returns users');

    const banRes = await fetch(`${API_BASE}/admin/users/usr_demo_2/ban`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ isBanned: true }),
    });
    const banJson: any = await banRes.json();
    assert(banRes.status === 200 && banJson.data?.isBanned === true, 'Admin PUT /api/admin/users/:id/ban bans user');

    // Banned user's token is rejected by requireAuth
    const bannedCallRes = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${donorToken}` },
    });
    assert(bannedCallRes.status === 403, 'Banned user token is blocked with 403 Forbidden on authenticated routes');

    // Unban user
    const unbanRes = await fetch(`${API_BASE}/admin/users/usr_demo_2/ban`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ isBanned: false }),
    });
    const unbanJson: any = await unbanRes.json();
    assert(unbanRes.status === 200 && unbanJson.data?.isBanned === false, 'Admin PUT /api/admin/users/:id/ban unbans user');

    // Pending Hospitals & Verify
    const pendingRes = await fetch(`${API_BASE}/admin/hospitals/pending`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const pendingJson: any = await pendingRes.json();
    assert(
      pendingRes.status === 200 && Array.isArray(pendingJson.data) && pendingJson.data.length >= 1,
      'Admin GET /api/admin/hospitals/pending lists pending hospitals'
    );
    const pendingId = pendingJson.data[0].id;

    const verifyRes = await fetch(`${API_BASE}/admin/hospitals/${pendingId}/verify`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'approved' }),
    });
    const verifyJson: any = await verifyRes.json();
    assert(
      verifyRes.status === 200 &&
        verifyJson.data?.verificationStatus === 'approved' &&
        verifyJson.data?.isVerified === true &&
        Boolean(verifyJson.data?.verifiedAt),
      'Admin PUT /api/admin/hospitals/:id/verify approves hospital and sets verifiedAt'
    );

    // Fraud Flags & Dismiss
    const flagsRes = await fetch(`${API_BASE}/admin/fraud-flags`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const flagsJson: any = await flagsRes.json();
    assert(
      flagsRes.status === 200 && Array.isArray(flagsJson.data) && flagsJson.data.length >= 1,
      'Admin GET /api/admin/fraud-flags lists active fraud flags'
    );
    const flagId = flagsJson.data[0].id;

    const dismissRes = await fetch(`${API_BASE}/admin/fraud-flags/${flagId}/dismiss`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const dismissJson: any = await dismissRes.json();
    assert(dismissRes.status === 200 && dismissJson.data?.dismissed === true, 'Admin PUT /api/admin/fraud-flags/:id/dismiss marks dismissed');

    const flagsAfterRes = await fetch(`${API_BASE}/admin/fraud-flags`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const flagsAfterJson: any = await flagsAfterRes.json();
    assert(
      !flagsAfterJson.data.some((f: any) => f.id === flagId),
      'Dismissed fraud flag no longer appears in active GET /api/admin/fraud-flags'
    );

    console.log('\n🏆 ALL ISSUE VERIFICATION CHECKS PASSED!\n');
  } finally {
    process.env.SUPABASE_URL = origSupabaseUrl;
    process.env.NODE_ENV = origNodeEnv;
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await new Promise<void>((resolve) => mockSupabaseServer.close(() => resolve()));
  }
}

run().catch((err) => {
  console.error('❌ Test suite failed:', err);
  process.exit(1);
});
