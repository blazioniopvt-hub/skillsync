// API client for SkillSync frontend
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export enum EvidenceType {
  PROJECT = 'PROJECT',
  CERTIFICATE = 'CERTIFICATE',
  PORTFOLIO_ITEM = 'PORTFOLIO_ITEM',
  EXPERIENCE = 'EXPERIENCE',
  ASSESSMENT_RESULT = 'ASSESSMENT_RESULT',
  OTHER = 'OTHER',
}

export interface User {
  id: string;
  email: string;
  username: string | null;
  status: string;
  role?: string;
  displayName: string | null;
}

export interface AuthResponse {
  user: User;
}

export interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

export interface Skill {
  id: string;
  name: string;
  slug: string;
  category: string;
  subcategory?: string | null;
  description?: string | null;
  isVerified?: boolean;
  demandLevel?: string | null;
}

export interface UserSkill {
  id: string;
  skillId: string;
  proficiencyLevel: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';
  yearsOfExperience: number | null;
  confidence: number | null;
  verificationStatus: 'UNVERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED';
  verificationMethod: string | null;
  lastUsedAt: string | null;
}

export interface SkillIntelligenceItem {
  id?: string;
  skillId?: string;
  skill: Skill;
  userSkill: UserSkill;
  intelligence: {
    score: number;
    level: string;
    evidenceCount: number;
    factors: {
      selfReported: number;
      evidence: Array<{
        type: string;
        weight: number;
        verified: boolean;
      }>;
      proficiencyBaseline: number;
      totalWeight: number;
      evidenceCount: number;
    };
  };
  evidenceCount: number;
  evidenceTypes: string[];
  hasProjectEvidence: boolean;
}

export interface SkillIntelligenceSummary {
  totalSkills: number;
  verifiedSkillsCount?: number;
  skillsByProficiency: Record<string, number>;
  skillsByConfidence: Record<string, number>;
  averageConfidence: number;
  topSkills: SkillIntelligenceItem[];
}

export interface SkillEvidence {
  id: string;
  userSkillId: string;
  skillId: string | null;
  type: string;
  title: string;
  description: string | null;
  url: string | null;
  metadata: Record<string, unknown> | null;
  verifiedAt: string | null;
  verifiedBy: string | null;
  createdAt: string;
  updatedAt: string;
  skill?: {
    id: string;
    name: string;
    slug: string;
    category: string;
  } | null;
}

// Learning types
export type GapStatus = 'KNOWN' | 'PARTIAL' | 'MISSING' | 'FOUNDATION_REQUIRED';

export interface GapItem {
  skill: Skill;
  status: GapStatus;
  userProficiencyLevel?: string;
  userConfidence?: number;
  requiredStrength: number;
  proficiencyGap?: number;
  confidenceContext?: 'HIGH' | 'MEDIUM' | 'LOW';
  priority: number;
  priorityReason: string;
  targetProficiency: string;
}

export interface SkillGapResult {
  targetSkill: Skill;
  readiness: 'READY' | 'PARTIAL' | 'FOUNDATION_REQUIRED';
  prioritizedGaps: GapItem[];
  knownCount: number;
  partialCount: number;
  missingCount: number;
  foundationRequiredCount: number;
}

export type MilestoneStatus = 'KNOWN' | 'PARTIAL' | 'MISSING' | 'FOUNDATION_REQUIRED';

export interface LearningMilestone {
  skill: Skill;
  order: number;
  status: MilestoneStatus;
  targetProficiency: string;
  currentProficiency?: string;
  currentConfidence?: number;
  prerequisiteSkills: Skill[];
  estimatedDifficulty: 'LOW' | 'MEDIUM' | 'HIGH';
  priorityReason: string;
}

export interface LearningPath {
  targetSkill: Skill;
  milestones: LearningMilestone[];
  totalMilestones: number;
  completedMilestones: number;
  estimatedDifficulty: 'LOW' | 'MEDIUM' | 'HIGH';
}

