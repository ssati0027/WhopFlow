// =============================================
// WhopFlow API Client for Mobile App
// =============================================

const API_BASE = __DEV__
  ? 'http://localhost:3001/api'
  : 'https://server-bay-two-40.vercel.app/api';

interface ApiResponse<T> {
  data?: T;
  error?: string;
  success?: boolean;
}

class WhopFlowAPI {
  private userId: string = '';

  setUserId(id: string) {
    this.userId = id;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE}${endpoint}`;
    const separator = endpoint.includes('?') ? '&' : '?';

    const response = await fetch(`${url}${separator}userId=${this.userId}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Network error' }));
      throw new Error(error.error || `API error: ${response.status}`);
    }

    return response.json();
  }

  // ---- Deals ----
  async getDeals(filters?: { status?: string; minPayout?: number }) {
    let endpoint = '/deals';
    const params: string[] = [];
    if (filters?.status) params.push(`status=${filters.status}`);
    if (filters?.minPayout) params.push(`minPayout=${filters.minPayout}`);
    if (params.length) endpoint += `?${params.join('&')}`;
    return this.request<{ data: any[] }>(endpoint);
  }

  async getDeal(id: string) {
    return this.request<{ data: any }>(`/deals/${id}`);
  }

  async joinDeal(id: string) {
    return this.request<{ success: boolean }>(`/deals/${id}/join`, { method: 'POST' });
  }

  async triggerDealScan() {
    return this.request<{ success: boolean }>('/deals/scan', { method: 'POST' });
  }

  // ---- Pipeline ----
  async getPipeline() {
    return this.request<{ data: any[]; stats: { downloading: number; scheduled: number; live: number } }>('/pipeline');
  }

  async pauseItem(id: string) {
    return this.request<{ success: boolean }>(`/pipeline/${id}/pause`, { method: 'POST' });
  }

  async resumeItem(id: string) {
    return this.request<{ success: boolean }>(`/pipeline/${id}/resume`, { method: 'POST' });
  }

  async pauseAllAutomation() {
    return this.request<{ success: boolean }>('/pipeline/pause-all', {
      method: 'POST',
      body: JSON.stringify({ userId: this.userId }),
    });
  }

  async resumeAllAutomation() {
    return this.request<{ success: boolean }>('/pipeline/resume-all', {
      method: 'POST',
      body: JSON.stringify({ userId: this.userId }),
    });
  }

  // ---- Analytics ----
  async getAnalyticsOverview() {
    return this.request<{
      totalEarned: number;
      totalPending: number;
      totalViews: number;
      activeDeals: number;
      completedDeals: number;
    }>('/analytics/overview');
  }

  async getAnalyticsByPlatform() {
    return this.request<{ data: { platform: string; views: number; likes: number; comments: number; shares: number }[] }>('/analytics/by-platform');
  }

  async getClaimableDeals() {
    return this.request<{ data: any[] }>('/analytics/claimable');
  }

  // ---- Settings ----
  async getAccounts() {
    return this.request<{
      whop: { whop_username: string; connected_at: string } | null;
      socialAccounts: { platform: string; username: string; followers_count: number; is_active: boolean }[];
    }>('/settings/accounts');
  }

  async getPreferences() {
    return this.request<{ preferences: any; automation_enabled: boolean }>('/settings/preferences');
  }

  async updatePreferences(preferences: any) {
    return this.request<{ success: boolean }>('/settings/preferences', {
      method: 'PUT',
      body: JSON.stringify({ userId: this.userId, preferences }),
    });
  }

  async getAutomationLogs(limit = 20) {
    return this.request<{ data: any[] }>(`/settings/logs?limit=${limit}`);
  }

  // ---- Auth ----
  async connectWhop(data: {
    accessToken: string;
    refreshToken: string;
    whopUserId: string;
    whopUsername: string;
    companyId: string;
  }) {
    return this.request<{ success: boolean }>('/auth/whop/connect', {
      method: 'POST',
      body: JSON.stringify({ userId: this.userId, ...data }),
    });
  }

  async getTikTokAuthUrl() {
    return this.request<{ url: string }>(`/auth/tiktok/auth-url`);
  }

  async getYouTubeAuthUrl() {
    return this.request<{ url: string }>(`/auth/youtube/auth-url`);
  }

  async getInstagramAuthUrl() {
    return this.request<{ url: string }>(`/auth/instagram/auth-url`);
  }

  async disconnectSocial(platform: string) {
    return this.request<{ success: boolean }>('/auth/social/disconnect', {
      method: 'POST',
      body: JSON.stringify({ userId: this.userId, platform }),
    });
  }
}

export const api = new WhopFlowAPI();
export default api;
