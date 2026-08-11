export interface BaseEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface User extends BaseEntity {
  email: string;
  name: string;
  avatarUrl?: string;
  bio?: string;
  location?: string;
  website?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  twitterUrl?: string;
}

export interface Skill extends BaseEntity {
  name: string;
  slug: string;
  description?: string;
  category: SkillCategory;
  subcategory?: string;
  iconUrl?: string;
  isVerified: boolean;
  demandLevel: DemandLevel;
}

export enum SkillCategory {
  PROGRAMMING = 'PROGRAMMING',
  DATA_SCIENCE = 'DATA_SCIENCE',
  DESIGN = 'DESIGN',
  MARKETING = 'MARKETING',
  PRODUCT = 'PRODUCT',
  MANAGEMENT = 'MANAGEMENT',
  SALES = 'SALES',
  OPERATIONS = 'OPERATIONS',
  FINANCE = 'FINANCE',
  HR = 'HR',
  LEGAL = 'LEGAL',
  OTHER = 'OTHER',
}

export enum DemandLevel {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export interface UserSkill extends BaseEntity {
  userId: string;
  skillId: string;
  proficiencyLevel: ProficiencyLevel;
  yearsOfExperience?: number;
  lastUsedAt?: Date;
  isVerified: boolean;
  verificationMethod?: VerificationMethod;
}

export enum ProficiencyLevel {
  BEGINNER = 'BEGINNER',
  INTERMEDIATE = 'INTERMEDIATE',
  ADVANCED = 'ADVANCED',
  EXPERT = 'EXPERT',
}

export enum VerificationMethod {
  SELF_REPORTED = 'SELF_REPORTED',
  PEER_ENDORSED = 'PEER_ENDORSED',
  CERTIFICATION = 'CERTIFICATION',
  PROJECT_DEMONSTRATED = 'PROJECT_DEMONSTRATED',
  ASSESSMENT_PASSED = 'ASSESSMENT_PASSED',
  EMPLOYER_VERIFIED = 'EMPLOYER_VERIFIED',
}

export enum EvidenceType {
  PROJECT = 'PROJECT',
  CERTIFICATE = 'CERTIFICATE',
  PORTFOLIO_ITEM = 'PORTFOLIO_ITEM',
  EXPERIENCE = 'EXPERIENCE',
  ASSESSMENT_RESULT = 'ASSESSMENT_RESULT',
  OTHER = 'OTHER',
}

export enum VerificationStatus {
  UNVERIFIED = 'UNVERIFIED',
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  REJECTED = 'REJECTED',
}

export interface SkillEvidence extends BaseEntity {
  userSkillId: string;
  skillId?: string;
  type: EvidenceType;
  title: string;
  description?: string;
  url?: string;
  metadata?: Record<string, unknown>;
  verifiedAt?: Date;
  verifiedBy?: string;
}

export interface SkillIntelligenceItem {
  skill: {
    id: string;
    name: string;
    slug: string;
    category: string;
    subcategory: string | null;
  };
  userSkill: {
    id: string;
    proficiencyLevel: ProficiencyLevel;
    yearsOfExperience: number | null;
    confidence: number | null;
    verificationStatus: VerificationStatus;
    verificationMethod: string | null;
    lastUsedAt: Date | null;
  };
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
  skillsByProficiency: Record<string, number>;
  skillsByConfidence: Record<string, number>;
  averageConfidence: number;
  topSkills: SkillIntelligenceItem[];
}

export enum SkillRelationshipType {
  PREREQUISITE = 'PREREQUISITE',
  RELATED = 'RELATED',
  SUBSKILL = 'SUBSKILL',
  SPECIALIZATION = 'SPECIALIZATION',
  COMPLEMENTARY = 'COMPLEMENTARY',
}

export interface SkillRelationship extends BaseEntity {
  sourceSkillId: string;
  targetSkillId: string;
  type: SkillRelationshipType;
  strength: number;
}

export interface SkillRelationshipWithSkills extends SkillRelationship {
  sourceSkill: Skill;
  targetSkill: Skill;
}

export interface SkillGraphNode {
  id: string;
  name: string;
  slug: string;
  category: string;
  subcategory: string | null;
}

export interface SkillGraphEdge {
  source: string;
  target: string;
  type: SkillRelationshipType;
  strength: number;
}

export interface SkillGraph {
  nodes: SkillGraphNode[];
  edges: SkillGraphEdge[];
}

export interface SkillRelationshipDTO {
  skill: SkillGraphNode;
  type: SkillRelationshipType;
  strength: number;
}

export interface SkillRelationshipsResponse {
  skill: SkillGraphNode;
  relationships: SkillRelationshipDTO[];
}

export interface SkillPathResponse {
  source: SkillGraphNode;
  target: SkillGraphNode;
  path: SkillGraphNode[];
  edges: SkillGraphEdge[];
  distance: number;
}

export interface SkillGapItem {
  skill: SkillGraphNode;
  status: 'KNOWN' | 'MISSING' | 'PARTIAL';
  userProficiencyLevel?: string;
  userConfidence?: number;
  requiredStrength?: number;
}

export interface SkillGapAnalysis {
  targetSkill: SkillGraphNode;
  prerequisites: SkillGapItem[];
  userKnownSkills: SkillGapItem[];
  missingPrerequisites: SkillGapItem[];
}

export interface CreateEvidenceInput {
  userSkillId: string;
  type: EvidenceType;
  title: string;
  description?: string;
  url?: string;
  metadata?: Record<string, unknown>;
}

export interface UpdateEvidenceInput {
  title?: string;
  description?: string;
  url?: string;
  metadata?: Record<string, unknown>;
}

export interface CreateUserSkillInput {
  skillId: string;
  proficiencyLevel: ProficiencyLevel;
  yearsOfExperience?: number;
  confidence?: number;
}

export interface UpdateUserSkillInput {
  proficiencyLevel?: ProficiencyLevel;
  yearsOfExperience?: number;
  confidence?: number;
}

export enum AIProviderType {
  OPENAI = 'OPENAI',
  ANTHROPIC = 'ANTHROPIC',
  LOCAL = 'LOCAL',
  CUSTOM = 'CUSTOM',
}

export enum AIExtractionStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

export interface AIExtractionJob extends BaseEntity {
  userId: string;
  inputText: string;
  inputTextHash: string;
  status: AIExtractionStatus;
  providerType: AIProviderType;
  model?: string;
  inputTokens?: number;
  outputTokens?: number;
  latencyMs?: number;
  errorMessage?: string;
  completedAt?: Date;
}

export interface AIExtractionResult extends BaseEntity {
  jobId: string;
  skillName: string;
  skillSlug?: string;
  matchedSkillId?: string;
  isMatched: boolean;
  confidence: number;
  evidenceSnippet?: string;
  reasoning?: string;
}

export interface ExtractedSkill {
  name: string;
  evidence: string;
  confidence: number;
  reason: string;
}

export interface NormalizedSkill {
  skillName: string;
  matched: boolean;
  matchedSkillId?: string;
  matchedSkillName?: string;
  confidence: number;
  reason: string;
}

export interface AIExtractionResultDetail {
  originalName: string;
  normalized: NormalizedSkill;
  extractionConfidence: number;
  evidence: string;
  reason: string;
}

export interface ExtractionResult {
  jobId: string;
  skills: AIExtractionResultDetail[];
  tokensUsed?: {
    input: number;
    output: number;
    total: number;
  };
  latencyMs: number;
}

export type UUID = string & { readonly brand: unique symbol };
export type Email = string & { readonly brand: unique symbol };
export type URL = string & { readonly brand: unique symbol };
export type Slug = string & { readonly brand: unique symbol };

export function isUUID(value: string): value is UUID {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function isEmail(value: string): value is Email {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function isURL(value: string): value is URL {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

export function isSlug(value: string): value is Slug {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

export type Json = Record<string, unknown>;

export enum ResumeStatus {
  UPLOADED = 'UPLOADED',
  PROCESSING = 'PROCESSING',
  READY = 'READY',
  FAILED = 'FAILED',
  DELETED = 'DELETED',
}

export enum ResumeAnalysisStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

export enum ResumeFileType {
  PDF = 'PDF',
  DOCX = 'DOCX',
  TXT = 'TXT',
}

export enum DuplicateDetectionStatus {
  NONE = 'NONE',
  POSSIBLE_DUPLICATE = 'POSSIBLE_DUPLICATE',
  CONFIRMED_DUPLICATE = 'CONFIRMED_DUPLICATE',
}

export interface Resume extends BaseEntity {
  userId: string;
  originalFilename: string;
  storageKey: string;
  fileType: ResumeFileType;
  fileSize: number;
  status: ResumeStatus;
  mimeType?: string;
  deletedAt?: Date;
  analysis?: ResumeAnalysis;
}

export interface ResumeAnalysis extends BaseEntity {
  resumeId: string;
  status: ResumeAnalysisStatus;
  model?: string;
  providerType?: string;
  inputTokens?: number;
  outputTokens?: number;
  latencyMs?: number;
  errorMessage?: string;
  personalInfo?: Json;
  summary?: string;
  skills?: Json;
  experiences?: Json;
  education?: Json;
  projects?: Json;
  certifications?: Json;
  duplicateFlags?: Json;
  completedAt?: Date;
}