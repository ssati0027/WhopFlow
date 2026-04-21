// =============================================
// Instagram Reels Publisher (Graph API)
// =============================================

import { createLogger } from '../../utils/logger';
import { env } from '../../config/env';
import type { PublishResult, PlatformAnalytics } from '../../types';

const log = createLogger('Instagram');

export class InstagramPublisher {
  private appId: string;
  private appSecret: string;
  private graphApiBase = 'https://graph.facebook.com/v21.0';

  constructor() {
    this.appId = env.FACEBOOK_APP_ID || '';
    this.appSecret = env.FACEBOOK_APP_SECRET || '';
  }

  /**
   * Get Facebook OAuth URL (Instagram uses Facebook login)
   */
  getAuthUrl(redirectUri: string, state: string): string {
    const params = new URLSearchParams({
      client_id: this.appId,
      redirect_uri: redirectUri,
      state,
      scope: 'instagram_basic,instagram_content_publish,pages_show_list,pages_read_engagement',
      response_type: 'code',
    });
    return `https://www.facebook.com/v21.0/dialog/oauth?${params}`;
  }

  /**
   * Exchange auth code for long-lived token
   */
  async exchangeToken(code: string, redirectUri: string): Promise<{
    accessToken: string;
    expiresIn: number;
    igUserId: string;
  }> {
    // Step 1: Short-lived token
    const tokenRes = await fetch(
      `${this.graphApiBase}/oauth/access_token?${new URLSearchParams({
        client_id: this.appId,
        client_secret: this.appSecret,
        redirect_uri: redirectUri,
        code,
      })}`
    );
    const tokenData: any = await tokenRes.json();

    // Step 2: Exchange for long-lived token (60 days)
    const longTokenRes = await fetch(
      `${this.graphApiBase}/oauth/access_token?${new URLSearchParams({
        grant_type: 'fb_exchange_token',
        client_id: this.appId,
        client_secret: this.appSecret,
        fb_exchange_token: tokenData.access_token,
      })}`
    );
    const longTokenData: any = await longTokenRes.json();

    // Step 3: Get Instagram Business Account ID
    const pagesRes = await fetch(
      `${this.graphApiBase}/me/accounts?access_token=${longTokenData.access_token}`
    );
    const pagesData: any = await pagesRes.json();
    const pageId = pagesData.data?.[0]?.id;

    let igUserId = '';
    if (pageId) {
      const igRes = await fetch(
        `${this.graphApiBase}/${pageId}?fields=instagram_business_account&access_token=${longTokenData.access_token}`
      );
      const igData: any = await igRes.json();
      igUserId = igData.instagram_business_account?.id || '';
    }

    return {
      accessToken: longTokenData.access_token,
      expiresIn: longTokenData.expires_in || 5184000, // 60 days
      igUserId,
    };
  }

  /**
   * Publish a Reel to Instagram
   * Note: Video must be hosted at a public URL for Instagram API
   */
  async publishReel(
    accessToken: string,
    igUserId: string,
    videoUrl: string,
    metadata: {
      caption: string;
      hashtags?: string[];
    }
  ): Promise<PublishResult> {
    log.info(`Publishing Instagram Reel...`);

    try {
      const caption = metadata.hashtags?.length
        ? `${metadata.caption}\n\n${metadata.hashtags.map(h => `#${h}`).join(' ')}`
        : metadata.caption;

      // Step 1: Create media container
      const containerRes = await fetch(
        `${this.graphApiBase}/${igUserId}/media`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            media_type: 'REELS',
            video_url: videoUrl,
            caption: caption.slice(0, 2200),
            share_to_feed: true,
            access_token: accessToken,
          }),
        }
      );

      const containerData: any = await containerRes.json();
      if (containerData.error) {
        throw new Error(`Container creation failed: ${containerData.error.message}`);
      }

      const containerId = containerData.id;

      // Step 2: Poll until processing is complete
      await this.pollContainerStatus(accessToken, containerId);

      // Step 3: Publish the container
      const publishRes = await fetch(
        `${this.graphApiBase}/${igUserId}/media_publish`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            creation_id: containerId,
            access_token: accessToken,
          }),
        }
      );

      const publishData: any = await publishRes.json();
      if (publishData.error) {
        throw new Error(`Publish failed: ${publishData.error.message}`);
      }

      const mediaId = publishData.id;
      log.success(`Published Instagram Reel! Media ID: ${mediaId}`);

      return {
        success: true,
        platformPostId: mediaId,
        platformPostUrl: `https://www.instagram.com/reel/${mediaId}/`,
      };
    } catch (error: any) {
      log.error('Instagram publish failed', { error: error.message });
      return { success: false, error: error.message };
    }
  }

  /**
   * Poll container processing status
   */
  private async pollContainerStatus(accessToken: string, containerId: string, maxAttempts = 30): Promise<void> {
    for (let i = 0; i < maxAttempts; i++) {
      await new Promise(resolve => setTimeout(resolve, 10000)); // Wait 10s

      const res = await fetch(
        `${this.graphApiBase}/${containerId}?fields=status_code&access_token=${accessToken}`
      );
      const data: any = await res.json();

      if (data.status_code === 'FINISHED') return;
      if (data.status_code === 'ERROR') {
        throw new Error(`Container processing failed`);
      }

      log.debug(`Container status: ${data.status_code} (attempt ${i + 1}/${maxAttempts})`);
    }

    throw new Error('Container processing timed out');
  }

  /**
   * Get Reel analytics
   */
  async getAnalytics(accessToken: string, mediaId: string): Promise<PlatformAnalytics> {
    try {
      const res = await fetch(
        `${this.graphApiBase}/${mediaId}/insights?metric=plays,likes,comments,shares&access_token=${accessToken}`
      );
      const data: any = await res.json();

      const metrics: Record<string, number> = {};
      for (const item of (data.data || []) as any[]) {
        metrics[item.name] = item.values?.[0]?.value || 0;
      }

      return {
        views: metrics.plays || 0,
        likes: metrics.likes || 0,
        comments: metrics.comments || 0,
        shares: metrics.shares || 0,
      };
    } catch (error: any) {
      log.error(`Failed to get Instagram analytics for ${mediaId}`, { error: error.message });
      return { views: 0, likes: 0, comments: 0, shares: 0 };
    }
  }
}

export const instagramPublisher = new InstagramPublisher();
