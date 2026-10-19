import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { apiRouter } from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';

export function createApp(): Express {
  const app = express();

  // ── Security headers ──────────────────────────────────────────────────────
  app.use(helmet());

  // ── CORS — lock to app origin in production, open in dev ─────────────────
  const allowedOrigin = process.env.ALLOWED_ORIGIN || '*';
  app.use(cors({ origin: allowedOrigin }));

  // ── Body parsing — cap at 10 kb to block oversized payload attacks ────────
  app.use(express.json({ limit: '10kb' }));
  app.use(express.urlencoded({ extended: true, limit: '10kb' }));

  // ── Global rate limit — 200 requests per 15 min per IP (DoS baseline) ────
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 200,
      standardHeaders: true,
      legacyHeaders: false,
      message: { success: false, message: 'Too many requests, please try again later.' },
    })
  );

  // Root welcome
  app.get('/', (_req, res) => {
    res.json({
      message: '🩸 LifeLink API Server',
      docs: '/api/health',
      version: '1.2.0',
    });
  });

  // Mount API
  app.use('/api', apiRouter);

  // Central error handling
  app.use(errorHandler);

  return app;
}
