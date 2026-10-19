import { Server as SocketIOServer } from 'socket.io';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

class SocketService {
  private io: SocketIOServer | null = null;
  private connectedUsers: Map<string, string> = new Map(); // userId -> socketId

  /**
   * Initialize Socket.io with the HTTP server
   */
  init(ioInstance: SocketIOServer): void {
    this.io = ioInstance;

    this.io.on('connection', (socket) => {
      console.log(`⚡ Client connected via WebSocket: ${socket.id}`);

      // [H4 FIX] — User MUST supply a valid JWT; client-provided userId is no longer trusted
      socket.on('register-user', ({ token }: { token: string }) => {
        if (!token) {
          socket.emit('auth:error', { message: 'Authentication token required to register socket.' });
          return;
        }
        try {
          const decoded = jwt.verify(token, config.jwtSecret) as { id: string };
          const userId = decoded.id;
          this.connectedUsers.set(userId, socket.id);
          socket.join(`user:${userId}`);
          socket.emit('auth:success', { userId });
          console.log(`👤 User verified and registered on socket: ${userId} (${socket.id})`);
        } catch (_err) {
          socket.emit('auth:error', { message: 'Invalid or expired authentication token.' });
        }
      });

      // Join a live tracking room for an emergency request
      socket.on('join-request-room', ({ requestId }: { requestId: string }) => {
        if (requestId) {
          socket.join(`request:${requestId}`);
          console.log(`📡 Socket ${socket.id} joined room request:${requestId}`);
        }
      });

      // Leave a tracking room
      socket.on('leave-request-room', ({ requestId }: { requestId: string }) => {
        if (requestId) {
          socket.leave(`request:${requestId}`);
          console.log(`👋 Socket ${socket.id} left room request:${requestId}`);
        }
      });

      // Donor updates status (e.g. en_route, arrived, donating)
      socket.on('update-donor-status', (payload: { requestId: string; donorId: string; status: string }) => {
        if (payload.requestId) {
          this.notifyRequestRoom(payload.requestId, 'donor-status-changed', payload);
        }
      });

      // Real-time In-App Chat: Send message in request room
      socket.on('chat:send', async (payload: { requestId: string; senderId: string; senderName: string; message: string }) => {
        if (!payload.requestId || !payload.message) return;

        // Input guards — match HTTP validation, strip HTML to prevent XSS
        const rawMessage = String(payload.message).replace(/<[^>]*>/g, '').trim();
        if (!rawMessage || rawMessage.length > 1000) {
          socket.emit('chat:error', { code: 'INVALID_MESSAGE', message: 'Message must be 1–1000 characters.' });
          return;
        }

        const { canUserChatOnRequest } = await import('./chatPermissionService.js');
        const permission = await canUserChatOnRequest(payload.requestId, payload.senderId);
        if (!permission.allowed) {
          socket.emit('chat:error', {
            requestId: payload.requestId,
            message: permission.reason || 'Chat restricted: You can only message after accepting this blood request.',
            code: 'CHAT_PERMISSION_DENIED',
          });
          return;
        }

        const isUuid = (val?: string) =>
          typeof val === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

        const msgObj: Record<string, any> = {
          id: `msg_${Date.now()}`,
          requestId: payload.requestId,
          senderId: payload.senderId,
          senderName: payload.senderName,
          message: rawMessage, // use sanitized message
          createdAt: new Date().toISOString(),
        };

        // Persist message to DB so chat history survives reconnects
        const { pool } = await import('../db/pool.js');
        if (pool && isUuid(payload.requestId)) {
          try {
            const dbSenderId = isUuid(payload.senderId) ? payload.senderId : null;
            const insertRes = await pool.query(
              `INSERT INTO messages (request_id, sender_id, sender_name, message)
               VALUES ($1, $2, $3, $4)
               RETURNING id, created_at;`,
              [payload.requestId, dbSenderId, payload.senderName, rawMessage]
            );
            if (insertRes.rows.length > 0) {
              msgObj.id = insertRes.rows[0].id;
              msgObj.createdAt = insertRes.rows[0].created_at;
            }
          } catch (err: any) {
            console.warn('⚠️ Could not persist socket chat message to DB:', err.message);
          }
        }

        this.notifyRequestRoom(payload.requestId, 'chat:message', msgObj);
      });

      // Real-time In-App Chat: Typing indicator
      socket.on('chat:typing', (payload: { requestId: string; senderName?: string; userName?: string; isTyping: boolean }) => {
        if (payload.requestId) {
          const normalized = {
            requestId: payload.requestId,
            userName: payload.userName || payload.senderName || 'Anonymous',
            isTyping: payload.isTyping,
          };
          socket.to(`request:${payload.requestId}`).emit('chat:typing', normalized);
        }
      });

      socket.on('disconnect', () => {
        // Remove from connected users map
        for (const [userId, sockId] of this.connectedUsers.entries()) {
          if (sockId === socket.id) {
            this.connectedUsers.delete(userId);
            break;
          }
        }
        console.log(`🔌 Client disconnected: ${socket.id}`);
      });
    });
  }

  /**
   * Broadcast an alert to all subscribers of a specific request room
   */
  notifyRequestRoom(requestId: string, event: string, data: any): void {
    if (this.io) {
      this.io.to(`request:${requestId}`).emit(event, data);
      console.log(`📢 [Socket] Broadcast '${event}' to room request:${requestId}`);
    }
  }

  /**
   * Direct alert to a specific user/donor
   */
  notifyUser(userId: string, event: string, data: any): void {
    if (this.io) {
      this.io.to(`user:${userId}`).emit(event, data);
      console.log(`📲 [Socket] Sent '${event}' to user ${userId}`);
    }
  }

  /**
   * Broadcast emergency alert to matched donors
   */
  broadcastEmergencyAlert(request: any, matchedDonors: any[]): void {
    if (this.io) {
      // 1. Alert the request room (requester)
      this.notifyRequestRoom(request.id, 'emergency:dispatched', {
        request,
        matchedDonorsCount: matchedDonors.length,
      });

      // 2. Direct alert to each matched donor's private socket channel
      matchedDonors.forEach((match) => {
        const donorId = match.donor?.id || match.id;
        this.notifyUser(donorId, 'emergency:alert', {
          request,
          score: match.score,
          distanceKm: match.donor?.distanceKm,
        });
      });

      // 3. Global broadcast for public feed/map listener
      this.io.emit('emergency:new', {
        id: request.id,
        hospitalId: request.hospitalId,
        bloodGroup: request.bloodGroup,
        urgency: request.urgency,
        unitsNeeded: request.unitsNeeded,
        createdAt: request.createdAt,
      });
    }
  }

  /**
   * Broadcast high-priority 1-Tap SOS siren to all connected mobile clients
   */
  broadcastEmergencySOS(payload: any): void {
    if (this.io) {
      this.io.emit('emergency:sos', payload);
      this.io.emit('emergency:new', {
        id: payload.sosId,
        bloodGroup: payload.bloodGroup,
        urgency: 'critical',
        unitsNeeded: payload.unitsNeeded,
        createdAt: payload.timestamp,
      });
      console.log(`🚨 [Socket] GLOBAL EMERGENCY SOS SIREN BROADCAST: ${payload.bloodGroup} needed immediately!`);
    }
  }
}

export const socketService = new SocketService();
