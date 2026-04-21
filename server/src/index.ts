// =============================================
// WhopFlow Server — Main Entry Point
// =============================================

import express from 'express';
import cors from 'cors';
import { env } from './config/env';
import { startCronJobs } from './jobs/scheduler';
import { createLogger } from './utils/logger';

// Routes
import authRoutes from './routes/auth';
import dealsRoutes from './routes/deals';
import pipelineRoutes from './routes/pipeline';
import analyticsRoutes from './routes/analytics';
import settingsRoutes from './routes/settings';

const log = createLogger('Server');
const app = express();

// ---- Middleware ----
app.use(cors({
  origin: '*', // In production, restrict to your mobile app's domain
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({ limit: '50mb' }));

// ---- Health Check ----
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    version: '1.0.0',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    environment: env.NODE_ENV,
  });
});

// ---- API Routes ----
app.use('/api/auth', authRoutes);
app.use('/api/deals', dealsRoutes);
app.use('/api/pipeline', pipelineRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/settings', settingsRoutes);

// ---- Error Handler ----
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  log.error('Unhandled error', { error: err.message, stack: err.stack });
  res.status(500).json({ error: 'Internal server error' });
});

// ---- Start Server (only when not on Vercel) ----
const isVercel = process.env.VERCEL === '1';

if (!isVercel) {
  const PORT = parseInt(env.PORT);

  app.listen(PORT, () => {
    console.log('');
    console.log('  ╔══════════════════════════════════════╗');
    console.log('  ║                                      ║');
    console.log('  ║   🚀 WhopFlow Automation Engine      ║');
    console.log('  ║                                      ║');
    console.log(`  ║   Port: ${PORT}                          ║`);
    console.log(`  ║   Mode: ${env.NODE_ENV.padEnd(26)}║`);
    console.log('  ║                                      ║');
    console.log('  ╚══════════════════════════════════════╝');
    console.log('');

    // Start cron jobs only locally (Vercel uses its own cron system)
    startCronJobs();

    log.success(`Server running on http://localhost:${PORT}`);
    log.info('API endpoints:');
    log.info('  GET  /health');
    log.info('  POST /api/auth/whop/connect');
    log.info('  GET  /api/auth/tiktok/auth-url');
    log.info('  GET  /api/auth/youtube/auth-url');
    log.info('  GET  /api/auth/instagram/auth-url');
    log.info('  GET  /api/deals');
    log.info('  GET  /api/pipeline');
    log.info('  GET  /api/analytics/overview');
    log.info('  GET  /api/settings/accounts');
  });
}

export default app;
