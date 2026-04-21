-- =============================================
-- WhopFlow Database Schema
-- Run this in Supabase SQL Editor
-- =============================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- USERS
-- =============================================
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  display_name TEXT,
  avatar_url TEXT,
  whop_connected BOOLEAN DEFAULT FALSE,
  automation_enabled BOOLEAN DEFAULT TRUE,
  preferences JSONB DEFAULT '{
    "min_payout": 50,
    "auto_join": true,
    "max_deals_per_day": 5,
    "preferred_platforms": ["tiktok", "youtube", "instagram"],
    "posting_schedule": "optimal",
    "auto_claim": true
  }'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- WHOP CONNECTIONS
-- =============================================
CREATE TABLE IF NOT EXISTS whop_connections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  whop_user_id TEXT NOT NULL,
  whop_username TEXT,
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  company_id TEXT,
  token_expires_at TIMESTAMPTZ,
  connected_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

-- =============================================
-- SOCIAL ACCOUNTS
-- =============================================
CREATE TABLE IF NOT EXISTS social_accounts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  platform TEXT NOT NULL CHECK (platform IN ('tiktok', 'youtube', 'instagram', 'twitter', 'facebook')),
  platform_user_id TEXT,
  username TEXT,
  display_name TEXT,
  avatar_url TEXT,
  followers_count INTEGER DEFAULT 0,
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  token_expires_at TIMESTAMPTZ,
  scopes TEXT[],
  is_active BOOLEAN DEFAULT TRUE,
  connected_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, platform)
);

-- =============================================
-- DEALS (discovered from Whop)
-- =============================================
CREATE TABLE IF NOT EXISTS deals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  whop_deal_id TEXT,
  title TEXT NOT NULL,
  community_name TEXT,
  community_members INTEGER,
  description TEXT,
  payout_amount DECIMAL(10, 2) NOT NULL,
  payout_currency TEXT DEFAULT 'USD',
  status TEXT DEFAULT 'discovered' CHECK (status IN (
    'discovered',    -- found by scanner
    'evaluating',    -- AI is parsing requirements
    'qualified',     -- meets user criteria
    'joined',        -- auto-joined
    'downloading',   -- getting media
    'processing',    -- editing clips
    'publishing',    -- posting to platforms
    'tracking',      -- monitoring views
    'target_reached',-- views hit, ready to claim
    'claiming',      -- submitting proof
    'claimed',       -- payout requested
    'paid',          -- money received
    'rejected',      -- didn't qualify
    'failed',        -- something went wrong
    'expired'        -- deadline passed
  )),
  ai_score INTEGER DEFAULT 0,  -- 0-100 profitability score
  source_url TEXT,
  deadline_at TIMESTAMPTZ,
  discovered_at TIMESTAMPTZ DEFAULT NOW(),
  joined_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- DEAL REQUIREMENTS (AI-parsed)
-- =============================================
CREATE TABLE IF NOT EXISTS deal_requirements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
  video_count INTEGER DEFAULT 1,
  video_duration_seconds INTEGER,  -- e.g. 60
  target_views INTEGER,             -- e.g. 100000
  target_platforms TEXT[],           -- e.g. ['tiktok', 'instagram']
  deadline_days INTEGER,             -- e.g. 14
  content_type TEXT DEFAULT 'promotional',
  restrictions TEXT[],               -- e.g. ['no profanity', 'must tag @brand']
  hashtags TEXT[],
  mention_accounts TEXT[],
  raw_requirements TEXT,             -- original text from Whop
  parsed_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(deal_id)
);

