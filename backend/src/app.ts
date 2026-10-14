import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { apiRouter } from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';

export function createApp(): Express {
  const app = express();

  // Security & utility middleware
  app.use(helmet());
  app.use(cors({ origin: '*' }));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Root welcome
  app.get('/', (_req, res) => {
    res.json({
      message: '🩸 LifeLink API Server',
      docs: '/api/health',
      version: '1.0.0',
    });
  });

  // Mount API
  app.use('/api', apiRouter);

  // Central error handling
  app.use(errorHandler);

  return app;
}
