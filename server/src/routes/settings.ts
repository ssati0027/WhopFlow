// =============================================
// Settings Routes — Accounts, preferences
// =============================================

import { Router, Request, Response } from 'express';
import supabase from '../db/supabase';

const router = Router();

// Get connected accounts
router.get('/accounts', async (req: Request, res: Response) => {
  try {
    const userId = req.query.userId as string;

    // Whop connection
    const { data: whopConnection } = await supabase
      .from('whop_connections')
      .select('whop_username, connected_at')
      .eq('user_id', userId)
      .single();

    // Social accounts
    const { data: socialAccounts } = await supabase
      .from('social_accounts')
      .select('platform, username, display_name, followers_count, is_active, connected_at')
      .eq('user_id', userId);

    res.json({
      whop: whopConnection || null,
      socialAccounts: socialAccounts || [],
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get user preferences
router.get('/preferences', async (req: Request, res: Response) => {
  try {
    const userId = req.query.userId as string;

    const { data } = await supabase
      .from('users')
      .select('preferences, automation_enabled')
      .eq('id', userId)
      .single();

    res.json(data || {});
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Update user preferences
router.put('/preferences', async (req: Request, res: Response) => {
  try {
    const { userId, preferences } = req.body;

    const { error } = await supabase
      .from('users')
      .update({ preferences })
      .eq('id', userId);

    if (error) throw error;

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get automation logs
router.get('/logs', async (req: Request, res: Response) => {
  try {
    const userId = req.query.userId as string;
    const limit = parseInt(req.query.limit as string) || 20;

    const { data } = await supabase
      .from('automation_logs')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    res.json({ data: data || [] });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
