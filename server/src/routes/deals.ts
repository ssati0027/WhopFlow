// =============================================
// Deals Routes — Discovery, joining, requirements
// =============================================

import { Router, Request, Response } from 'express';
import supabase from '../db/supabase';
import { runDealScanner } from '../jobs/scheduler';

const router = Router();

// List all deals for a user
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = req.query.userId as string;
    const status = req.query.status as string;
    const minPayout = req.query.minPayout ? parseFloat(req.query.minPayout as string) : undefined;

    let query = supabase
      .from('deals')
      .select('*, deal_requirements(*)')
      .eq('user_id', userId)
      .order('ai_score', { ascending: false });

    if (status) {
      query = query.eq('status', status);
    }
    if (minPayout) {
      query = query.gte('payout_amount', minPayout);
    }

    const { data, error } = await query.limit(50);
    if (error) throw error;

    res.json({ data: data || [] });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get single deal with requirements
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('deals')
      .select('*, deal_requirements(*)')
      .eq('id', req.params.id)
      .single();

    if (error) throw error;
    res.json({ data });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Manually join a deal
router.post('/:id/join', async (req: Request, res: Response) => {
  try {
    const { data: deal } = await supabase
      .from('deals')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (!deal) {
      res.status(404).json({ error: 'Deal not found' });
      return;
    }

    await supabase
      .from('deals')
      .update({ status: 'joined', joined_at: new Date().toISOString() })
      .eq('id', req.params.id);

    res.json({ success: true, message: `Joined deal: ${deal.title}` });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Trigger manual deal scan
router.post('/scan', async (_req: Request, res: Response) => {
  try {
    runDealScanner();
    res.json({ success: true, message: 'Deal scan triggered' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