export interface LearningPlanResult {
  targetSkill: Skill;
  readiness: 'READY' | 'PARTIAL' | 'FOUNDATION_REQUIRED';
  knownCount: number;
  partialCount: number;
  missingCount: number;
  foundationRequiredCount: number;
  prioritizedGaps: GapItem[];
  learningPath: LearningPath;
  resources: Record<string, LearningResourceSummary[]>;
}

export type LearningResourceType = 'COURSE' | 'BOOK' | 'VIDEO' | 'DOCUMENTATION' | 'ARTICLE' | 'PROJECT' | 'TUTORIAL';
export type ResourceDifficulty = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';

export interface LearningResourceSummary {
  id: string;
  title: string;
  description: string | null;
  url: string;
  provider: string | null;
  type: LearningResourceType;
  difficulty: ResourceDifficulty | null;
  language: string | null;
  durationMinutes: number | null;
  rating: number | null;
  verifiedSource: boolean;
}

export interface LearningResourceFilters {
  skillId?: string;
  type?: LearningResourceType;
  difficulty?: ResourceDifficulty;
  verifiedSource?: boolean;
  search?: string;
  limit?: number;
  offset?: number;
}

export interface LearningResourceListResult {
  resources: LearningResourceSummary[];
  total: number;
}

export interface LearningResourceTypeCount {
  type: LearningResourceType;
  count: number;
}

export interface LearningResourceDifficultyCount {
  difficulty: ResourceDifficulty | null;
  count: number;
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  // Don't set Content-Type for FormData — the browser sets the correct
  // multipart/form-data boundary automatically.
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = await response.json();

  if (!response.ok) {
    const error = data as ErrorResponse;
    throw new Error(error.error?.message || 'Request failed');
  }

  return data as T;
}

export const authApi = {
  register: (data: { email: string; username?: string; password: string; displayName?: string }) =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  login: (data: { email: string; password: string }) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  logout: () =>
    request<{ message: string }>('/auth/logout', {
      method: 'POST',
    }),

  me: () =>
    request<AuthResponse>('/auth/me'),
};

