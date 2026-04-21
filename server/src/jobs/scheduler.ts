// =============================================
// Cron Jobs — The Autonomous Engine
// =============================================

import cron from 'node-cron';
import { createLogger, logAutomation } from '../utils/logger';
import supabase from '../db/supabase';
import { whopService } from '../services/whop';
import { parseRequirements, storeRequirements } from '../services/ai-parser';
import { mediaPipeline } from '../services/media-pipeline';
import { publisherOrchestrator } from '../services/publisher-orchestrator';
import { tiktokPublisher } from '../services/publishers/tiktok';
import { youtubePublisher } from '../services/publishers/youtube';
import { instagramPublisher } from '../services/publishers/instagram';
import type { Deal, MediaQueueItem, Publication, SocialAccount, DealRequirements, UserPreferences } from '../types';

const log = createLogger('CronJobs');

// =============================================
// JOB 1: Deal Scanner (every 15 minutes)
// =============================================
async function runDealScanner() {
  log.info('🔍 Running deal scanner...');

  try {
    // Get all users with automation enabled
    const { data: users } = await supabase
      .from('users')
      .select('id, preferences')
      .eq('automation_enabled', true);

    if (!users?.length) return;

    // Scan Whop marketplace
    const whopDeals = await whopService.scanDeals();
    if (!whopDeals.length) {
      log.info('No new deals found');
      return;
    }

    for (const user of users) {
      const prefs = user.preferences as UserPreferences;

      // Store deals
      const storedDeals = await whopService.storeDeals(user.id, whopDeals);

      for (const deal of storedDeals) {
        // Parse requirements with AI
        const requirements = await parseRequirements(
          deal.description || '',
          deal.payout_amount,
          deal.community_members || undefined
        );

        await storeRequirements(deal.id, requirements, deal.description || '');

        // Check if deal meets user preferences
        const meetsMinPayout = deal.payout_amount >= prefs.min_payout;
        const hasMatchingPlatform = requirements.platforms.some(p =>
          prefs.preferred_platforms.includes(p)
        );

        if (meetsMinPayout && hasMatchingPlatform && prefs.auto_join) {
          // Check daily deal limit
          const { count } = await supabase
            .from('deals')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', user.id)
            .in('status', ['joined', 'downloading', 'processing', 'publishing', 'tracking'])
            .gte('joined_at', new Date(Date.now() - 86400000).toISOString());

          if ((count || 0) < prefs.max_deals_per_day) {
            // Auto-join the deal
            const joined = await whopService.joinDeal(deal.whop_deal_id || deal.id);
            if (joined) {
              await supabase
                .from('deals')
                .update({ status: 'joined', joined_at: new Date().toISOString() })
                .eq('id', deal.id);

              // Queue media download
              const dealMedia = await whopService.getDealMedia(deal.whop_deal_id || deal.id);
              if (dealMedia.length > 0) {
                for (const media of dealMedia) {
                  await mediaPipeline.queueMedia(deal.id, user.id, media.url, 'download');
                }
                await supabase.from('deals').update({ status: 'downloading' }).eq('id', deal.id);
              } else {
                // No media available — queue for AI generation
                await mediaPipeline.queueMedia(deal.id, user.id, null, 'ai_generated');
                await supabase.from('deals').update({ status: 'downloading' }).eq('id', deal.id);
              }

              log.success(`Auto-joined deal: ${deal.title} ($${deal.payout_amount})`);
            }
          }
        } else if (!meetsMinPayout || !hasMatchingPlatform) {
          await supabase
            .from('deals')
            .update({ status: 'rejected' })
            .eq('id', deal.id);
        }
      }
    }

    log.success('Deal scanner complete');
  } catch (error: any) {
    log.error('Deal scanner failed', { error: error.message });
  }
}

