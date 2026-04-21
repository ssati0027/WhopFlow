// =============================================
// Pipeline Routes — Media queue management
// =============================================

import { Router, Request, Response } from 'express';
import supabase from '../db/supabase';

const router = Router();

// List pipeline items
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = req.query.userId as string;

    const { data, error } = await supabase
      .from('media_queue')
      .select('*, deals(title, community_name, payout_amount), publications(platform, status, platform_post_url)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(30);

    if (error) throw error;

    // Calculate stats
    const stats = {
      downloading: 0,
      scheduled: 0,
      live: 0,
      total: data?.length || 0,
    };

    for (const item of data || []) {
      if (['pending', 'downloading', 'generating', 'editing'].includes(item.status)) stats.downloading++;
      else if (item.status === 'ready') stats.scheduled++;
      else if (['publishing', 'published'].includes(item.status)) stats.live++;
    }

    res.json({ data: data || [], stats });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Pause a queue item
router.post('/:id/pause', async (req: Request, res: Response) => {
  try {
    await supabase
      .from('media_queue')
      .update({ status: 'pending' })
      .eq('id', req.params.id);

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Resume a queue item
router.post('/:id/resume', async (req: Request, res: Response) => {
  try {
    await supabase
      .from('media_queue')
      .update({ status: 'pending', retry_count: 0, error_message: null })
      .eq('id', req.params.id);

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Pause all automation for a user
router.post('/pause-all', async (req: Request, res: Response) => {
  try {
    const { userId } = req.body;

    await supabase
      .from('users')
      .update({ automation_enabled: false })
      .eq('id', userId);

    res.json({ success: true, message: 'Automation paused' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Resume all automation
router.post('/resume-all', async (req: Request, res: Response) => {
  try {
    const { userId } = req.body;

    await supabase
      .from('users')
      .update({ automation_enabled: true })
      .eq('id', userId);

    res.json({ success: true, message: 'Automation resumed' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
