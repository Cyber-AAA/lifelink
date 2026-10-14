import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { createApp } from './app.js';
import { config } from './config/env.js';

const app = createApp();
const server = http.createServer(app);

// Setup Socket.io
const io = new SocketIOServer(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

io.on('connection', (socket) => {
  console.log(`⚡ Client connected via WebSocket: ${socket.id}`);

  // Join a specific request tracking room
  socket.on('join-request-room', ({ requestId }) => {
    socket.join(`request:${requestId}`);
    console.log(`User joined request room: request:${requestId}`);
  });

  // Handle donor status updates in real-time
  socket.on('update-donor-status', (payload) => {
    io.to(`request:${payload.requestId}`).emit('donor-status-changed', payload);
  });

  socket.on('disconnect', () => {
    console.log(`🔌 Client disconnected: ${socket.id}`);
  });
});

server.listen(config.port, () => {
  console.log(`
🩸 LifeLink Backend Server is running!
   📡 URL:     http://localhost:${config.port}
   🏥 Health:  http://localhost:${config.port}/api/health
   ⚡ Sockets: Ready for real-time tracking
   🌱 Mode:    ${config.nodeEnv}
  `);
});
