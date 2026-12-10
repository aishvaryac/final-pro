import cookieParser from 'cookie-parser';
import express from 'express';
import {
  csrfOriginGuard,
  errorHandler,
  globalApiLimiter,
  helmetMiddleware,
  sanitizeNoSqlInjection,
} from './middleware/security.ts';
import { adminRouter, notificationRouter } from './routes/adminRoutes.ts';
import { aiRouter } from './routes/aiRoutes.ts';
import { assessmentRouter } from './routes/assessmentRoutes.ts';
import { authRouter } from './routes/authRoutes.ts';
import { complaintRouter } from './routes/complaintRoutes.ts';
import { initDatabase } from './store/repository.ts';

export async function createBackendApp() {
  const { engine } = await initDatabase();
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(helmetMiddleware);
  app.use(cookieParser());
  app.use(express.json({ limit: '6mb' }));
  app.use(sanitizeNoSqlInjection);

  const allowedOrigin = process.env.FRONTEND_ORIGIN?.trim();
  if (allowedOrigin) {
    app.use('/api', (req, res, next) => {
      if (req.headers.origin === allowedOrigin) {
        res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader(
          'Access-Control-Allow-Headers',
          'Content-Type, Authorization, X-Requested-With'
        );
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
      }
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
      next();
    });
  }

  app.use('/api', globalApiLimiter);
  app.use('/api', csrfOriginGuard);

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      database: engine,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/complaints', complaintRouter);
  app.use('/api/assessments', assessmentRouter);
  app.use('/api/ai', aiRouter);
  app.use('/api/notifications', notificationRouter);
  app.use('/api', adminRouter);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use(errorHandler);

  return { app, engine };
}
