import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { healthRoutes } from './routes/healthRoutes.js';
import { profileRoutes } from './routes/profileRoutes.js';
import { searchRoutes } from './routes/searchRoutes.js';
import { interestRoutes } from './routes/interestRoutes.js';
import { socialRoutes } from './routes/socialRoutes.js';
import { adminRoutes } from './routes/adminRoutes.js';
import { uploadRoutes } from './routes/uploadRoutes.js';
import { contentRoutes } from './routes/contentRoutes.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(express.json({ limit: '1mb' }));
  app.use(
    cors({
      origin: process.env.TRUSTED_CORS_ORIGIN?.split(',').map((origin) => origin.trim()),
      credentials: true
    })
  );
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 300,
      standardHeaders: 'draft-8',
      legacyHeaders: false
    })
  );

  app.use('/api/health', healthRoutes);
  app.use('/api/profiles', profileRoutes);
  app.use('/api/search', searchRoutes);
  app.use('/api/interests', interestRoutes);
  app.use('/api/social', socialRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/uploads', uploadRoutes);
  app.use('/api/content', contentRoutes);

  app.use((error, req, res, next) => {
    const status = error.statusCode || 500;
    if (status === 500) {
      console.error(error);
    }
    res.status(status).json({
      error: status === 500 ? 'Internal server error' : error.message
    });
  });

  return app;
}
