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

export interface Project extends BaseEntity {
  name: string;
  slug: string;
  description: string;
  longDescription?: string;
  ownerId: string;
  teamIds?: string[];
  skills: string[];
  status: ProjectStatus;
  visibility: ProjectVisibility;
  repositoryUrl?: string;
  demoUrl?: string;
  documentationUrl?: string;
  thumbnailUrl?: string;
  startDate?: Date;
  endDate?: Date;
}

export enum ProjectStatus {
  PLANNING = 'PLANNING',
  IN_PROGRESS = 'IN_PROGRESS',
  REVIEW = 'REVIEW',
  COMPLETED = 'COMPLETED',
  ARCHIVED = 'ARCHIVED',
  CANCELLED = 'CANCELLED',
}

export enum ProjectVisibility {
  PUBLIC = 'PUBLIC',
  PRIVATE = 'PRIVATE',
  TEAM = 'TEAM',
  ORGANIZATION = 'ORGANIZATION',
}

export interface Team extends BaseEntity {
  name: string;
  slug: string;
  description?: string;
  ownerId: string;
  organizationId?: string;
  avatarUrl?: string;
  isPublic: boolean;
}

export interface Organization extends BaseEntity {
  name: string;
  slug: string;
  description?: string;
  logoUrl?: string;
  websiteUrl?: string;
  industry?: string;
  size?: OrganizationSize;
  headquarters?: string;
}

export enum OrganizationSize {
  STARTUP = 'STARTUP',
  SMALL = 'SMALL',
  MEDIUM = 'MEDIUM',
  LARGE = 'LARGE',
  ENTERPRISE = 'ENTERPRISE',
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
  meta?: ResponseMeta;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface ResponseMeta {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  meta: ResponseMeta;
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