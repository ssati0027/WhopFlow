// =============================================
// YouTube Data API v3 Publisher (Shorts)
// =============================================

import { google, youtube_v3 } from 'googleapis';
import { createLogger } from '../../utils/logger';
import { env } from '../../config/env';
import { Readable } from 'stream';
import type { PublishResult, PlatformAnalytics } from '../../types';

const log = createLogger('YouTube');

export class YouTubePublisher {
  private clientId: string;
  private clientSecret: string;

  constructor() {
    this.clientId = env.GOOGLE_CLIENT_ID || '';
    this.clientSecret = env.GOOGLE_CLIENT_SECRET || '';
  }

  /**
   * Create OAuth2 client for a user
   */
  private getOAuth2Client(redirectUri: string) {
    return new google.auth.OAuth2(this.clientId, this.clientSecret, redirectUri);
  }

  /**
   * Get OAuth2 authorization URL
   */
  getAuthUrl(redirectUri: string, state: string): string {
    const oauth2Client = this.getOAuth2Client(redirectUri);
    return oauth2Client.generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent',
      scope: [
        'https://www.googleapis.com/auth/youtube.upload',
        'https://www.googleapis.com/auth/youtube.readonly',
        'https://www.googleapis.com/auth/yt-analytics.readonly',
      ],
      state,
    });
  }

  /**
   * Exchange auth code for tokens
   */
  async exchangeToken(code: string, redirectUri: string): Promise<{
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  }> {
    const oauth2Client = this.getOAuth2Client(redirectUri);
    const { tokens } = await oauth2Client.getToken(code);
    return {
      accessToken: tokens.access_token || '',
      refreshToken: tokens.refresh_token || '',
      expiresIn: tokens.expiry_date ? Math.floor((tokens.expiry_date - Date.now()) / 1000) : 3600,
    };
  }

  /**
   * Publish a YouTube Short
   */
  async publishShort(
    accessToken: string,
    refreshToken: string,
    videoBuffer: Buffer,
    metadata: {
      title: string;
      description: string;
      hashtags?: string[];
      tags?: string[];
    }
  ): Promise<PublishResult> {
    log.info(`Publishing YouTube Short: ${metadata.title}`);

    try {
      const oauth2Client = this.getOAuth2Client('');
      oauth2Client.setCredentials({
        access_token: accessToken,
        refresh_token: refreshToken,
      });

      const youtube = google.youtube({ version: 'v3', auth: oauth2Client });

      const description = metadata.hashtags?.length
        ? `${metadata.description}\n\n${metadata.hashtags.map(h => `#${h}`).join(' ')}\n\n#Shorts`
        : `${metadata.description}\n\n#Shorts`;

      // Resumable upload
      const res = await youtube.videos.insert({
        part: ['snippet', 'status'],
        requestBody: {
          snippet: {
            title: metadata.title.slice(0, 100),
            description: description.slice(0, 5000),
            tags: metadata.tags || [],
            categoryId: '22', // People & Blogs
          },
          status: {
            privacyStatus: 'public',
            selfDeclaredMadeForKids: false,
          },
        },
        media: {
          body: Readable.from(videoBuffer),
          mimeType: 'video/mp4',
        },
      });

      const videoId = res.data.id;
      log.success(`Published to YouTube! Video ID: ${videoId}`);

      return {
        success: true,
        platformPostId: videoId || undefined,
        platformPostUrl: `https://youtube.com/shorts/${videoId}`,
      };
    } catch (error: any) {
      log.error('YouTube publish failed', { error: error.message });
      return { success: false, error: error.message };
    }
  }

  /**
   * Get video analytics
   */
  async getAnalytics(
    accessToken: string,
    refreshToken: string,
    videoId: string
  ): Promise<PlatformAnalytics> {
    try {
      const oauth2Client = this.getOAuth2Client('');
      oauth2Client.setCredentials({
        access_token: accessToken,
        refresh_token: refreshToken,
      });

      const youtube = google.youtube({ version: 'v3', auth: oauth2Client });

      const res = await youtube.videos.list({
        part: ['statistics'],
        id: [videoId],
      });

      const stats = res.data.items?.[0]?.statistics;

      return {
        views: parseInt(stats?.viewCount || '0', 10),
        likes: parseInt(stats?.likeCount || '0', 10),
        comments: parseInt(stats?.commentCount || '0', 10),
        shares: 0, // YouTube doesn't expose share count easily
      };
    } catch (error: any) {
      log.error(`Failed to get YouTube analytics for ${videoId}`, { error: error.message });
      return { views: 0, likes: 0, comments: 0, shares: 0 };
    }
  }
}

export const youtubePublisher = new YouTubePublisher();
