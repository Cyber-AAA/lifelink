import { Router } from 'express';
import { authRouter } from './auth.routes.js';
import { requestsRouter } from './requests.routes.js';
import { hospitalsRouter } from './hospitals.routes.js';
import { campsRouter } from './camps.routes.js';

export const apiRouter = Router();

// Health check endpoint
apiRouter.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'lifelink-backend',
    version: '1.0.0',
  });
});

// Mount modules
apiRouter.use('/auth', authRouter);
apiRouter.use('/requests', requestsRouter);
apiRouter.use('/hospitals', hospitalsRouter);
apiRouter.use('/camps', campsRouter);
