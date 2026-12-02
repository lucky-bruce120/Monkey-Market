import path from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import { ensureSeeded } from './db/init.js';
import { apiLimiter, csrfProtection, errorHandler, notFoundHandler, securityHeaders } from './middleware/security.js';
import { apiRoutes, webhookRoutes } from './routes/index.js';
import { openapi } from './swagger/openapi.js';

void ensureSeeded();

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: false }));
  app.use(securityHeaders);
  app.use(cors({
    origin(origin, callback) {
      if (!origin || env.corsOrigins.includes(origin)) return callback(null, true);
      return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
  }));
  app.use(cookieParser());

  // Stripe requires the untouched raw body for signature verification.
  app.use('/api/webhooks/stripe', express.raw({ type: 'application/json', limit: '1mb' }));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads'), { maxAge: '7d', immutable: true }));
  app.use('/api/webhooks', webhookRoutes);
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapi, { customSiteTitle: 'Monkey Market API' }));
  app.get('/openapi.json', (_req, res) => res.json(openapi));
  app.use('/api', apiLimiter, csrfProtection, apiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