-- =============================================
-- MEDIA QUEUE
-- =============================================
CREATE TABLE IF NOT EXISTS media_queue (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  source_type TEXT DEFAULT 'download' CHECK (source_type IN ('download', 'ai_generated')),
  source_url TEXT,                   -- download URL from Whop
  file_path TEXT,                    -- Supabase Storage path
  file_size_bytes BIGINT,
  duration_seconds INTEGER,
  original_filename TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN (
    'pending',       -- waiting to process
    'downloading',   -- downloading from source
    'downloaded',    -- raw file ready
    'generating',    -- AI generating video
    'editing',       -- auto-editing (trim, captions)
    'ready',         -- processed, ready to publish
    'publishing',    -- being published
    'published',     -- all platforms done
    'failed'         -- error occurred
  )),
  processing_metadata JSONB DEFAULT '{}'::jsonb,  -- trim points, caption data, etc.
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- PUBLICATIONS (per platform per media)
-- =============================================
CREATE TABLE IF NOT EXISTS publications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  media_id UUID REFERENCES media_queue(id) ON DELETE CASCADE,
  deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  social_account_id UUID REFERENCES social_accounts(id) ON DELETE SET NULL,
  platform TEXT NOT NULL,
  platform_post_id TEXT,             -- TikTok/YT/IG post ID
  platform_post_url TEXT,
  title TEXT,
  description TEXT,
  hashtags TEXT[],
  status TEXT DEFAULT 'pending' CHECK (status IN (
    'pending',
    'uploading',
    'processing',    -- platform processing
    'published',
    'failed'
  )),
  published_at TIMESTAMPTZ,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- ANALYTICS SNAPSHOTS
-- =============================================
CREATE TABLE IF NOT EXISTS analytics_snapshots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  publication_id UUID REFERENCES publications(id) ON DELETE CASCADE,
  deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
  platform TEXT NOT NULL,
  views INTEGER DEFAULT 0,
  likes INTEGER DEFAULT 0,
  comments INTEGER DEFAULT 0,
  shares INTEGER DEFAULT 0,
  engagement_rate DECIMAL(5, 2) DEFAULT 0,
  snapshot_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- PAYOUTS
-- =============================================
CREATE TABLE IF NOT EXISTS payouts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  amount DECIMAL(10, 2) NOT NULL,
  currency TEXT DEFAULT 'USD',
  status TEXT DEFAULT 'pending' CHECK (status IN (
    'pending',        -- ready to submit
    'proof_submitted',-- analytics sent to Whop
    'approved',       -- Whop approved
    'paid',           -- money received
    'rejected'        -- Whop rejected
  )),
  proof_data JSONB,                  -- screenshots, analytics data
  whop_payout_id TEXT,
  submitted_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- AUTOMATION LOGS (audit trail)
-- =============================================
CREATE TABLE IF NOT EXISTS automation_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,              -- e.g. 'deal_discovered', 'video_published', 'payout_claimed'
  entity_type TEXT,                  -- e.g. 'deal', 'media', 'publication'
  entity_id UUID,
  details JSONB DEFAULT '{}'::jsonb,
  status TEXT DEFAULT 'success' CHECK (status IN ('success', 'error', 'warning')),
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- INDEXES for performance
-- =============================================
CREATE INDEX IF NOT EXISTS idx_deals_user_status ON deals(user_id, status);
CREATE INDEX IF NOT EXISTS idx_deals_status ON deals(status);
CREATE INDEX IF NOT EXISTS idx_media_queue_status ON media_queue(status);
CREATE INDEX IF NOT EXISTS idx_publications_deal ON publications(deal_id);
CREATE INDEX IF NOT EXISTS idx_publications_platform ON publications(platform);
CREATE INDEX IF NOT EXISTS idx_analytics_publication ON analytics_snapshots(publication_id);
CREATE INDEX IF NOT EXISTS idx_analytics_deal ON analytics_snapshots(deal_id);
CREATE INDEX IF NOT EXISTS idx_automation_logs_user ON automation_logs(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payouts_user_status ON payouts(user_id, status);

-- =============================================
-- UPDATED_AT TRIGGER
-- =============================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_users_updated_at
  BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_deals_updated_at
  BEFORE UPDATE ON deals FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_media_queue_updated_at
  BEFORE UPDATE ON media_queue FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_social_accounts_updated_at
  BEFORE UPDATE ON social_accounts FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================
-- ENABLE REALTIME for mobile app
-- =============================================
ALTER PUBLICATION supabase_realtime ADD TABLE deals;
ALTER PUBLICATION supabase_realtime ADD TABLE media_queue;
ALTER PUBLICATION supabase_realtime ADD TABLE publications;
ALTER PUBLICATION supabase_realtime ADD TABLE analytics_snapshots;
ALTER PUBLICATION supabase_realtime ADD TABLE payouts;
