import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { createApp } from './app.js';
import { config } from './config/env.js';

import { socketService } from './services/socketService.js';

const app = createApp();
const server = http.createServer(app);

// Setup Socket.io
const io = new SocketIOServer(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

// Initialize socket service
socketService.init(io);

server.listen(config.port, () => {
  console.log(`
🩸 LifeLink Backend Server is running!
   📡 URL:     http://localhost:${config.port}
   🏥 Health:  http://localhost:${config.port}/api/health
   ⚡ Sockets: Ready for real-time tracking
   🌱 Mode:    ${config.nodeEnv}
  `);
});
