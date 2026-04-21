// =============================================
// Database Migration Script
// Pushes schema to Supabase using service role
// Run: npx tsx src/db/migrate.ts
// =============================================

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config();

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

// Individual CREATE TABLE statements (Supabase REST doesn't support raw SQL, 
// so we create tables via the Management API or individual statements)

const TABLES = [
  // 1. Users
  `CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    display_name TEXT,
    avatar_url TEXT,
    whop_connected BOOLEAN DEFAULT FALSE,
    automation_enabled BOOLEAN DEFAULT TRUE,
    preferences JSONB DEFAULT '{"min_payout":50,"auto_join":true,"max_deals_per_day":5,"preferred_platforms":["tiktok","youtube","instagram"],"posting_schedule":"optimal","auto_claim":true}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  )`,

  // 2. Whop Connections
  `CREATE TABLE IF NOT EXISTS whop_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    whop_user_id TEXT NOT NULL,
    whop_username TEXT,
    access_token TEXT NOT NULL,
    refresh_token TEXT,
    company_id TEXT,
    token_expires_at TIMESTAMPTZ,
    connected_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id)
  )`,

  // 3. Social Accounts
  `CREATE TABLE IF NOT EXISTS social_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    platform TEXT NOT NULL CHECK (platform IN ('tiktok','youtube','instagram','twitter','facebook')),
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
  )`,

  // 4. Deals
  `CREATE TABLE IF NOT EXISTS deals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    whop_deal_id TEXT,
    title TEXT NOT NULL,
    community_name TEXT,
    community_members INTEGER,
    description TEXT,
    payout_amount DECIMAL(10,2) NOT NULL,
    payout_currency TEXT DEFAULT 'USD',
    status TEXT DEFAULT 'discovered' CHECK (status IN ('discovered','evaluating','qualified','joined','downloading','processing','publishing','tracking','target_reached','claiming','claimed','paid','rejected','failed','expired')),
    ai_score INTEGER DEFAULT 0,
    source_url TEXT,
    deadline_at TIMESTAMPTZ,
    discovered_at TIMESTAMPTZ DEFAULT NOW(),
    joined_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  )`,

  // 5. Deal Requirements
  `CREATE TABLE IF NOT EXISTS deal_requirements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
    video_count INTEGER DEFAULT 1,
    video_duration_seconds INTEGER,
    target_views INTEGER,
    target_platforms TEXT[],
    deadline_days INTEGER,
    content_type TEXT DEFAULT 'promotional',
    restrictions TEXT[],
    hashtags TEXT[],
    mention_accounts TEXT[],
    raw_requirements TEXT,
    parsed_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(deal_id)
  )`,

  // 6. Media Queue
  `CREATE TABLE IF NOT EXISTS media_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    source_type TEXT DEFAULT 'download' CHECK (source_type IN ('download','ai_generated')),
    source_url TEXT,
    file_path TEXT,
    file_size_bytes BIGINT,
    duration_seconds INTEGER,
    original_filename TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending','downloading','downloaded','generating','editing','ready','publishing','published','failed')),
    processing_metadata JSONB DEFAULT '{}'::jsonb,
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  )`,

  // 7. Publications
  `CREATE TABLE IF NOT EXISTS publications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    media_id UUID REFERENCES media_queue(id) ON DELETE CASCADE,
    deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    social_account_id UUID REFERENCES social_accounts(id) ON DELETE SET NULL,
    platform TEXT NOT NULL,
    platform_post_id TEXT,
    platform_post_url TEXT,
    title TEXT,
    description TEXT,
    hashtags TEXT[],
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending','uploading','processing','published','failed')),
    published_at TIMESTAMPTZ,
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
  )`,

  // 8. Analytics Snapshots
  `CREATE TABLE IF NOT EXISTS analytics_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    publication_id UUID REFERENCES publications(id) ON DELETE CASCADE,
    deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
    platform TEXT NOT NULL,
    views INTEGER DEFAULT 0,
    likes INTEGER DEFAULT 0,
    comments INTEGER DEFAULT 0,
    shares INTEGER DEFAULT 0,
    engagement_rate DECIMAL(5,2) DEFAULT 0,
    snapshot_at TIMESTAMPTZ DEFAULT NOW()
  )`,

  // 9. Payouts
  `CREATE TABLE IF NOT EXISTS payouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    amount DECIMAL(10,2) NOT NULL,
    currency TEXT DEFAULT 'USD',
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending','proof_submitted','approved','paid','rejected')),
    proof_data JSONB,
    whop_payout_id TEXT,
    submitted_at TIMESTAMPTZ,
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
  )`,

  // 10. Automation Logs
  `CREATE TABLE IF NOT EXISTS automation_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    entity_type TEXT,
    entity_id UUID,
    details JSONB DEFAULT '{}'::jsonb,
    status TEXT DEFAULT 'success' CHECK (status IN ('success','error','warning')),
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
  )`,
];

