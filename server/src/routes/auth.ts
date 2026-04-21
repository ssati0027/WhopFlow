// =============================================
// Auth Routes — OAuth flows for Whop + Social
// =============================================

import { Router, Request, Response } from 'express';
import supabase from '../db/supabase';
import { tiktokPublisher } from '../services/publishers/tiktok';
import { youtubePublisher } from '../services/publishers/youtube';
import { instagramPublisher } from '../services/publishers/instagram';
import { createLogger } from '../utils/logger';

const log = createLogger('AuthRoutes');
const router = Router();

const REDIRECT_BASE = process.env.NODE_ENV === 'production'
  ? 'https://your-railway-app.railway.app'
  : 'http://localhost:3001';

// ---- Whop OAuth ----
router.post('/whop/connect', async (req: Request, res: Response) => {
  try {
    const { userId, accessToken, refreshToken, whopUserId, whopUsername, companyId } = req.body;

    const { error } = await supabase.from('whop_connections').upsert({
      user_id: userId,
      whop_user_id: whopUserId,
      whop_username: whopUsername,
      access_token: accessToken,
      refresh_token: refreshToken,
      company_id: companyId,
      connected_at: new Date().toISOString(),
    }, { onConflict: 'user_id' });

    if (error) throw error;

    await supabase.from('users').update({ whop_connected: true }).eq('id', userId);

    res.json({ success: true, message: 'Whop connected' });
  } catch (error: any) {
    log.error('Whop connect failed', { error: error.message });
    res.status(500).json({ error: error.message });
  }
});

// ---- TikTok OAuth ----
router.get('/tiktok/auth-url', (req: Request, res: Response) => {
  const { userId } = req.query;
  const redirectUri = `${REDIRECT_BASE}/api/auth/tiktok/callback`;
  const url = tiktokPublisher.getAuthUrl(redirectUri, userId as string);
  res.json({ url });
});

router.get('/tiktok/callback', async (req: Request, res: Response) => {
  try {
    const { code, state: userId } = req.query;
    const redirectUri = `${REDIRECT_BASE}/api/auth/tiktok/callback`;

    const tokens = await tiktokPublisher.exchangeToken(code as string, redirectUri);

    await supabase.from('social_accounts').upsert({
      user_id: userId as string,
      platform: 'tiktok',
      platform_user_id: tokens.openId,
      access_token: tokens.accessToken,
      refresh_token: tokens.refreshToken,
      token_expires_at: new Date(Date.now() + tokens.expiresIn * 1000).toISOString(),
      scopes: ['video.publish', 'video.upload', 'user.info.basic'],
      is_active: true,
      connected_at: new Date().toISOString(),
    }, { onConflict: 'user_id,platform' });

    res.send('<html><body><h1>TikTok Connected! ✅</h1><p>You can close this window.</p></body></html>');
  } catch (error: any) {
    log.error('TikTok callback failed', { error: error.message });
    res.status(500).send('Connection failed');
  }
});

// ---- YouTube OAuth ----
router.get('/youtube/auth-url', (req: Request, res: Response) => {
  const { userId } = req.query;
  const redirectUri = `${REDIRECT_BASE}/api/auth/youtube/callback`;
  const url = youtubePublisher.getAuthUrl(redirectUri, userId as string);
  res.json({ url });
});

router.get('/youtube/callback', async (req: Request, res: Response) => {
  try {
    const { code, state: userId } = req.query;
    const redirectUri = `${REDIRECT_BASE}/api/auth/youtube/callback`;

    const tokens = await youtubePublisher.exchangeToken(code as string, redirectUri);

    await supabase.from('social_accounts').upsert({
      user_id: userId as string,
      platform: 'youtube',
      access_token: tokens.accessToken,
      refresh_token: tokens.refreshToken,
      token_expires_at: new Date(Date.now() + tokens.expiresIn * 1000).toISOString(),
      scopes: ['youtube.upload', 'youtube.readonly'],
      is_active: true,
      connected_at: new Date().toISOString(),
    }, { onConflict: 'user_id,platform' });

    res.send('<html><body><h1>YouTube Connected! ✅</h1><p>You can close this window.</p></body></html>');
  } catch (error: any) {
    log.error('YouTube callback failed', { error: error.message });
    res.status(500).send('Connection failed');
  }
});

// ---- Instagram OAuth ----
router.get('/instagram/auth-url', (req: Request, res: Response) => {
  const { userId } = req.query;
  const redirectUri = `${REDIRECT_BASE}/api/auth/instagram/callback`;
  const url = instagramPublisher.getAuthUrl(redirectUri, userId as string);
  res.json({ url });
});

router.get('/instagram/callback', async (req: Request, res: Response) => {
  try {
    const { code, state: userId } = req.query;
    const redirectUri = `${REDIRECT_BASE}/api/auth/instagram/callback`;

    const tokens = await instagramPublisher.exchangeToken(code as string, redirectUri);

    await supabase.from('social_accounts').upsert({
      user_id: userId as string,
      platform: 'instagram',
      platform_user_id: tokens.igUserId,
      access_token: tokens.accessToken,
      token_expires_at: new Date(Date.now() + tokens.expiresIn * 1000).toISOString(),
      scopes: ['instagram_basic', 'instagram_content_publish'],
      is_active: true,
      connected_at: new Date().toISOString(),
    }, { onConflict: 'user_id,platform' });

    res.send('<html><body><h1>Instagram Connected! ✅</h1><p>You can close this window.</p></body></html>');
  } catch (error: any) {
    log.error('Instagram callback failed', { error: error.message });
    res.status(500).send('Connection failed');
  }
});

// ---- Disconnect social account ----
router.post('/social/disconnect', async (req: Request, res: Response) => {
  try {
    const { userId, platform } = req.body;

    await supabase
      .from('social_accounts')
      .update({ is_active: false })
      .eq('user_id', userId)
      .eq('platform', platform);

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
