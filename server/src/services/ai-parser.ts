// =============================================
// AI Requirement Parser (OpenAI)
// =============================================

import OpenAI from 'openai';
import { env } from '../config/env';
import { createLogger } from '../utils/logger';
import supabase from '../db/supabase';
import type { ParsedRequirements, Platform } from '../types';

const log = createLogger('AIParser');

const openai = new OpenAI({ apiKey: env.OPENAI_API_KEY });

const SYSTEM_PROMPT = `You are a deal requirements parser for a content creator automation platform. 
Given a promotional deal description from the Whop marketplace, extract the specific requirements into structured JSON.

You must return valid JSON with these fields:
{
  "videoCount": number (default 1),
  "videoDurationSeconds": number or null (e.g. 60 for "60s video"),
  "targetViews": number or null (e.g. 100000 for "100K views"),
  "platforms": string[] (from: "tiktok", "youtube", "instagram"),
  "deadlineDays": number or null,
  "contentType": string (e.g. "promotional", "review", "testimonial", "tutorial"),
  "restrictions": string[] (content restrictions like "no profanity"),
  "hashtags": string[] (required hashtags),
  "mentionAccounts": string[] (accounts to tag),
  "aiScore": number 0-100 (profitability score based on payout vs effort)
}

Score calculation for aiScore:
- Higher payout = higher score
- Fewer videos needed = higher score
- Longer deadline = higher score
- More platform options = higher score
- Lower view target = higher score
- Well-known community = higher score`;

/**
 * Parse deal description into structured requirements using GPT
 */
export async function parseRequirements(
  dealDescription: string,
  payoutAmount: number,
  communityMembers?: number
): Promise<ParsedRequirements> {
  log.info('Parsing deal requirements with AI...');

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: `Deal description:\n"${dealDescription}"\n\nPayout: $${payoutAmount}\nCommunity members: ${communityMembers || 'unknown'}\n\nParse this into requirements JSON.`,
        },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.1,
      max_tokens: 500,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) throw new Error('Empty AI response');

    const parsed = JSON.parse(content) as ParsedRequirements;

    // Validate and sanitize
    const result: ParsedRequirements = {
      videoCount: parsed.videoCount || 1,
      videoDurationSeconds: parsed.videoDurationSeconds || null,
      targetViews: parsed.targetViews || null,
      platforms: (parsed.platforms || ['tiktok']).filter((p: string) =>
        ['tiktok', 'youtube', 'instagram'].includes(p)
      ) as Platform[],
      deadlineDays: parsed.deadlineDays || null,
      contentType: parsed.contentType || 'promotional',
      restrictions: parsed.restrictions || [],
      hashtags: parsed.hashtags || [],
      mentionAccounts: parsed.mentionAccounts || [],
      aiScore: Math.min(100, Math.max(0, parsed.aiScore || 50)),
    };

    log.success('Requirements parsed', {
      score: result.aiScore,
      platforms: result.platforms,
      targetViews: result.targetViews,
    });

    return result;
  } catch (error: any) {
    log.error('Failed to parse requirements', { error: error.message });

    // Return sensible defaults on failure
    return {
      videoCount: 1,
      videoDurationSeconds: 60,
      targetViews: 100000,
      platforms: ['tiktok'],
      deadlineDays: 14,
      contentType: 'promotional',
      restrictions: [],
      hashtags: [],
      mentionAccounts: [],
      aiScore: 50,
    };
  }
}

/**
 * Store parsed requirements in database
 */
export async function storeRequirements(
  dealId: string,
  requirements: ParsedRequirements,
  rawText: string
): Promise<void> {
  const { error } = await supabase.from('deal_requirements').upsert({
    deal_id: dealId,
    video_count: requirements.videoCount,
    video_duration_seconds: requirements.videoDurationSeconds,
    target_views: requirements.targetViews,
    target_platforms: requirements.platforms,
    deadline_days: requirements.deadlineDays,
    content_type: requirements.contentType,
    restrictions: requirements.restrictions,
    hashtags: requirements.hashtags,
    mention_accounts: requirements.mentionAccounts,
    raw_requirements: rawText,
  }, { onConflict: 'deal_id' });

  if (error) {
    log.error('Failed to store requirements', { error: error.message });
  }

  // Update deal AI score
  await supabase
    .from('deals')
    .update({ ai_score: requirements.aiScore, status: 'qualified' })
    .eq('id', dealId);
}

/**
 * Generate video content prompt for AI video generation
 */
export async function generateVideoPrompt(
  dealTitle: string,
  requirements: ParsedRequirements,
  communityName: string
): Promise<string> {
  log.info('Generating AI video creation prompt...');

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: `You are a viral video content strategist. Create a detailed video script/prompt for a promotional video.
The video should be engaging, hook viewers in the first 3 seconds, and drive action.
Include: hook, body, call-to-action. Make it feel authentic, not salesy.`,
      },
      {
        role: 'user',
        content: `Create a ${requirements.videoDurationSeconds || 60}s video script for promoting "${communityName}" (${dealTitle}).
Content type: ${requirements.contentType}
Platforms: ${requirements.platforms.join(', ')}
Hashtags to include: ${requirements.hashtags.join(', ') || 'none specified'}
Restrictions: ${requirements.restrictions.join(', ') || 'none'}

Generate a compelling script with timestamps.`,
      },
    ],
    temperature: 0.8,
    max_tokens: 800,
  });

  return response.choices[0]?.message?.content || '';
}
