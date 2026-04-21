// Vercel Cron: Auto Publisher (every 10 min)
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { runAutoPublisher } from '../../src/jobs/scheduler';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const authHeader = req.headers.authorization;
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    if (process.env.NODE_ENV === 'production' && process.env.CRON_SECRET) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
  }

  try {
    await runAutoPublisher();
    res.status(200).json({ success: true, job: 'auto-publisher', timestamp: new Date().toISOString() });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
}
