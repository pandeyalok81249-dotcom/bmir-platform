import {
  Innovation,
  PatentRecord,
  ResearchProject,
  Experiment,
  FeasibilityEvaluation,
  InnovationRoadmap,
  KnowledgeDocument,
  CollaborationEnquiry,
  User,
  DashboardMetrics,
} from '@/types/bmir';

const API_BASE = '/api/v1/bmir';

function getAuthHeader(): Record<string, string> {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('bmir_access_token');
    if (token) {
      return { Authorization: `Bearer ${token}` };
    }
  }
  return {};
}

export const bmirApi = {
  // Innovations
  async getInnovations(params?: { q?: string; domain?: string; stage?: string }): Promise<Innovation[]> {
    try {
      const searchParams = new URLSearchParams();
      if (params?.q) searchParams.set('q', params.q);
      if (params?.domain) searchParams.set('domain', params.domain);
      if (params?.stage) searchParams.set('stage', params.stage);

      const res = await fetch(`${API_BASE}/innovations?${searchParams.toString()}`, {
        headers: getAuthHeader(),
      });
      if (res.ok) return await res.json();
    } catch (err) {
      console.warn('API fetch failed, falling back:', err);
    }
    return [];
  },

  async getInnovationDetail(id: string): Promise<any> {
    const res = await fetch(`${API_BASE}/innovations/${id}`, {
      headers: getAuthHeader(),
    });
    if (!res.ok) throw new Error('Failed to load innovation detail');
    return await res.json();
  },

  async getDomainsList(): Promise<{ domain: string; count: number }[]> {
    try {
      const res = await fetch(`${API_BASE}/innovations/domains/list`);
      if (res.ok) return await res.json();
    } catch {}
    return [];
  },

  // Patents
  async getPatentRecords(params?: { patent_type?: string; q?: string }): Promise<PatentRecord[]> {
    try {
      const searchParams = new URLSearchParams();
      if (params?.patent_type) searchParams.set('patent_type', params.patent_type);
      if (params?.q) searchParams.set('q', params.q);

      const res = await fetch(`${API_BASE}/patents?${searchParams.toString()}`, {
        headers: getAuthHeader(),
      });
      if (res.ok) return await res.json();
    } catch {}
    return [];
  },

  async getPatentDetail(id: string): Promise<PatentRecord> {
    const res = await fetch(`${API_BASE}/patents/${id}`, {
      headers: getAuthHeader(),
    });
    if (!res.ok) throw new Error('Patent record not found');
    return await res.json();
  },

  // Projects
  async getResearchProjects(params?: { domain?: string; status?: string }): Promise<ResearchProject[]> {
    try {
      const searchParams = new URLSearchParams();
      if (params?.domain) searchParams.set('domain', params.domain);
      if (params?.status) searchParams.set('status', params.status);

      const res = await fetch(`${API_BASE}/projects?${searchParams.toString()}`);
      if (res.ok) return await res.json();
    } catch {}
    return [];
  },

  async getProjectDetail(id: string): Promise<ResearchProject> {
    const res = await fetch(`${API_BASE}/projects/${id}`);
    if (!res.ok) throw new Error('Project not found');
    return await res.json();
  },

  // Experiments
  async getExperiments(params?: { project_id?: string; domain?: string }): Promise<Experiment[]> {
    try {
      const searchParams = new URLSearchParams();
      if (params?.project_id) searchParams.set('project_id', params.project_id);
      if (params?.domain) searchParams.set('domain', params.domain);

      const res = await fetch(`${API_BASE}/experiments?${searchParams.toString()}`);
      if (res.ok) return await res.json();
    } catch {}
    return [];
  },

  async createExperiment(data: Partial<Experiment>): Promise<any> {
    const res = await fetch(`${API_BASE}/experiments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create experiment');
    return await res.json();
  },

  // Collaboration
  async submitCollaborationEnquiry(data: CollaborationEnquiry): Promise<{ enquiry_number: string; message: string }> {
    const res = await fetch(`${API_BASE}/collaboration/enquiry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Submission failed');
    return await res.json();
  },

  async getCollaborationEnquiries(): Promise<CollaborationEnquiry[]> {
    const res = await fetch(`${API_BASE}/collaboration/enquiries`, {
      headers: getAuthHeader(),
    });
    if (!res.ok) throw new Error('Unauthorized or failed to fetch enquiries');
    return await res.json();
  },

  async updateEnquiryStatus(id: string, status: string, internal_notes?: string): Promise<any> {
    const res = await fetch(`${API_BASE}/collaboration/enquiries/${id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ status, internal_notes }),
    });
    return await res.json();
  },

  // Dashboard Stats
  async getDashboardStats(): Promise<{
    metrics: DashboardMetrics;
    verification_breakdown?: {
      innovations: Record<string, number>;
      patents: Record<string, number>;
      projects: Record<string, number>;
    };
    recent_innovations?: Array<any>;
    recent_patents?: Array<any>;
    active_projects?: Array<any>;
    domain_distribution: Array<{ domain: string; count: number }>;
    stage_distribution: Array<{ stage: string; count: number }>;
    recent_activity: Array<any>;
    user_profile?: any;
  }> {
    const res = await fetch(`${API_BASE}/dashboard/stats`, {
      headers: getAuthHeader(),
    });
    if (!res.ok) throw new Error('Failed to fetch dashboard stats');
    return await res.json();
  },

  async globalSearch(q: string): Promise<{ query: string; total: number; results: Array<any> }> {
    const res = await fetch(`${API_BASE}/dashboard/search?q=${encodeURIComponent(q)}`, {
      headers: getAuthHeader(),
    });
    if (!res.ok) return { query: q, total: 0, results: [] };
    return await res.json();
  },

  async getNotifications(category?: string): Promise<{ notifications: Array<any>; unread_count: number }> {
    const url = category && category !== 'all'
      ? `${API_BASE}/dashboard/notifications?category=${encodeURIComponent(category)}`
      : `${API_BASE}/dashboard/notifications`;
    const res = await fetch(url, {
      headers: getAuthHeader(),
    });
    if (!res.ok) return { notifications: [], unread_count: 0 };
    return await res.json();
  },

  async markNotificationRead(id: string): Promise<any> {
    const res = await fetch(`${API_BASE}/dashboard/notifications/${id}/read`, {
      method: 'PUT',
      headers: getAuthHeader(),
    });
    return await res.json();
  },

  async markAllNotificationsRead(): Promise<any> {
    const res = await fetch(`${API_BASE}/dashboard/notifications/mark-all-read`, {
      method: 'POST',
      headers: getAuthHeader(),
    });
    return await res.json();
  },

  async updateProfile(data: Partial<User>): Promise<any> {
    const res = await fetch(`${API_BASE}/auth/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Profile update failed');
    return await res.json();
  },

  async changePassword(old_password: string, new_password: string): Promise<any> {
    const res = await fetch(`${API_BASE}/auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ old_password, new_password }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Password change failed');
    }
    return await res.json();
  },

  async toggleMfa(enable: boolean, code?: string): Promise<any> {
    const res = await fetch(`${API_BASE}/auth/mfa/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ enable, code }),
    });
    if (!res.ok) throw new Error('MFA toggle failed');
    return await res.json();
  },

  async serverLogout(): Promise<any> {
    try {
      await fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        headers: getAuthHeader(),
      });
    } catch {}
    localStorage.removeItem('bmir_access_token');
    localStorage.removeItem('bmir_user');
  },

  async logoutAllSessions(): Promise<any> {
    const res = await fetch(`${API_BASE}/auth/logout-all`, {
      method: 'POST',
      headers: getAuthHeader(),
    });
    localStorage.removeItem('bmir_access_token');
    localStorage.removeItem('bmir_user');
    return await res.json();
  },

  async getActiveSessions(): Promise<{ sessions: Array<any> }> {
    const res = await fetch(`${API_BASE}/auth/sessions`, {
      headers: getAuthHeader(),
    });
    if (!res.ok) return { sessions: [] };
    return await res.json();
  },

  async revokeSession(sessionId: string): Promise<any> {
    const res = await fetch(`${API_BASE}/auth/sessions/${sessionId}`, {
      method: 'DELETE',
      headers: getAuthHeader(),
    });
    return await res.json();
  },

  async updateInnovationVerification(id: string, verification_status: string): Promise<any> {
    const res = await fetch(`${API_BASE}/innovations/${id}/verification`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ verification_status }),
    });
    if (!res.ok) throw new Error('Verification update failed');
    return await res.json();
  },

  // AI Assistant & Intelligence Gateway
  async sendAiChat(prompt: string, conversation_id?: string, model_provider = 'gemini'): Promise<any> {
    const res = await fetch(`${API_BASE}/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ prompt, conversation_id, model_provider }),
    });
    if (!res.ok) throw new Error('AI reasoning request failed');
    return await res.json();
  },

  async multiModelCompare(query: string, domain = 'Multidisciplinary Engineering'): Promise<any> {
    const res = await fetch(`${API_BASE}/ai/multi-model-compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ query, domain }),
    });
    if (!res.ok) throw new Error('Multi-model evaluation failed');
    return await res.json();
  },

  async discoverInnovation(problem_statement: string, target_sector?: string): Promise<any> {
    const res = await fetch(`${API_BASE}/ai/innovation-discovery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ problem_statement, target_sector }),
    });
    if (!res.ok) throw new Error('Innovation discovery analysis failed');
    return await res.json();
  },

  async analyzeLiterature(paper_title_or_text: string): Promise<any> {
    const res = await fetch(`${API_BASE}/ai/literature-analysis`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ paper_title_or_text }),
    });
    if (!res.ok) throw new Error('Literature analysis failed');
    return await res.json();
  },

  async patentPriorArtAssistant(invention_title: string, technical_field: string, key_novelty_aspects: string): Promise<any> {
    const res = await fetch(`${API_BASE}/ai/patent-prior-art`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ invention_title, technical_field, key_novelty_aspects }),
    });
    if (!res.ok) throw new Error('Patent assistant request failed');
    return await res.json();
  },

  async exportDocument(template_type: string, title: string, domain: string, objective: string, details: any): Promise<any> {
    const res = await fetch(`${API_BASE}/ai/export-document`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ template_type, title, domain, objective, details }),
    });
    if (!res.ok) throw new Error('Export generation failed');
    return await res.json();
  },

  async getProviderStatus(): Promise<any> {
    const res = await fetch(`${API_BASE}/ai/providers/status`);
    if (res.ok) return await res.json();
    return null;
  },

  // Knowledge Base
  async searchKnowledge(q?: string, domain?: string): Promise<KnowledgeDocument[]> {
    try {
      const searchParams = new URLSearchParams();
      if (q) searchParams.set('q', q);
      if (domain) searchParams.set('domain', domain);

      const res = await fetch(`${API_BASE}/knowledge?${searchParams.toString()}`, {
        headers: getAuthHeader(),
      });
      if (res.ok) return await res.json();
    } catch {}
    return [];
  },

  async uploadKnowledgeDoc(data: Partial<KnowledgeDocument>): Promise<any> {
    const res = await fetch(`${API_BASE}/knowledge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Document indexing failed');
    return await res.json();
  },

  // Auth
  async login(email: string, password: string): Promise<{ access_token: string; user: User }> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Login failed');
    }
    const data = await res.json();
    localStorage.setItem('bmir_access_token', data.access_token);
    localStorage.setItem('bmir_user', JSON.stringify(data.user));
    return data;
  },

  async register(data: { email: string; password: string; full_name: string; organization?: string; designation?: string }): Promise<any> {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Registration failed');
    }
    const resData = await res.json();
    localStorage.setItem('bmir_access_token', resData.access_token);
    localStorage.setItem('bmir_user', JSON.stringify(resData.user));
    return resData;
  },

  async getMe(): Promise<User | null> {
    try {
      const res = await fetch(`${API_BASE}/auth/me`, {
        headers: getAuthHeader(),
      });
      if (res.ok) return await res.json();
    } catch {}
    return null;
  },

  async getUsersList(): Promise<User[]> {
    const res = await fetch(`${API_BASE}/auth/users`, {
      headers: getAuthHeader(),
    });
    if (!res.ok) throw new Error('Unauthorized');
    return await res.json();
  },

  async updateUserRole(user_id: string, role: string, is_active?: boolean): Promise<any> {
    const res = await fetch(`${API_BASE}/auth/users/${user_id}/role`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ role, is_active }),
    });
    return await res.json();
  },
};

