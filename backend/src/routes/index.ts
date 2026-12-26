import { Router } from 'express';
import { authRouter } from './auth.routes.js';
import { requestsRouter } from './requests.routes.js';
import { hospitalsRouter } from './hospitals.routes.js';
import { campsRouter } from './camps.routes.js';
import { donorsRouter } from './donors.routes.js';
import { chatRouter } from './chat.routes.js';
import { certificatesRouter } from './certificates.routes.js';
import { compatibilityRouter } from './compatibility.routes.js';
import { notificationsRouter } from './notifications.routes.js';
import { adminRouter } from './admin.routes.js';
import { checkDatabaseConnection } from '../db/pool.js';
import { getLocalStoreInfo } from '../db/localStore.js';

export const apiRouter = Router();

// Health check endpoint with database diagnostics
apiRouter.get('/health', async (_req, res) => {
  const dbHealth = await checkDatabaseConnection();
  const localInfo = getLocalStoreInfo();

  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'lifelink-backend',
    version: '1.2.0',
    database: {
      connected: dbHealth.connected,
      engine: dbHealth.connected
        ? 'PostgreSQL + PostGIS'
        : localInfo.enabled
          ? 'Persistent Local Fallback (JSON)'
          : 'Mock Memory Fallback',
      persistent: dbHealth.connected || localInfo.enabled,
      details: dbHealth.version || dbHealth.error || 'Awaiting Supabase DATABASE_URL',
    },
    features: [
      'P2P Donor Matching (PostGIS)',
      '90-Day Medical Cooldown Tracker',
      '1-Tap Emergency SOS Panic Beacon',
      'Digital Donor Certificates & Social Share',
      'Donation Camp RSVP & Roster Booking',
      'Smart Blood Compatibility Triage',
      'Expo Push Notifications Gateway',
      'Real-time WebSocket Chat & GPS Tracking',
      'Admin Moderation & Hospital Verification',
    ],
  });
});

// Mount modules
apiRouter.use('/auth', authRouter);
apiRouter.use('/requests', requestsRouter);
apiRouter.use('/hospitals', hospitalsRouter);
apiRouter.use('/camps', campsRouter);
apiRouter.use('/donors', donorsRouter);
apiRouter.use('/chat', chatRouter);
apiRouter.use('/certificates', certificatesRouter);
apiRouter.use('/compatibility', compatibilityRouter);
apiRouter.use('/notifications', notificationsRouter);
apiRouter.use('/admin', adminRouter);
