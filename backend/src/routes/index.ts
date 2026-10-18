import { Router } from 'express';
import { authRouter } from './auth.routes.js';
import { requestsRouter } from './requests.routes.js';
import { hospitalsRouter } from './hospitals.routes.js';
import { campsRouter } from './camps.routes.js';
import { donorsRouter } from './donors.routes.js';
import { chatRouter } from './chat.routes.js';
import { checkDatabaseConnection } from '../db/pool.js';

export const apiRouter = Router();

// Health check endpoint with database diagnostics
apiRouter.get('/health', async (_req, res) => {
  const dbHealth = await checkDatabaseConnection();

  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'lifelink-backend',
    version: '1.0.0',
    database: {
      connected: dbHealth.connected,
      engine: dbHealth.connected ? 'PostgreSQL + PostGIS' : 'Mock Memory Fallback',
      details: dbHealth.version || dbHealth.error || 'Awaiting Supabase DATABASE_URL',
    },
  });
});

// Mount modules
apiRouter.use('/auth', authRouter);
apiRouter.use('/requests', requestsRouter);
apiRouter.use('/hospitals', hospitalsRouter);
apiRouter.use('/camps', campsRouter);
apiRouter.use('/donors', donorsRouter);
apiRouter.use('/chat', chatRouter);
