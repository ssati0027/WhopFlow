// =============================================
// Whop API Integration Service
// =============================================

import { env } from '../config/env';
import { createLogger, logAutomation } from '../utils/logger';
import supabase from '../db/supabase';
import type { Deal } from '../types';

const log = createLogger('WhopService');

interface WhopDeal {
  id: string;
  name: string;
  description: string;
  community_name: string;
  member_count: number;
  payout: number;
  currency: string;
  source_url: string;
  attachments?: { url: string; filename: string; type: string }[];
  deadline?: string;
}

export class WhopService {
  private apiKey: string;
  private companyId: string;
  private baseUrl = 'https://api.whop.com/api/v1';

  constructor() {
    this.apiKey = env.WHOP_API_KEY;
    this.companyId = env.WHOP_COMPANY_ID;
  }

  private async request(endpoint: string, options: RequestInit = {}): Promise<any> {
    const url = `${this.baseUrl}${endpoint}`;
    const response = await fetch(url, {
      ...options,
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Whop API error ${response.status}: ${errorText}`);
    }

    return response.json();
  }

  /**
   * Scan marketplace for available affiliate/promo deals
   */
  async scanDeals(): Promise<WhopDeal[]> {
    log.info('Scanning Whop marketplace for deals...');
    
    try {
      // Fetch products/bounties available in the marketplace
      const response = await this.request(`/bounties?company_id=${this.companyId}`);
      
      const deals: WhopDeal[] = (response.data || []).map((item: any) => ({
        id: item.id,
        name: item.title || item.name || 'Untitled Deal',
        description: item.description || '',
        community_name: item.company?.name || 'Unknown',
        member_count: item.company?.member_count || 0,
        payout: parseFloat(item.reward_amount || item.payout || '0'),
        currency: item.currency || 'USD',
        source_url: item.url || `https://whop.com/bounties/${item.id}`,
        attachments: item.attachments || [],
        deadline: item.deadline || null,
      }));

      log.success(`Found ${deals.length} active deals`);
      return deals;
    } catch (error: any) {
      log.error('Failed to scan deals', { error: error.message });
      return [];
    }
  }

  /**
   * Join a deal / bounty
   */
  async joinDeal(dealId: string): Promise<boolean> {
    log.info(`Joining deal: ${dealId}`);
    
    try {
      await this.request(`/bounties/${dealId}/join`, { method: 'POST' });
      log.success(`Successfully joined deal: ${dealId}`);
      return true;
    } catch (error: any) {
      log.error(`Failed to join deal: ${dealId}`, { error: error.message });
      return false;
    }
  }

  /**
   * Submit analytics proof for a completed deal
   */
  async submitAnalytics(dealId: string, proofData: {
    totalViews: number;
    platformBreakdown: { platform: string; views: number; postUrl: string }[];
    screenshots?: string[];
  }): Promise<boolean> {
    log.info(`Submitting analytics for deal: ${dealId}`);
    
    try {
      await this.request(`/bounties/${dealId}/submit`, {
        method: 'POST',
        body: JSON.stringify({
          proof: proofData,
          total_views: proofData.totalViews,
          platform_data: proofData.platformBreakdown,
        }),
      });
      log.success(`Analytics submitted for deal: ${dealId}`);
      return true;
    } catch (error: any) {
      log.error(`Failed to submit analytics for deal: ${dealId}`, { error: error.message });
      return false;
    }
  }

  /**
   * Claim payout for a completed deal
   */
  async claimPayout(dealId: string): Promise<boolean> {
    log.info(`Claiming payout for deal: ${dealId}`);
    
    try {
      await this.request(`/bounties/${dealId}/claim`, { method: 'POST' });
      log.success(`Payout claimed for deal: ${dealId}`);
      return true;
    } catch (error: any) {
      log.error(`Failed to claim payout for deal: ${dealId}`, { error: error.message });
      return false;
    }
  }

  /**
   * Get deal attachments/media files
   */
  async getDealMedia(dealId: string): Promise<{ url: string; filename: string }[]> {
    try {
      const response = await this.request(`/bounties/${dealId}/attachments`);
      return (response.data || []).map((a: any) => ({
        url: a.url || a.download_url,
        filename: a.filename || a.name || `media_${Date.now()}.mp4`,
      }));
    } catch (error: any) {
      log.warn(`No attachments found for deal: ${dealId}`);
      return [];
    }
  }

  /**
   * Store discovered deals in database
   */
  async storeDeals(userId: string, whopDeals: WhopDeal[]): Promise<Deal[]> {
    const storedDeals: Deal[] = [];

    for (const wd of whopDeals) {
      // Check if deal already exists
      const { data: existing } = await supabase
        .from('deals')
        .select('id')
        .eq('whop_deal_id', wd.id)
        .eq('user_id', userId)
        .single();

      if (existing) continue; // Skip duplicates

      const { data, error } = await supabase
        .from('deals')
        .insert({
          user_id: userId,
          whop_deal_id: wd.id,
          title: wd.name,
          community_name: wd.community_name,
          community_members: wd.member_count,
          description: wd.description,
          payout_amount: wd.payout,
          payout_currency: wd.currency,
          status: 'discovered',
          source_url: wd.source_url,
          deadline_at: wd.deadline,
        })
        .select()
        .single();

      if (data) {
        storedDeals.push(data as Deal);
        await logAutomation(supabase, userId, 'deal_discovered', 'deal', data.id, {
          title: wd.name,
          payout: wd.payout,
        });
      }

      if (error) {
        log.error(`Failed to store deal: ${wd.name}`, { error: error.message });
      }
    }

    return storedDeals;
  }
}

export const whopService = new WhopService();
