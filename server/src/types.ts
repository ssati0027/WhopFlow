// =============================================
// WhopFlow Type Definitions
// =============================================

export type Platform = 'tiktok' | 'youtube' | 'instagram' | 'twitter' | 'facebook';

export type DealStatus =
  | 'discovered'
  | 'evaluating'
  | 'qualified'
  | 'joined'
  | 'downloading'
  | 'processing'
  | 'publishing'
  | 'tracking'
  | 'target_reached'
  | 'claiming'
  | 'claimed'
  | 'paid'
  | 'rejected'
  | 'failed'
  | 'expired';

export type MediaStatus =
  | 'pending'
  | 'downloading'
  | 'downloaded'
  | 'generating'
  | 'editing'
  | 'ready'
  | 'publishing'
  | 'published'
  | 'failed';

export type PublicationStatus = 'pending' | 'uploading' | 'processing' | 'published' | 'failed';

export type PayoutStatus = 'pending' | 'proof_submitted' | 'approved' | 'paid' | 'rejected';

// =============================================
// Database Row Types
// =============================================

export interface User {
  id: string;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  whop_connected: boolean;
  automation_enabled: boolean;
  preferences: UserPreferences;
  created_at: string;
  updated_at: string;
}

export interface UserPreferences {
  min_payout: number;
  auto_join: boolean;
  max_deals_per_day: number;
  preferred_platforms: Platform[];
  posting_schedule: 'optimal' | 'immediate' | 'custom';
  auto_claim: boolean;
}

export interface WhopConnection {
  id: string;
  user_id: string;
  whop_user_id: string;
  whop_username: string | null;
  access_token: string;
  refresh_token: string | null;
  company_id: string | null;
  token_expires_at: string | null;
  connected_at: string;
}

export interface SocialAccount {
  id: string;
  user_id: string;
  platform: Platform;
  platform_user_id: string | null;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  followers_count: number;
  access_token: string;
  refresh_token: string | null;
  token_expires_at: string | null;
  scopes: string[] | null;
  is_active: boolean;
  connected_at: string;
  updated_at: string;
}

export interface Deal {
  id: string;
  user_id: string;
  whop_deal_id: string | null;
  title: string;
  community_name: string | null;
  community_members: number | null;
  description: string | null;
  payout_amount: number;
  payout_currency: string;
  status: DealStatus;
  ai_score: number;
  source_url: string | null;
  deadline_at: string | null;
  discovered_at: string;
  joined_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DealRequirements {
  id: string;
  deal_id: string;
  video_count: number;
  video_duration_seconds: number | null;
  target_views: number | null;
  target_platforms: Platform[];
  deadline_days: number | null;
  content_type: string;
  restrictions: string[] | null;
  hashtags: string[] | null;
  mention_accounts: string[] | null;
  raw_requirements: string | null;
  parsed_at: string;
}

export interface MediaQueueItem {
  id: string;
  deal_id: string;
  user_id: string;
  source_type: 'download' | 'ai_generated';
  source_url: string | null;
  file_path: string | null;
  file_size_bytes: number | null;
  duration_seconds: number | null;
  original_filename: string | null;
  status: MediaStatus;
  processing_metadata: Record<string, any>;
  error_message: string | null;
  retry_count: number;
  created_at: string;
  updated_at: string;
}

export interface Publication {
  id: string;
  media_id: string;
  deal_id: string;
  user_id: string;
  social_account_id: string | null;
  platform: Platform;
  platform_post_id: string | null;
  platform_post_url: string | null;
  title: string | null;
  description: string | null;
  hashtags: string[] | null;
  status: PublicationStatus;
  published_at: string | null;
  error_message: string | null;
  created_at: string;
}

export interface AnalyticsSnapshot {
  id: string;
  publication_id: string;
  deal_id: string;
  platform: Platform;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  engagement_rate: number;
  snapshot_at: string;
}

export interface Payout {
  id: string;
  deal_id: string;
  user_id: string;
  amount: number;
  currency: string;
  status: PayoutStatus;
  proof_data: Record<string, any> | null;
  whop_payout_id: string | null;
  submitted_at: string | null;
  paid_at: string | null;
  created_at: string;
}

export interface AutomationLog {
  id: string;
  user_id: string;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  details: Record<string, any>;
  status: 'success' | 'error' | 'warning';
  error_message: string | null;
  created_at: string;
}

// =============================================
// AI Parser Types
// =============================================

export interface ParsedRequirements {
  videoCount: number;
  videoDurationSeconds: number | null;
  targetViews: number | null;
  platforms: Platform[];
  deadlineDays: number | null;
  contentType: string;
  restrictions: string[];
  hashtags: string[];
  mentionAccounts: string[];
  aiScore: number;
}

// =============================================
// Publisher Types
// =============================================

export interface PublishResult {
  success: boolean;
  platformPostId?: string;
  platformPostUrl?: string;
  error?: string;
}

export interface PlatformAnalytics {
  views: number;
  likes: number;
  comments: number;
  shares: number;
}