// =============================================
// JOB 2: Media Processor (every 5 minutes)
// =============================================
async function runMediaProcessor() {
  log.info('📦 Running media processor...');

  try {
    const pendingItems = await mediaPipeline.getPendingItems(3);

    for (const item of pendingItems) {
      if (item.status === 'pending' && item.source_url) {
        // Download the video
        await mediaPipeline.downloadVideo(
          item.id,
          item.source_url,
          item.original_filename || `video_${item.id}.mp4`
        );
      }

      if (item.status === 'pending' && !item.source_url && item.source_type === 'ai_generated') {
        // TODO: Trigger AI video generation
        log.info(`AI video generation needed for media ${item.id}`);
        await supabase
          .from('media_queue')
          .update({ status: 'generating' })
          .eq('id', item.id);
      }

      if (item.status === 'downloaded') {
        // Process for platform requirements
        const { data: requirements } = await supabase
          .from('deal_requirements')
          .select('*')
          .eq('deal_id', item.deal_id)
          .single();

        if (requirements) {
          await mediaPipeline.processForPlatform(item.id, requirements as DealRequirements);
        }
      }
    }

    log.success('Media processor complete');
  } catch (error: any) {
    log.error('Media processor failed', { error: error.message });
  }
}

// =============================================
// JOB 3: Auto Publisher (every 10 minutes)
// =============================================
async function runAutoPublisher() {
  log.info('🚀 Running auto publisher...');

  try {
    const readyItems = await mediaPipeline.getReadyItems(2);

    for (const item of readyItems) {
      await publisherOrchestrator.publishToAllPlatforms(item);
    }

    if (readyItems.length > 0) {
      log.success(`Published ${readyItems.length} items`);
    }
  } catch (error: any) {
    log.error('Auto publisher failed', { error: error.message });
  }
}

// =============================================
// JOB 4: Analytics Tracker (every 2 hours)
// =============================================
async function runAnalyticsTracker() {
  log.info('📊 Running analytics tracker...');

  try {
    // Get all active publications that need tracking
    const { data: publications } = await supabase
      .from('publications')
      .select('*, social_accounts(*)')
      .eq('status', 'published')
      .not('platform_post_id', 'is', null);

    if (!publications?.length) return;

    for (const pub of publications as any[]) {
      const account: SocialAccount = pub.social_accounts;
      if (!account) continue;

      let analytics = { views: 0, likes: 0, comments: 0, shares: 0 };

      try {
        switch (pub.platform) {
          case 'tiktok':
            analytics = await tiktokPublisher.getAnalytics(account.access_token, pub.platform_post_id);
            break;
          case 'youtube':
            analytics = await youtubePublisher.getAnalytics(
              account.access_token,
              account.refresh_token || '',
              pub.platform_post_id
            );
            break;
          case 'instagram':
            analytics = await instagramPublisher.getAnalytics(account.access_token, pub.platform_post_id);
            break;
        }

        // Store snapshot
        await supabase.from('analytics_snapshots').insert({
          publication_id: pub.id,
          deal_id: pub.deal_id,
          platform: pub.platform,
          ...analytics,
          engagement_rate: analytics.views > 0
            ? ((analytics.likes + analytics.comments + analytics.shares) / analytics.views * 100)
            : 0,
        });

        log.info(`${pub.platform}: ${analytics.views} views for deal ${pub.deal_id}`);
      } catch (error: any) {
        log.warn(`Failed to track ${pub.platform} analytics`, { error: error.message });
      }
    }

    // Check if any deals have reached their view target
    await checkViewTargets();

    log.success('Analytics tracker complete');
  } catch (error: any) {
    log.error('Analytics tracker failed', { error: error.message });
  }
}

// =============================================
// JOB 5: Auto Claimer (triggered by analytics)
// =============================================
async function checkViewTargets() {
  log.info('💰 Checking view targets for auto-claim...');

  // Get deals in 'tracking' status
  const { data: trackingDeals } = await supabase
    .from('deals')
    .select('*, deal_requirements(*)')
    .eq('status', 'tracking');

  if (!trackingDeals?.length) return;

  for (const deal of trackingDeals as any[]) {
    const requirements = deal.deal_requirements?.[0] as DealRequirements | undefined;
    if (!requirements?.target_views) continue;

    // Get total views across all publications for this deal
    const { data: latestSnapshots } = await supabase
      .from('analytics_snapshots')
      .select('views, platform')
      .eq('deal_id', deal.id)
      .order('snapshot_at', { ascending: false });

    // Sum latest views per platform (deduplicate)
    const platformViews = new Map<string, number>();
    for (const snap of latestSnapshots || []) {
      if (!platformViews.has(snap.platform)) {
        platformViews.set(snap.platform, snap.views);
      }
    }
    const totalViews = Array.from(platformViews.values()).reduce((a, b) => a + b, 0);

    if (totalViews >= requirements.target_views) {
      log.success(`🎯 Deal "${deal.title}" reached ${totalViews}/${requirements.target_views} views!`);

      // Update deal status
      await supabase
        .from('deals')
        .update({ status: 'target_reached' })
        .eq('id', deal.id);

      // Get user preferences
      const { data: user } = await supabase
        .from('users')
        .select('preferences')
        .eq('id', deal.user_id)
        .single();

      if ((user?.preferences as UserPreferences)?.auto_claim) {
        await runAutoClaim(deal, totalViews, platformViews);
      }
    }
  }
}