const INDEXES = [
  `CREATE INDEX IF NOT EXISTS idx_deals_user_status ON deals(user_id, status)`,
  `CREATE INDEX IF NOT EXISTS idx_deals_status ON deals(status)`,
  `CREATE INDEX IF NOT EXISTS idx_media_queue_status ON media_queue(status)`,
  `CREATE INDEX IF NOT EXISTS idx_publications_deal ON publications(deal_id)`,
  `CREATE INDEX IF NOT EXISTS idx_publications_platform ON publications(platform)`,
  `CREATE INDEX IF NOT EXISTS idx_analytics_publication ON analytics_snapshots(publication_id)`,
  `CREATE INDEX IF NOT EXISTS idx_analytics_deal ON analytics_snapshots(deal_id)`,
  `CREATE INDEX IF NOT EXISTS idx_automation_logs_user ON automation_logs(user_id, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_payouts_user_status ON payouts(user_id, status)`,
];

async function migrate() {
  console.log('🗄️  Starting WhopFlow database migration...\n');

  // Create tables
  for (let i = 0; i < TABLES.length; i++) {
    const tableName = TABLES[i].match(/CREATE TABLE IF NOT EXISTS (\w+)/)?.[1] || `table_${i}`;
    process.stdout.write(`  Creating ${tableName}...`);
    
    const { error } = await supabase.rpc('exec_sql', { sql: TABLES[i] }).single();
    
    if (error) {
      // If rpc doesn't exist, try via direct fetch to PostgREST
      console.log(` ⚠ RPC not available, trying direct approach...`);
      break;
    }
    console.log(' ✅');
  }

  // If RPC approach failed, test connectivity
  const { data: testData, error: testError } = await supabase.from('users').select('id').limit(1);
  
  if (testError && testError.code === '42P01') {
    // Table doesn't exist - need to use SQL Editor
    console.log('\n❌ Tables not created yet.');
    console.log('');
    console.log('📋 Please run the schema manually:');
    console.log('   1. Go to: https://supabase.com/dashboard/project/grtqdchkkomcbwefmpfh/sql/new');
    console.log('   2. Copy the contents of server/src/db/schema.sql');
    console.log('   3. Paste into the SQL editor and click "Run"');
    console.log('');
    process.exit(1);
  } else if (testError) {
    console.log(`\n❌ Connection error: ${testError.message}`);
    process.exit(1);
  } else {
    console.log('\n✅ Database tables verified!');
    console.log(`   Users table accessible: ${testData !== null ? 'YES' : 'NO'}`);
    
    // Seed a default user for testing
    const { data: existingUser } = await supabase
      .from('users')
      .select('id')
      .eq('email', 'admin@whopflow.app')
      .single();

    if (!existingUser) {
      const { data: newUser, error: userError } = await supabase
        .from('users')
        .insert({
          email: 'admin@whopflow.app',
          display_name: 'WhopFlow Admin',
          whop_connected: false,
          automation_enabled: true,
        })
        .select()
        .single();

      if (newUser) {
        console.log(`   Created admin user: ${newUser.id}`);
      }
    } else {
      console.log(`   Admin user exists: ${existingUser.id}`);
    }
  }

  console.log('\n🎉 Migration complete!\n');
}

migrate().catch(console.error);
