import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { localStore, saveLocalStore } from '../db/localStore.js';
import { socketService } from '../services/socketService.js';
import { canUserChatOnRequest } from '../services/chatPermissionService.js';
import { requireAuth, AuthRequest } from '../middleware/auth.js';

export const chatRouter = Router();

const SendMessageSchema = z.object({
  senderId: z.string().optional(),
  senderName: z.string().max(80, 'Sender name too long').optional(),
  // Strip HTML tags to prevent XSS if mobile renders raw content
  message: z.string()
    .min(1, 'Message cannot be empty')
    .max(1000, 'Message too long — max 1000 characters')
    .transform((s) => s.replace(/<[^>]*>/g, '').trim()),
});

const isUuid = (val?: string): boolean =>
  typeof val === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

// Persistent local fallback message store
const memoryMessages: Record<string, any[]> = localStore.messages;

// GET /api/chat/:requestId — Fetch chat history for a blood request
// [M1 FIX] — Requires authentication; only users with chat permission can read history
chatRouter.get('/:requestId', requireAuth, async (req: AuthRequest, res: Response) => {
  const requestId = String(req.params.requestId);
  const callerId = req.user!.id;

  // Apply the same permission check as POST
  const permission = await canUserChatOnRequest(requestId, callerId);
  if (!permission.allowed) {
    res.status(403).json({
      success: false,
      message: permission.reason || 'Chat restricted: You must accept this blood request to view messages.',
      code: 'CHAT_PERMISSION_DENIED',
    });
    return;
  }

  if (pool && isUuid(requestId)) {
    try {
      const result = await pool.query(
        `
        SELECT 
          id,
          request_id AS "requestId",
          sender_id AS "senderId",
          sender_name AS "senderName",
          message,
          created_at AS "createdAt"
        FROM messages
        WHERE request_id = $1
        ORDER BY created_at ASC;
      `,
        [requestId]
      );

      if (result.rows.length > 0) {
        res.json({
          success: true,
          data: result.rows,
          total: result.rows.length,
        });
        return;
      }
    } catch (err: any) {
      console.warn('⚠️ Error fetching messages from DB, using fallback:', err.message);
    }
  }

  const history = memoryMessages[requestId] || [];
  res.json({
    success: true,
    data: history,
    total: history.length,
  });
});

// POST /api/chat/:requestId — Send a message (persists & broadcasts via WebSocket)
// Requires authentication — sender identity comes from verified JWT
chatRouter.post('/:requestId', requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const requestId = String(req.params.requestId);
    const parsed = SendMessageSchema.parse(req.body);
    // Prefer JWT identity over body fields — prevents sender ID spoofing
    const senderId = req.user?.id || parsed.senderId || 'usr_anonymous';
    const senderName = parsed.senderName || req.user?.id || 'LifeLink Member';
    const message = parsed.message;
    const dbSenderId = isUuid(senderId) ? senderId : null;

    // Check chat permission ('all' vs 'accepted_only')
    const permission = await canUserChatOnRequest(requestId, senderId);
    if (!permission.allowed) {
      res.status(403).json({
        success: false,
        message: permission.reason || 'Chat restricted: You can only message after accepting this blood request.',
        code: 'CHAT_PERMISSION_DENIED',
      });
      return;
    }

    const newMessage = {
      id: `msg_${Date.now()}`,
      requestId,
      senderId,
      senderName,
      message,
      createdAt: new Date().toISOString(),
    };

    if (pool && isUuid(requestId)) {
      try {
        const insertRes = await pool.query(
          `
          INSERT INTO messages (request_id, sender_id, sender_name, message)
          VALUES ($1, $2, $3, $4)
          RETURNING id, created_at;
        `,
          [requestId, dbSenderId, senderName, message]
        );

        if (insertRes.rows.length > 0) {
          newMessage.id = insertRes.rows[0].id;
          newMessage.createdAt = insertRes.rows[0].created_at;
        }
      } catch (err: any) {
        console.warn('⚠️ Could not insert message into DB, using memory:', err.message);
      }
    }

    if (!memoryMessages[requestId]) {
      memoryMessages[requestId] = [];
    }
    memoryMessages[requestId].push(newMessage);
    saveLocalStore();

    // Broadcast message in real-time to the request chat room
    socketService.notifyRequestRoom(requestId, 'chat:message', newMessage);

    res.status(201).json({
      success: true,
      data: newMessage,
    });
  } catch (error) {
    next(error);
  }
});
