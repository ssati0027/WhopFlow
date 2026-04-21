// Vercel Cron: Media Processor (every 5 min)
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { runMediaProcessor } from '../../src/jobs/scheduler';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const authHeader = req.headers.authorization;
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    if (process.env.NODE_ENV === 'production' && process.env.CRON_SECRET) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
  }

  try {
    await runMediaProcessor();
    res.status(200).json({ success: true, job: 'media-processor', timestamp: new Date().toISOString() });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
}
