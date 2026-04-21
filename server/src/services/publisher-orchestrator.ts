// =============================================
// Publisher Orchestrator
// Coordinates publishing across all platforms
// =============================================

import { createLogger, logAutomation } from '../utils/logger';
import supabase from '../db/supabase';
import { tiktokPublisher } from './publishers/tiktok';
import { youtubePublisher } from './publishers/youtube';
import { instagramPublisher } from './publishers/instagram';
import { mediaPipeline } from './media-pipeline';
import type { MediaQueueItem, SocialAccount, DealRequirements, Platform, PublishResult } from '../types';

const log = createLogger('Orchestrator');

export class PublisherOrchestrator {
  /**
   * Publish a ready media item to all required platforms
   */
  async publishToAllPlatforms(media: MediaQueueItem): Promise<void> {
    log.info(`Publishing media ${media.id} for deal ${media.deal_id}`);

    // Get deal requirements
    const { data: requirements } = await supabase
      .from('deal_requirements')
      .select('*')
      .eq('deal_id', media.deal_id)
      .single();

    if (!requirements) {
      log.error(`No requirements found for deal ${media.deal_id}`);
      return;
    }

    // Get user's connected social accounts
    const { data: accounts } = await supabase
      .from('social_accounts')
      .select('*')
      .eq('user_id', media.user_id)
      .eq('is_active', true);

    if (!accounts?.length) {
      log.warn('No social accounts connected');
      return;
    }

    // Update media status
    await supabase
      .from('media_queue')
      .update({ status: 'publishing' })
      .eq('id', media.id);

    // Get video from storage
    const videoUrl = media.file_path ? await mediaPipeline.getVideoUrl(media.file_path) : null;
    let videoBuffer: Buffer | null = null;

    if (media.file_path) {
      const { data: fileData } = await supabase.storage
        .from('media')
        .download(media.file_path);
      if (fileData) {
        videoBuffer = Buffer.from(await fileData.arrayBuffer());
      }
    }

    // Get deal info for metadata
    const { data: deal } = await supabase
      .from('deals')
      .select('title, community_name')
      .eq('id', media.deal_id)
      .single();

    const targetPlatforms = (requirements as DealRequirements).target_platforms;
    let allSucceeded = true;

    for (const platform of targetPlatforms) {
      const account = (accounts as SocialAccount[]).find(a => a.platform === platform);
      if (!account) {
        log.warn(`No ${platform} account connected, skipping`);
        continue;
      }

      const metadata = {
        title: deal?.title || 'Promo',
        description: `Check out ${deal?.community_name || 'this amazing community'}! 🚀`,
        caption: `Check out ${deal?.community_name || 'this amazing community'}! 🚀`,
        hashtags: (requirements as DealRequirements).hashtags || [],
      };

      let result: PublishResult = { success: false, error: 'Unknown error' };

      try {
        switch (platform) {
          case 'tiktok':
            if (videoBuffer) {
              result = await tiktokPublisher.publishVideo(account.access_token, videoBuffer, metadata);
            }
            break;

          case 'youtube':
            if (videoBuffer) {
              result = await youtubePublisher.publishShort(
                account.access_token,
                account.refresh_token || '',
                videoBuffer,
                metadata
              );
            }
            break;

          case 'instagram':
            if (videoUrl) {
              result = await instagramPublisher.publishReel(
                account.access_token,
                account.platform_user_id || '',
                videoUrl,
                metadata
              );
            }
            break;

          default:
            log.warn(`Unsupported platform: ${platform}`);
            continue;
        }

        // Store publication record
        await supabase.from('publications').insert({
          media_id: media.id,
          deal_id: media.deal_id,
          user_id: media.user_id,
          social_account_id: account.id,
          platform,
          platform_post_id: result.platformPostId || null,
          platform_post_url: result.platformPostUrl || null,
          title: metadata.title,
          description: metadata.description,
          hashtags: metadata.hashtags,
          status: result.success ? 'published' : 'failed',
          published_at: result.success ? new Date().toISOString() : null,
          error_message: result.error || null,
        });

        if (result.success) {
          await logAutomation(supabase, media.user_id, 'video_published', 'publication', null, {
            platform,
            postId: result.platformPostId,
            dealId: media.deal_id,
          });
          log.success(`Published to ${platform}`);
        } else {
          allSucceeded = false;
          log.error(`Failed to publish to ${platform}: ${result.error}`);
        }
      } catch (error: any) {
        allSucceeded = false;
        log.error(`Exception publishing to ${platform}`, { error: error.message });

        await supabase.from('publications').insert({
          media_id: media.id,
          deal_id: media.deal_id,
          user_id: media.user_id,
          social_account_id: account.id,
          platform,
          status: 'failed',
          error_message: error.message,
        });
      }
    }

    // Update media and deal status
    const newMediaStatus = allSucceeded ? 'published' : 'failed';
    await supabase
      .from('media_queue')
      .update({ status: newMediaStatus })
      .eq('id', media.id);

    if (allSucceeded) {
      await supabase
        .from('deals')
        .update({ status: 'tracking' })
        .eq('id', media.deal_id);
    }
  }
}

export const publisherOrchestrator = new PublisherOrchestrator();
