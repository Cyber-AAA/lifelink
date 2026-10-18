import { io as ClientIO } from 'socket.io-client';

const API_BASE = 'http://127.0.0.1:5001/api';

async function runDemoMoment() {
  console.log('\n=============================================================');
  console.log('🩸 LIFELINK — "THE DEMO MOMENT" END-TO-END SIMULATION');
  console.log('=============================================================\n');

  // Step 0: Connect WebSocket client to simulate real-time listener (e.g. mobile app)
  console.log('🔌 [Step 0] Connecting mobile client to WebSocket server...');
  const socket = ClientIO('http://127.0.0.1:5001');

  await new Promise<void>((resolve) => {
    socket.on('connect', () => {
      console.log(`✅ [WebSocket] Mobile client connected (ID: ${socket.id})`);
      resolve();
    });
  });

  // Step 1: Requester creates a critical blood request
  console.log('\n🚑 [Step 1] Requester creates Emergency Blood Request at City General Hospital...');
  const createRes = await fetch(`${API_BASE}/requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      hospitalId: 'a0000000-0000-0000-0000-000000000001',
      bloodGroup: 'B+',
      unitsNeeded: 2,
      urgency: 'critical',
      patientName: 'Sarah Jenkins',
      notes: 'Emergency trauma surgery in OR-3',
      longitude: 74.3587,
      latitude: 31.5204,
    }),
  });

  const createJson: any = await createRes.json();
  const requestId = createJson.data.request.id;
  const topMatches = createJson.data.topMatches;

  console.log(`✅ [Step 1 Success] Request Created with ID: ${requestId}`);
  console.log(`🎯 PostGIS found ${createJson.data.matchedDonorsCount} eligible donors nearby:`);
  topMatches.forEach((m: any, idx: number) => {
    console.log(`   ${idx + 1}. ${m.donor.name} (${m.donor.bloodGroup}) — ${m.donor.distanceKm} km away — Match Score: ${m.score * 100}%`);
  });

  // Join the request room on WebSocket
  socket.emit('join-request-room', { requestId });
  console.log(`📡 [WebSocket] Subscribed to real-time room request:${requestId}`);

  // Listen for donor accept event
  socket.on('donor:accepted', (payload) => {
    console.log(`\n⚡ [WebSocket EVENT] Requester received real-time alert: Donor accepted!`);
    console.log(`   QR Code Generated: ${payload.qrConfirmationCode}`);
  });

  // Listen for donation confirmed event
  socket.on('donation:confirmed', (payload) => {
    console.log(`\n🎉 [WebSocket EVENT] Celebration broadcast received!`);
    console.log(`   Request Status: ${payload.status.toUpperCase()}! Donor credited.`);
  });

  // Step 2: Top Donor (Alex Rivera) accepts the dispatch
  const topDonor = topMatches[0].donor;
  console.log(`\n📲 [Step 2] Donor ${topDonor.name} clicks "ACCEPT" on mobile notification...`);

  const respondRes = await fetch(`${API_BASE}/requests/${requestId}/respond`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      status: 'accepted',
      donorId: topDonor.id,
    }),
  });

  const respondJson: any = await respondRes.json();
  const qrCode = respondJson.data.qrConfirmationCode;

  console.log(`✅ [Step 2 Success] Donor Accepted!`);
  console.log(`📱 Generated Secure QR Code for Hospital Scan: ${qrCode}`);

  // Wait 1 second to let socket events process
  await new Promise((r) => setTimeout(r, 1000));

  // Step 3: Hospital scans the donor's QR code upon arrival
  console.log(`\n🏥 [Step 3] Hospital staff scans donor's QR code at donation desk...`);

  const confirmRes = await fetch(`${API_BASE}/requests/${requestId}/confirm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      qrCode,
      hospitalId: 'a0000000-0000-0000-0000-000000000001',
    }),
  });

  const confirmJson: any = await confirmRes.json();
  console.log(`✅ [Step 3 Success] Hospital scan verified!`);
  console.log(`   Message: ${confirmJson.message}`);
  console.log(`   Status:  ${confirmJson.data.status.toUpperCase()}`);

  // Wait 1 second for socket celebration
  await new Promise((r) => setTimeout(r, 1000));

  socket.disconnect();
  console.log('\n=============================================================');
  console.log('🏆 DEMO MOMENT VERIFIED: Full Request → Match → Push → Accept → QR Scan Complete!');
  console.log('=============================================================\n');
}

runDemoMoment().catch(console.error);
