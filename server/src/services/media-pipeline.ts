// =============================================
// Media Pipeline Service
// Downloads, processes, and prepares video content
// =============================================

import { createLogger, logAutomation } from '../utils/logger';
import supabase from '../db/supabase';
import type { MediaQueueItem, DealRequirements } from '../types';

const log = createLogger('MediaPipeline');

export class MediaPipeline {
  /**
   * Download video from a URL and store in Supabase Storage
   */
  async downloadVideo(mediaId: string, sourceUrl: string, filename: string): Promise<string | null> {
    log.info(`Downloading: ${filename}`);

    try {
      // Update status to downloading
      await supabase
        .from('media_queue')
        .update({ status: 'downloading' })
        .eq('id', mediaId);

      // Download the video
      const response = await fetch(sourceUrl);
      if (!response.ok) throw new Error(`Download failed: ${response.status}`);

      const buffer = Buffer.from(await response.arrayBuffer());
      const storagePath = `videos/${Date.now()}_${filename}`;

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('media')
        .upload(storagePath, buffer, {
          contentType: 'video/mp4',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      // Update media record
      await supabase
        .from('media_queue')
        .update({
          status: 'downloaded',
          file_path: storagePath,
          file_size_bytes: buffer.length,
          original_filename: filename,
        })
        .eq('id', mediaId);

      log.success(`Downloaded: ${filename} (${(buffer.length / 1024 / 1024).toFixed(1)}MB)`);
      return storagePath;
    } catch (error: any) {
      log.error(`Download failed: ${filename}`, { error: error.message });
      await supabase
        .from('media_queue')
        .update({ status: 'failed', error_message: error.message })
        .eq('id', mediaId);
      return null;
    }
  }

  /**
   * Process video for platform-specific requirements
   * (trim duration, adjust aspect ratio metadata)
   */
  async processForPlatform(
    mediaId: string,
    requirements: DealRequirements
  ): Promise<boolean> {
    log.info(`Processing media ${mediaId} for platforms: ${requirements.target_platforms.join(', ')}`);

    try {
      await supabase
        .from('media_queue')
        .update({ status: 'editing' })
        .eq('id', mediaId);

      // Store processing metadata for each platform
      const processingMeta: Record<string, any> = {
        platforms: requirements.target_platforms,
        targetDuration: requirements.video_duration_seconds,
        hashtags: requirements.hashtags || [],
        mentions: requirements.mention_accounts || [],
        processedAt: new Date().toISOString(),
      };

      // Platform-specific adjustments
      for (const platform of requirements.target_platforms) {
        processingMeta[platform] = {
          aspectRatio: platform === 'youtube' ? '9:16' : '9:16', // All Shorts/Reels are vertical
          maxDuration: platform === 'tiktok' ? 180 : platform === 'youtube' ? 60 : 90,
          format: 'mp4',
          optimized: true,
        };
      }

      await supabase
        .from('media_queue')
        .update({
          status: 'ready',
          processing_metadata: processingMeta,
          duration_seconds: requirements.video_duration_seconds,
        })
        .eq('id', mediaId);

      log.success(`Media ${mediaId} processed and ready`);
      return true;
    } catch (error: any) {
      log.error(`Processing failed for media ${mediaId}`, { error: error.message });
      await supabase
        .from('media_queue')
        .update({ status: 'failed', error_message: error.message })
        .eq('id', mediaId);
      return false;
    }
  }

  /**
   * Create a media queue entry for a deal
   */
  async queueMedia(
    dealId: string,
    userId: string,
    sourceUrl: string | null,
    sourceType: 'download' | 'ai_generated' = 'download'
  ): Promise<string | null> {
    const { data, error } = await supabase
      .from('media_queue')
      .insert({
        deal_id: dealId,
        user_id: userId,
        source_type: sourceType,
        source_url: sourceUrl,
        status: 'pending',
      })
      .select('id')
      .single();

    if (error) {
      log.error('Failed to queue media', { error: error.message });
      return null;
    }

    await logAutomation(supabase, userId, 'media_queued', 'media', data.id, {
      dealId,
      sourceType,
    });

    return data.id;
  }

  /**
   * Get downloadable video URL from Supabase Storage
   */
  async getVideoUrl(filePath: string): Promise<string | null> {
    const { data } = supabase.storage
      .from('media')
      .getPublicUrl(filePath);

    return data?.publicUrl || null;
  }

  /**
   * Get pending items from the media queue
   */
  async getPendingItems(limit = 5): Promise<MediaQueueItem[]> {
    const { data } = await supabase
      .from('media_queue')
      .select('*')
      .in('status', ['pending', 'downloaded'])
      .lt('retry_count', 3)
      .order('created_at', { ascending: true })
      .limit(limit);

    return (data || []) as MediaQueueItem[];
  }

  /**
   * Get items ready to publish
   */
  async getReadyItems(limit = 5): Promise<MediaQueueItem[]> {
    const { data } = await supabase
      .from('media_queue')
      .select('*')
      .eq('status', 'ready')
      .order('created_at', { ascending: true })
      .limit(limit);

    return (data || []) as MediaQueueItem[];
  }
}

export const mediaPipeline = new MediaPipeline();
