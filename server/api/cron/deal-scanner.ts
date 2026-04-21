// Vercel Cron: Deal Scanner (every 15 min)
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { runDealScanner } from '../../src/jobs/scheduler';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Verify this is a cron request
  const authHeader = req.headers.authorization;
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    // Allow without auth in dev
    if (process.env.NODE_ENV === 'production' && process.env.CRON_SECRET) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
  }

  try {
    await runDealScanner();
    res.status(200).json({ success: true, job: 'deal-scanner', timestamp: new Date().toISOString() });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
}
