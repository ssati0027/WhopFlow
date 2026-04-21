// =============================================
// TikTok Content Posting API Publisher
// =============================================

import { createLogger } from '../../utils/logger';
import { env } from '../../config/env';
import type { PublishResult, PlatformAnalytics } from '../../types';

const log = createLogger('TikTok');

export class TikTokPublisher {
  private clientKey: string;
  private clientSecret: string;

  constructor() {
    this.clientKey = env.TIKTOK_CLIENT_KEY || '';
    this.clientSecret = env.TIKTOK_CLIENT_SECRET || '';
  }

  /**
   * Get OAuth2 authorization URL for user to connect TikTok
   */
  getAuthUrl(redirectUri: string, state: string): string {
    const params = new URLSearchParams({
      client_key: this.clientKey,
      scope: 'video.publish,video.upload,user.info.basic',
      response_type: 'code',
      redirect_uri: redirectUri,
      state,
    });
    return `https://www.tiktok.com/v2/auth/authorize/?${params}`;
  }

  /**
   * Exchange auth code for access token
   */
  async exchangeToken(code: string, redirectUri: string): Promise<{
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
    openId: string;
  }> {
    const response = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_key: this.clientKey,
        client_secret: this.clientSecret,
        code,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
      }),
    });

    const data: any = await response.json();
    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresIn: data.expires_in,
      openId: data.open_id,
    };
  }

  /**
   * Refresh expired access token
   */
  async refreshAccessToken(refreshToken: string): Promise<{
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  }> {
    const response = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_key: this.clientKey,
        client_secret: this.clientSecret,
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      }),
    });

    const data: any = await response.json();
    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresIn: data.expires_in,
    };
  }

  /**
   * Publish video to TikTok
   */
  async publishVideo(
    accessToken: string,
    videoBuffer: Buffer,
    metadata: {
      title: string;
      description: string;
      hashtags?: string[];
      privacyLevel?: 'PUBLIC_TO_EVERYONE' | 'MUTUAL_FOLLOW_FRIENDS' | 'SELF_ONLY';
    }
  ): Promise<PublishResult> {
    log.info(`Publishing to TikTok: ${metadata.title}`);

    try {
      // Step 1: Query creator info (required by TikTok)
      const creatorInfoRes = await fetch(
        'https://open.tiktokapis.com/v2/post/publish/creator_info/query/',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!creatorInfoRes.ok) {
        throw new Error(`Creator info query failed: ${creatorInfoRes.status}`);
      }

      // Step 2: Initialize post with FILE_UPLOAD
      const description = metadata.hashtags?.length
        ? `${metadata.description} ${metadata.hashtags.map(h => `#${h}`).join(' ')}`
        : metadata.description;

      const initRes = await fetch(
        'https://open.tiktokapis.com/v2/post/publish/video/init/',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            post_info: {
              title: metadata.title.slice(0, 150),
              description: description.slice(0, 2200),
              privacy_level: metadata.privacyLevel || 'PUBLIC_TO_EVERYONE',
              disable_duet: false,
              disable_stitch: false,
              disable_comment: false,
            },
            source_info: {
              source: 'FILE_UPLOAD',
              video_size: videoBuffer.length,
              chunk_size: videoBuffer.length,
              total_chunk_count: 1,
            },
          }),
        }
      );

      const initData: any = await initRes.json();

      if (initData.error?.code) {
        throw new Error(`Init failed: ${initData.error.message}`);
      }

      const { upload_url, publish_id } = initData.data;

      // Step 3: Upload video
      const uploadRes = await fetch(upload_url, {
        method: 'PUT',
        headers: {
          'Content-Range': `bytes 0-${videoBuffer.length - 1}/${videoBuffer.length}`,
          'Content-Type': 'video/mp4',
        },
        body: videoBuffer,
      });

      if (!uploadRes.ok) {
        throw new Error(`Upload failed: ${uploadRes.status}`);
      }

      // Step 4: Poll for publish status
      const postId = await this.pollPublishStatus(accessToken, publish_id);

      log.success(`Published to TikTok! Post ID: ${postId}`);
      return {
        success: true,
        platformPostId: postId,
        platformPostUrl: `https://www.tiktok.com/@user/video/${postId}`,
      };
    } catch (error: any) {
      log.error('TikTok publish failed', { error: error.message });
      return { success: false, error: error.message };
    }
  }

  /**
   * Poll for publish completion
   */
  private async pollPublishStatus(accessToken: string, publishId: string, maxAttempts = 20): Promise<string> {
    for (let i = 0; i < maxAttempts; i++) {
      await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5s between polls

      const res = await fetch(
        'https://open.tiktokapis.com/v2/post/publish/status/fetch/',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ publish_id: publishId }),
        }
      );

      const data: any = await res.json();
      const status = data.data?.status;

      if (status === 'PUBLISH_COMPLETE') {
        return data.data.publicaly_available_post_id?.[0] || publishId;
      }

      if (status === 'FAILED') {
        throw new Error(`TikTok publish failed: ${data.data.fail_reason}`);
      }

      log.debug(`Publish status: ${status} (attempt ${i + 1}/${maxAttempts})`);
    }

    throw new Error('Publish timed out');
  }

  /**
   * Get video analytics
   */
  async getAnalytics(accessToken: string, videoId: string): Promise<PlatformAnalytics> {
    try {
      const res = await fetch(
        `https://open.tiktokapis.com/v2/video/query/?fields=view_count,like_count,comment_count,share_count`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ filters: { video_ids: [videoId] } }),
        }
      );

      const data: any = await res.json();
      const video = data.data?.videos?.[0];

      return {
        views: video?.view_count || 0,
        likes: video?.like_count || 0,
        comments: video?.comment_count || 0,
        shares: video?.share_count || 0,
      };
    } catch (error: any) {
      log.error(`Failed to get TikTok analytics for ${videoId}`, { error: error.message });
      return { views: 0, likes: 0, comments: 0, shares: 0 };
    }
  }
}

export const tiktokPublisher = new TikTokPublisher();