async function runAutoClaim(deal: any, totalViews: number, platformViews: Map<string, number>) {
  log.info(`💸 Auto-claiming payout for: ${deal.title}`);

  try {
    await supabase
      .from('deals')
      .update({ status: 'claiming' })
      .eq('id', deal.id);

    // Get publication URLs for proof
    const { data: publications } = await supabase
      .from('publications')
      .select('platform, platform_post_url')
      .eq('deal_id', deal.id)
      .eq('status', 'published');

    const proofData = {
      totalViews,
      platformBreakdown: (publications || []).map((p: any) => ({
        platform: p.platform,
        views: platformViews.get(p.platform) || 0,
        postUrl: p.platform_post_url || '',
      })),
    };

    // Submit analytics to Whop
    const submitted = await whopService.submitAnalytics(deal.whop_deal_id || deal.id, proofData);

    if (submitted) {
      // Claim payout
      const claimed = await whopService.claimPayout(deal.whop_deal_id || deal.id);

      // Create payout record
      await supabase.from('payouts').insert({
        deal_id: deal.id,
        user_id: deal.user_id,
        amount: deal.payout_amount,
        currency: deal.payout_currency,
        status: claimed ? 'proof_submitted' : 'pending',
        proof_data: proofData,
        submitted_at: new Date().toISOString(),
      });

      await supabase
        .from('deals')
        .update({
          status: claimed ? 'claimed' : 'target_reached',
          completed_at: claimed ? new Date().toISOString() : null,
        })
        .eq('id', deal.id);

      await logAutomation(supabase, deal.user_id, 'payout_claimed', 'deal', deal.id, {
        amount: deal.payout_amount,
        totalViews,
      });

      log.success(`💰 Payout claimed: $${deal.payout_amount} for "${deal.title}"`);
    }
  } catch (error: any) {
    log.error(`Auto-claim failed for deal ${deal.id}`, { error: error.message });
    await supabase
      .from('deals')
      .update({ status: 'target_reached' })
      .eq('id', deal.id);
  }
}

// =============================================
// SCHEDULE ALL CRON JOBS
// =============================================
export function startCronJobs() {
  log.info('⏰ Starting automation cron jobs...');

  // Deal Scanner — every 15 minutes
  cron.schedule('*/15 * * * *', () => {
    runDealScanner().catch(err => log.error('Deal scanner crash', { error: err.message }));
  });
  log.success('  ✔ Deal Scanner: every 15 min');

  // Media Processor — every 5 minutes
  cron.schedule('*/5 * * * *', () => {
    runMediaProcessor().catch(err => log.error('Media processor crash', { error: err.message }));
  });
  log.success('  ✔ Media Processor: every 5 min');

  // Auto Publisher — every 10 minutes
  cron.schedule('*/10 * * * *', () => {
    runAutoPublisher().catch(err => log.error('Auto publisher crash', { error: err.message }));
  });
  log.success('  ✔ Auto Publisher: every 10 min');

  // Analytics Tracker — every 2 hours
  cron.schedule('0 */2 * * *', () => {
    runAnalyticsTracker().catch(err => log.error('Analytics tracker crash', { error: err.message }));
  });
  log.success('  ✔ Analytics Tracker: every 2 hours');

  log.success('All cron jobs started! 🚀');
}

// Export individual jobs for manual triggering via API
export {
  runDealScanner,
  runMediaProcessor,
  runAutoPublisher,
  runAnalyticsTracker,
};
