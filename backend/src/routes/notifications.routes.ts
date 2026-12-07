import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { notificationService } from '../services/notificationService.js';
import { requireAuth, AuthRequest } from '../middleware/auth.js';

export const notificationsRouter = Router();

const PushTokenSchema = z.object({
  pushToken: z.string().min(10, 'Valid Expo push token is required'),
});

// POST /api/notifications/push-token — Register mobile Expo push token for background sirens
// [H1 FIX] — Requires authentication; userId is always taken from the verified JWT
notificationsRouter.post('/push-token', requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { pushToken } = PushTokenSchema.parse(req.body);
    const userId = req.user!.id;  // [H1] Never trust body.userId

    await notificationService.registerPushToken(userId, pushToken);

    res.json({
      success: true,
      message: 'Mobile push token registered successfully. Device is ready for background emergency sirens.',
      data: {
        userId,
        pushTokenRegistered: true,
      },
    });
  } catch (error) {
    next(error);
  }
});
