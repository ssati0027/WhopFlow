// =============================================
// Analytics Routes — Views, earnings, claiming
// =============================================

import { Router, Request, Response } from 'express';
import supabase from '../db/supabase';

const router = Router();

// Overview — total views, earnings, pending
router.get('/overview', async (req: Request, res: Response) => {
  try {
    const userId = req.query.userId as string;

    // Total earned (paid deals)
    const { data: paidDeals } = await supabase
      .from('payouts')
      .select('amount')
      .eq('user_id', userId)
      .eq('status', 'paid');

    const totalEarned = (paidDeals || []).reduce((sum, p) => sum + parseFloat(String(p.amount)), 0);

    // Pending payouts
    const { data: pendingPayouts } = await supabase
      .from('payouts')
      .select('amount')
      .eq('user_id', userId)
      .in('status', ['pending', 'proof_submitted', 'approved']);

    const totalPending = (pendingPayouts || []).reduce((sum, p) => sum + parseFloat(String(p.amount)), 0);

    // Total views (latest snapshot per publication)
    const { data: publications } = await supabase
      .from('publications')
      .select('id')
      .eq('user_id', userId)
      .eq('status', 'published');

    let totalViews = 0;
    for (const pub of publications || []) {
      const { data: snapshot } = await supabase
        .from('analytics_snapshots')
        .select('views')
        .eq('publication_id', pub.id)
        .order('snapshot_at', { ascending: false })
        .limit(1)
        .single();

      totalViews += snapshot?.views || 0;
    }

    // Active deals count
    const { count: activeDeals } = await supabase
      .from('deals')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .in('status', ['joined', 'downloading', 'processing', 'publishing', 'tracking']);

    // Completed deals count
    const { count: completedDeals } = await supabase
      .from('deals')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .in('status', ['claimed', 'paid']);

    res.json({
      totalEarned,
      totalPending,
      totalViews,
      activeDeals: activeDeals || 0,
      completedDeals: completedDeals || 0,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Views by platform
router.get('/by-platform', async (req: Request, res: Response) => {
  try {
    const userId = req.query.userId as string;

    const { data: snapshots } = await supabase
      .from('analytics_snapshots')
      .select('platform, views, likes, comments, shares, snapshot_at, publications!inner(user_id)')
      .eq('publications.user_id', userId)
      .order('snapshot_at', { ascending: false });

    // Aggregate by platform (latest per publication)
    const platformStats = new Map<string, { views: number; likes: number; comments: number; shares: number }>();
    const seen = new Set<string>();

    for (const snap of snapshots || []) {
      const key = `${snap.platform}`;
      if (!platformStats.has(key)) {
        platformStats.set(key, { views: 0, likes: 0, comments: 0, shares: 0 });
      }
      const stats = platformStats.get(key)!;
      stats.views += snap.views;
      stats.likes += snap.likes;
      stats.comments += snap.comments;
      stats.shares += snap.shares;
    }

    const result = Array.from(platformStats.entries()).map(([platform, stats]) => ({
      platform,
      ...stats,
    }));

    res.json({ data: result });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Deals ready to claim
router.get('/claimable', async (req: Request, res: Response) => {
  try {
    const userId = req.query.userId as string;

    const { data } = await supabase
      .from('deals')
      .select('*, deal_requirements(*)')
      .eq('user_id', userId)
      .eq('status', 'target_reached');

    res.json({ data: data || [] });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
