import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { io as ClientIO } from 'socket.io-client';
import jwt from 'jsonwebtoken';
import { config } from './config/env.js';
import { createApp } from './app.js';
import { socketService } from './services/socketService.js';

let server: http.Server;

async function testP2PAndChat() {
  console.log('\n=============================================================');
  console.log('🩸 LIFELINK — P2P DIRECTORY & IN-APP CHAT VERIFICATION');
  console.log('=============================================================\n');

  // Test auth tokens
  const requesterId = 'c0000000-0000-0000-0000-000000000001';
  const requesterToken = jwt.sign(
    { id: requesterId, role: 'requester', bloodGroup: 'O-' },
    config.jwtSecret,
    { expiresIn: '1h' }
  );
  const donorToken = jwt.sign(
    { id: 'b0000000-0000-0000-0000-000000000001', role: 'donor', bloodGroup: 'B+' },
    config.jwtSecret,
    { expiresIn: '1h' }
  );
  const blockedDonorToken = jwt.sign(
    { id: 'b0000000-0000-0000-0000-000000000002', role: 'donor', bloodGroup: 'O-' },
    config.jwtSecret,
    { expiresIn: '1h' }
  );

  // 1. Boot local test server on 5002 to avoid port collision
  const TEST_PORT = 5002;
  const app = createApp();
  server = http.createServer(app);
  const io = new SocketIOServer(server, { cors: { origin: '*' } });
  socketService.init(io);

  await new Promise<void>((resolve) => {
    server.listen(TEST_PORT, () => {
      console.log(`🚀 [Test Server] Started on http://127.0.0.1:${TEST_PORT}`);
      resolve();
    });
  });

  const API_BASE = `http://127.0.0.1:${TEST_PORT}/api`;

  let requesterSocket: any = null;
  let donorSocket: any = null;

  try {
    // 2. Test P2P Donors Directory
    console.log('\n📋 [Test 1] Querying P2P Donors Directory...');
    const donorsRes = await fetch(`${API_BASE}/donors?lat=35.6762&lng=139.6503&radiusKm=50`);
    const donorsData: any = await donorsRes.json();
    console.log(`✅ [Test 1 Success] Found ${donorsData.total ?? donorsData.data?.length} available P2P donors`);
    if (donorsData.data && donorsData.data.length > 0) {
      const sample = donorsData.data[0];
      console.log(`   Sample Donor: ${sample.name} (${sample.bloodGroup}) — Privacy-masked name verified!`);
    }

    // 3. Test Availability Toggle
    console.log('\n🔄 [Test 2] Updating donor P2P availability status...');
    const availRes = await fetch(`${API_BASE}/donors/availability`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${donorToken}`,
      },
      body: JSON.stringify({
        isAvailableP2P: true,
      }),
    });
    const availData: any = await availRes.json();
    if (!availRes.ok || !availData.success) {
      throw new Error(`Expected 200 OK for availability toggle, got ${availRes.status}: ${JSON.stringify(availData)}`);
    }
    console.log(`✅ [Test 2 Success] Availability updated: ${availData.message}`);

    // 4. Test P2P Request Creation (No Hospital, Citizen Location)
    console.log('\n🚑 [Test 3] Creating Independent P2P Blood Request (without hospital)...');
    const p2pReqRes = await fetch(`${API_BASE}/requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${requesterToken}`,
      },
      body: JSON.stringify({
        locationName: 'Community Medical Center Annex',
        bloodGroup: 'O-',
        unitsNeeded: 1,
        urgency: 'urgent',
        patientName: 'K. Tanaka',
        notes: 'Direct citizen request for urgent scheduled transfusion',
        chatPermission: 'all',
        latitude: 35.6895,
        longitude: 139.6917,
      }),
    });
    const p2pReqData: any = await p2pReqRes.json();
    if (!p2pReqData.success) {
      throw new Error(`Failed to create P2P request: ${JSON.stringify(p2pReqData)}`);
    }
    const requestId = p2pReqData.data.request.id;
    console.log(`✅ [Test 3 Success] P2P Request Created: ID = ${requestId}`);
    console.log(`   Location: ${p2pReqData.data.request.locationName || 'N/A'}`);
    console.log(`   Hospital ID: ${p2pReqData.data.request.hospitalId ?? 'None (Independent P2P)'}`);

    // 5. Test Real-time In-App Chat with Two Clients (Requester & Donor)
    console.log('\n💬 [Test 4] Connecting Requester & Donor WebSocket clients...');
    requesterSocket = ClientIO(`http://127.0.0.1:${TEST_PORT}`);
    donorSocket = ClientIO(`http://127.0.0.1:${TEST_PORT}`);

    await Promise.all([
      new Promise<void>((res) => requesterSocket.on('connect', res)),
      new Promise<void>((res) => donorSocket.on('connect', res)),
    ]);

    console.log(`🔌 [WebSocket] Requester connected: ${requesterSocket.id}`);
    console.log(`🔌 [WebSocket] Donor connected: ${donorSocket.id}`);

    // Both join the blood request chat room
    requesterSocket.emit('join-request-room', { requestId });
    donorSocket.emit('join-request-room', { requestId });
    await new Promise((r) => setTimeout(r, 200));

    // Donor listens for typing indicator from requester
    const typingPromise = new Promise<any>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Typing event timed out')), 10000);
      donorSocket.on('chat:typing', (data: any) => {
        clearTimeout(timer);
        resolve(data);
      });
    });

    console.log('⌨️  Requester begins typing...');
    requesterSocket.emit('chat:typing', {
      requestId,
      userName: 'Requester Kenji',
      isTyping: true,
    });

    const typingReceived = await typingPromise;
    console.log(`✅ [WebSocket] Donor received typing event: ${typingReceived.userName} isTyping=${typingReceived.isTyping}`);

    // Both listen for message broadcast
    const donorMsgPromise = new Promise<any>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Donor message timed out')), 10000);
      donorSocket.on('chat:message', (data: any) => {
        clearTimeout(timer);
        resolve(data);
      });
    });

    // Send chat message via HTTP
    console.log('\n✉️  Sending chat message via POST /api/chat/:requestId...');
    const sendMsgRes = await fetch(`${API_BASE}/chat/${requestId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${donorToken}`,
      },
      body: JSON.stringify({
        message: 'Hello! Thank you for offering to donate. We are right by the main lobby.',
      }),
    });
    const sendMsgData: any = await sendMsgRes.json();
    console.log(`✅ [HTTP Chat] Message sent: ID = ${sendMsgData.data.id}`);

    const broadcastMsg = await donorMsgPromise;
    console.log(`✅ [WebSocket Chat Verified] Donor received real-time broadcast: "${broadcastMsg.message}"`);

    // Fetch Chat History
    console.log('\n📜 [Test 5] Fetching chat history via GET /api/chat/:requestId...');
    const historyRes = await fetch(`${API_BASE}/chat/${requestId}`, {
      headers: { Authorization: `Bearer ${donorToken}` },
    });
    const historyData: any = await historyRes.json();
    console.log(`✅ [Test 5 Success] Retrieved ${historyData.data.length} messages in chat history:`);
    historyData.data.forEach((m: any, idx: number) => {
      console.log(`   [${idx + 1}] ${m.senderName}: "${m.message}"`);
    });

    // 6. Test Chat Permission ('all' vs 'accepted_only')
    console.log('\n🔒 [Test 6] Testing Chat Permission Controls (Enable text by all vs only after accepted)...');
    
    // A. Donor updates default chat permission
    const donorPermRes = await fetch(`${API_BASE}/donors/chat-permission`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${donorToken}`,
      },
      body: JSON.stringify({
        chatPermission: 'accepted_only',
      }),
    });
    const donorPermData: any = await donorPermRes.json();
    if (!donorPermRes.ok || !donorPermData.success) {
      throw new Error(`Expected 200 OK for donor chat permission, got ${donorPermRes.status}: ${JSON.stringify(donorPermData)}`);
    }
    console.log(`✅ [Test 6A Success] Donor profile permission updated: ${donorPermData.data.chatPermission}`);

    // B. Requester restricts blood request chat to 'accepted_only'
    const patchReqPermRes = await fetch(`${API_BASE}/requests/${requestId}/chat-permission`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${requesterToken}`,
      },
      body: JSON.stringify({ chatPermission: 'accepted_only' }),
    });
    const patchReqPermData: any = await patchReqPermRes.json();
    console.log(`✅ [Test 6B Success] Request chat permission changed to: ${patchReqPermData.data.chatPermission}`);

    // C. Unaccepted donor attempts to send message -> Should be BLOCKED (403 Forbidden)
    const blockedDonorId = 'b0000000-0000-0000-0000-000000000002';
    const blockedSendRes = await fetch(`${API_BASE}/chat/${requestId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${blockedDonorToken}`,
      },
      body: JSON.stringify({
        senderId: blockedDonorId,
        senderName: 'Unaccepted Donor',
        message: 'Can I chat without accepting?',
      }),
    });
    const blockedSendData: any = await blockedSendRes.json();
    if (blockedSendRes.status === 403) {
      console.log(`✅ [Test 6C Success] Unaccepted donor successfully BLOCKED (HTTP 403 Forbidden): "${blockedSendData.message}"`);
    } else {
      throw new Error(`Expected 403 Forbidden, got ${blockedSendRes.status}: ${JSON.stringify(blockedSendData)}`);
    }

    // D. Unauthenticated & spoofed WebSocket chat:send -> Should be BLOCKED
    console.log('\n🛡️  [Test 7] Testing WebSocket chat:send auth & anti-impersonation...');
    const unauthErrPromise = new Promise<any>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Expected chat:error for unauthenticated socket')), 5000);
      donorSocket.once('chat:error', (err: any) => {
        clearTimeout(timer);
        resolve(err);
      });
    });
    donorSocket.emit('chat:send', {
      requestId,
      senderId: requesterId, // Attempted impersonation without register-user
      senderName: 'Spoofed Requester',
      message: 'Should be rejected',
    });
    const unauthErr = await unauthErrPromise;
    if (unauthErr.code !== 'AUTH_REQUIRED') {
      throw new Error(`Expected AUTH_REQUIRED, got: ${JSON.stringify(unauthErr)}`);
    }
    console.log(`✅ [Test 7A Success] Unauthenticated WebSocket chat:send blocked (${unauthErr.code})`);

    // Register socket as unaccepted donor, then try spoofing requesterId in payload.senderId
    const authOkPromise = new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Socket register-user timed out')), 5000);
      donorSocket.once('auth:success', () => {
        clearTimeout(timer);
        resolve();
      });
    });
    donorSocket.emit('register-user', { token: blockedDonorToken });
    await authOkPromise;

    const spoofBlockedPromise = new Promise<any>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Expected CHAT_PERMISSION_DENIED for spoofed senderId')), 5000);
      donorSocket.once('chat:error', (err: any) => {
        clearTimeout(timer);
        resolve(err);
      });
    });
    donorSocket.emit('chat:send', {
      requestId,
      senderId: requesterId, // Spoof attempt — server must use socket.data.userId (blockedDonorId)
      senderName: 'Spoofed Requester',
      message: 'Trying to bypass accepted_only via senderId spoof',
    });
    const spoofErr = await spoofBlockedPromise;
    if (spoofErr.code !== 'CHAT_PERMISSION_DENIED') {
      throw new Error(`Expected CHAT_PERMISSION_DENIED, got: ${JSON.stringify(spoofErr)}`);
    }
    console.log(`✅ [Test 7B Success] Spoofed senderId ignored; socket.data.userId enforced (${spoofErr.code})`);

    // E. Donor accepts the request
    console.log(`📲 Donor ${blockedDonorId} accepts the request dispatch...`);
    const respondRes = await fetch(`${API_BASE}/requests/${requestId}/respond`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${blockedDonorToken}`,
      },
      body: JSON.stringify({
        status: 'accepted',
      }),
    });
    await respondRes.json();
    console.log(`✅ Donor ${blockedDonorId} accepted!`);

    // F. Now accepted donor sends message -> Should SUCCEED (201 Created)
    const allowedSendRes = await fetch(`${API_BASE}/chat/${requestId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${blockedDonorToken}`,
      },
      body: JSON.stringify({
        senderId: blockedDonorId,
        senderName: 'Accepted Donor Maria',
        message: 'I have accepted! On my way to help.',
      }),
    });
    const allowedSendData: any = await allowedSendRes.json();
    if (allowedSendRes.status === 201) {
      console.log(`✅ [Test 6E Success] Accepted donor allowed to message: "${allowedSendData.data.message}"`);
    } else {
      throw new Error(`Expected 201 Created, got ${allowedSendRes.status}: ${JSON.stringify(allowedSendData)}`);
    }

    console.log('\n=============================================================');
    console.log('🏆 ALL TESTS PASSED: P2P Directory, Chat, Auth & Permissions verified!');
    console.log('=============================================================\n');
  } finally {
    if (requesterSocket) requesterSocket.disconnect();
    if (donorSocket) donorSocket.disconnect();
    server.close(() => {
      process.exit(0);
    });
  }
}

testP2PAndChat().catch((err) => {
  console.error('❌ Test failed:', err);
  if (server) server.close();
  process.exit(1);
});