export const skillIntelligenceApi = {
  getSummary: () =>
    request<{ data: SkillIntelligenceSummary }>('/skill-intelligence'),

  getSkills: () =>
    request<{ data: SkillIntelligenceItem[] }>('/skill-intelligence/skills'),

  getSkill: (skillId: string) =>
    request<{ data: SkillIntelligenceItem }>(`/skill-intelligence/skills/${skillId}`),

  addSkill: (data: { skillId: string; proficiencyLevel: string; yearsOfExperience?: number; confidence?: number }) =>
    request<{ data: { id: string; skillId: string; proficiencyLevel: string; yearsOfExperience: number | null; confidence: number; verificationStatus: string } }>('/skill-intelligence/skills', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateSkill: (skillId: string, data: { proficiencyLevel?: string; yearsOfExperience?: number; confidence?: number }) =>
    request<{ data: { id: string; skillId: string; proficiencyLevel: string; yearsOfExperience: number | null; confidence: number; verificationStatus: string } }>(`/skill-intelligence/skills/${skillId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  removeSkill: (skillId: string) =>
    request<{ message: string }>(`/skill-intelligence/skills/${skillId}`, {
      method: 'DELETE',
    }),

  getEvidence: (skillId: string) =>
    request<{ data: SkillEvidence[] }>(`/skill-intelligence/skills/${skillId}/evidence`),

  addEvidence: (skillId: string, data: { userSkillId: string; type: string; title: string; description?: string; url?: string; metadata?: Record<string, unknown> }) =>
    request<{ data: SkillEvidence }>(`/skill-intelligence/skills/${skillId}/evidence`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateEvidence: (evidenceId: string, data: { title?: string; description?: string; url?: string; metadata?: Record<string, unknown> }) =>
    request<{ data: SkillEvidence }>(`/skill-intelligence/evidence/${evidenceId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deleteEvidence: (evidenceId: string) =>
    request<{ message: string }>(`/skill-intelligence/evidence/${evidenceId}`, {
      method: 'DELETE',
    }),

  getProjectSkills: (projectId: string) =>
    request<{ data: Skill[] }>(`/skill-intelligence/projects/${projectId}/skills`),

  addProjectSkill: (projectId: string, skillId: string) =>
    request<{ data: Skill }>(`/skill-intelligence/projects/${projectId}/skills`, {
      method: 'POST',
      body: JSON.stringify({ skillId }),
    }),

  removeProjectSkill: (projectId: string, skillId: string) =>
    request<{ message: string }>(`/skill-intelligence/projects/${projectId}/skills/${skillId}`, {
      method: 'DELETE',
    }),
};

export const skillGraphApi = {
  getRelationships: (slug: string) =>
    request<{ data: any }>(`/skill-graph/skills/${slug}/relationships`),

  getRelated: (slug: string) =>
    request<{ data: any }>(`/skill-graph/skills/${slug}/related`),

  getPrerequisites: (slug: string) =>
    request<{ data: any }>(`/skill-graph/skills/${slug}/prerequisites`),

  getSubskills: (slug: string) =>
    request<{ data: any }>(`/skill-graph/skills/${slug}/subskills`),

  getSpecializations: (slug: string) =>
    request<{ data: any }>(`/skill-graph/skills/${slug}/specializations`),

  getComplementary: (slug: string) =>
    request<{ data: any }>(`/skill-graph/skills/${slug}/complementary`),

  getGraph: (slug: string, depth?: number) =>
    request<{ data: any }>(`/skill-graph/skills/${slug}/graph${depth ? `?depth=${depth}` : ''}`),

  findPath: (slug: string, targetSlug: string) =>
    request<{ data: any }>(`/skill-graph/skills/${slug}/path?to=${targetSlug}`),

  getGap: (slug: string) =>
    request<{ data: any }>(`/skill-graph/skills/${slug}/gap`),

  listSkills: (params?: { category?: string; search?: string; limit?: number; offset?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.category) searchParams.set('category', params.category);
    if (params?.search) searchParams.set('search', params.search);
    if (params?.limit) searchParams.set('limit', params.limit.toString());
    if (params?.offset) searchParams.set('offset', params.offset.toString());
    return request<{ data: { skills: any[]; total: number } }>(`/skill-graph/skills?${searchParams.toString()}`);
  },

  getSkill: (slug: string) =>
    request<{ data: any }>(`/skill-graph/skills/${slug}`),
};

export const healthApi = {
  check: () =>
    request<{ status: string; timestamp: string }>('/health'),

  dbCheck: () =>
    request<{ status: string; database: string; timestamp: string }>('/health/db'),
};

export interface ExtractSkillsResponse {
  data: {
    jobId: string;
    skills: Array<{
      originalName: string;
      normalized: {
        skillName: string;
        matched: boolean;
        matchedSkillId?: string;
        matchedSkillName?: string;
        confidence: number;
        reason: string;
      };
      extractionConfidence: number;
      evidence: string;
      reason: string;
    }>;
    tokensUsed?: { input: number; output: number; total: number };
    latencyMs: number;
  };
}

export interface NormalizeSkillResponse {
  data: {
    skillName: string;
    matched: boolean;
    matchedSkillId?: string;
    matchedSkillName?: string;
    confidence: number;
    reason: string;
  };
}

export const aiApi = {
  extractSkills: (data: { text: string; context?: string }) =>
    request<ExtractSkillsResponse>('/ai/skills/extract', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getExtractionJob: (jobId: string) =>
    request<{ data: any }>(`/ai/skills/extract/${jobId}`),

  listExtractionJobs: (limit?: number, offset?: number) =>
    request<{ data: { jobs: any[]; total: number } }>(`/ai/skills/extract?limit=${limit || 20}&offset=${offset || 0}`),

  normalizeSkill: (skillName: string) =>
    request<NormalizeSkillResponse>('/ai/skills/normalize', {
      method: 'POST',
      body: JSON.stringify({ skillName }),
    }),
};

export const resumeApi = {
  analyze: (resumeId: string) =>
    request<{ data: any }>(`/resumes/${resumeId}/analyze`, {
      method: 'POST',
      body: JSON.stringify({ resumeId }),
    }),

  getAnalysis: (resumeId: string) =>
    request<{ data: any }>(`/resumes/${resumeId}/analysis`),

  confirm: (resumeId: string, data?: { acceptedSkills?: string[]; acceptedExperiences?: string[] }) =>
    request<{ message: string; data: { addedSkillsCount: number; addedProjectsCount: number } }>(`/resumes/${resumeId}/confirm`, {
      method: 'POST',
      body: JSON.stringify(data || {}),
    }),

  upload: (file: File, resumeId?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    if (resumeId) formData.append('resumeId', resumeId);
    return request<{ data: { resumeId: string } }>('/resumes/upload', {
      method: 'POST',
      body: formData,
    });
  },

  list: () =>
    request<{ data: { resumes: any[]; total: number } }>('/resumes'),

  delete: (resumeId: string) =>
    request<{ message: string }>(`/resumes/${resumeId}`, {
      method: 'DELETE',
    }),
};

export const learningApi = {
  // Skill Gap Analysis
  getGap: (skillId: string) =>
    request<{ data: SkillGapResult }>(`/learning/gap/${skillId}`),

  // Learning Path
  getPath: (skillId: string) =>
    request<{ data: { learningPath: LearningPath; gapAnalysis: SkillGapResult; resources: Record<string, LearningResourceSummary[]> } }>(`/learning/path/${skillId}`),

  // Combined Learning Plan
  getPlan: (skillId: string) =>
    request<{ data: LearningPlanResult }>(`/learning/plan/${skillId}`),

  // Learning Resources
  listResources: (filters?: LearningResourceFilters) => {
    const searchParams = new URLSearchParams();
    if (filters?.skillId) searchParams.set('skillId', filters.skillId);
    if (filters?.type) searchParams.set('type', filters.type);
    if (filters?.difficulty) searchParams.set('difficulty', filters.difficulty);
    if (filters?.verifiedSource !== undefined) searchParams.set('verifiedSource', filters.verifiedSource.toString());
    if (filters?.search) searchParams.set('search', filters.search);
    if (filters?.limit) searchParams.set('limit', filters.limit.toString());
    if (filters?.offset) searchParams.set('offset', filters.offset.toString());
    return request<{ data: LearningResourceListResult }>(`/learning/resources?${searchParams.toString()}`);
  },

  getResourceTypes: () =>
    request<{ data: LearningResourceTypeCount[] }>('/learning/resources/types'),

  getResourceDifficulties: () =>
    request<{ data: LearningResourceDifficultyCount[] }>('/learning/resources/difficulties'),

  getResourcesForSkill: (skillId: string, params?: { type?: LearningResourceType; difficulty?: ResourceDifficulty; verifiedOnly?: boolean; limit?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.type) searchParams.set('type', params.type);
    if (params?.difficulty) searchParams.set('difficulty', params.difficulty);
    if (params?.verifiedOnly) searchParams.set('verifiedOnly', 'true');
    if (params?.limit) searchParams.set('limit', params.limit.toString());
    return request<{ data: LearningResourceSummary[] }>(`/learning/resources/${skillId}?${searchParams.toString()}`);
  },

  getResource: (resourceId: string) =>
    request<{ data: LearningResourceSummary }>(`/learning/resources/detail/${resourceId}`),

  createResource: (data: { title: string; description?: string; url: string; provider?: string; type: LearningResourceType; skillId: string; difficulty?: ResourceDifficulty; language?: string; durationMinutes?: number; rating?: number; qualityScore?: number; verifiedSource?: boolean }) =>
    request<{ data: LearningResourceSummary }>('/learning/resources', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateResource: (resourceId: string, data: { title?: string; description?: string; url?: string; provider?: string; type?: LearningResourceType; difficulty?: ResourceDifficulty; language?: string; durationMinutes?: number; rating?: number; qualityScore?: number; verifiedSource?: boolean }) =>
    request<{ data: LearningResourceSummary }>(`/learning/resources/${resourceId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deleteResource: (resourceId: string) =>
    request<{ message: string }>(`/learning/resources/${resourceId}`, {
      method: 'DELETE',
    }),
};