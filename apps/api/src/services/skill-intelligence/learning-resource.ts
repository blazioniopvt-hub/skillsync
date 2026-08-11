// Learning Resource Service
// Manages learning resources associated with skills

import prismaClient from '../../lib/prisma';
import { LearningResourceType, ResourceDifficulty } from '@prisma/client';

export interface CreateResourceInput {
  title: string;
  description?: string;
  url: string;
  provider?: string;
  type: LearningResourceType;
  skillId: string;
  difficulty?: ResourceDifficulty;
  language?: string;
  durationMinutes?: number;
  rating?: number;
  qualityScore?: number;
  verifiedSource?: boolean;
}

export interface UpdateResourceInput {
  title?: string;
  description?: string;
  url?: string;
  provider?: string;
  type?: LearningResourceType;
  difficulty?: ResourceDifficulty;
  language?: string;
  durationMinutes?: number;
  rating?: number;
  qualityScore?: number;
  verifiedSource?: boolean;
}

export interface ResourceWithSkill {
  id: string;
  title: string;
  description: string | null;
  url: string;
  provider: string | null;
  type: LearningResourceType;
  skillId: string;
  difficulty: ResourceDifficulty | null;
  language: string | null;
  durationMinutes: number | null;
  rating: number | null;
  qualityScore: number | null;
  verifiedSource: boolean;
  lastCheckedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  skill: {
    id: string;
    name: string;
    slug: string;
    category: string;
  } | null;
}

export interface ResourceFilters {
  skillId?: string;
  type?: LearningResourceType;
  difficulty?: ResourceDifficulty;
  verifiedSource?: boolean;
  search?: string;
  limit?: number;
  offset?: number;
}

export class LearningResourceService {
  async create(input: CreateResourceInput): Promise<ResourceWithSkill> {
    const skill = await prismaClient.skill.findUnique({
      where: { id: input.skillId },
      select: { id: true, name: true, slug: true, category: true },
    });

    if (!skill) {
      throw new Error('Skill not found');
    }

    const resource = await prismaClient.learningResource.create({
      data: {
        title: input.title,
        description: input.description,
        url: input.url,
        provider: input.provider,
        type: input.type,
        skillId: input.skillId,
        difficulty: input.difficulty,
        language: input.language ?? 'en',
        durationMinutes: input.durationMinutes,
        rating: input.rating,
        qualityScore: input.qualityScore,
        verifiedSource: input.verifiedSource ?? false,
      },
      include: {
        skill: {
          select: { id: true, name: true, slug: true, category: true },
        },
      },
    });

    return this.formatResource(resource);
  }

  async getById(id: string): Promise<ResourceWithSkill | null> {
    const resource = await prismaClient.learningResource.findUnique({
      where: { id },
      include: {
        skill: {
          select: { id: true, name: true, slug: true, category: true },
        },
      },
    });

    return resource ? this.formatResource(resource) : null;
  }

  async getBySkillId(skillId: string, filters?: { type?: LearningResourceType; difficulty?: ResourceDifficulty; verifiedOnly?: boolean; limit?: number }): Promise<ResourceWithSkill[]> {
    const where: any = {
      skillId,
      deletedAt: null,
    };

    if (filters?.type) where.type = filters.type;
    if (filters?.difficulty) where.difficulty = filters.difficulty;
    if (filters?.verifiedOnly) where.verifiedSource = true;

    const resources = await prismaClient.learningResource.findMany({
      where,
      include: {
        skill: {
          select: { id: true, name: true, slug: true, category: true },
        },
      },
      orderBy: [
        { verifiedSource: 'desc' },
        { qualityScore: 'desc' },
        { rating: 'desc' },
        { createdAt: 'asc' },
      ],
      take: filters?.limit ?? 20,
    });

    return resources.map(this.formatResource);
  }

  async list(filters: ResourceFilters = {}): Promise<{ resources: ResourceWithSkill[]; total: number }> {
    const where: any = { deletedAt: null };

    if (filters.skillId) where.skillId = filters.skillId;
    if (filters.type) where.type = filters.type;
    if (filters.difficulty) where.difficulty = filters.difficulty;
    if (filters.verifiedSource !== undefined) where.verifiedSource = filters.verifiedSource;
    if (filters.search) {
      where.OR = [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
        { provider: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const [resources, total] = await Promise.all([
      prismaClient.learningResource.findMany({
        where,
        include: {
          skill: {
            select: { id: true, name: true, slug: true, category: true },
          },
        },
        orderBy: [
          { verifiedSource: 'desc' },
          { qualityScore: 'desc' },
          { rating: 'desc' },
          { createdAt: 'desc' },
        ],
        take: filters.limit ?? 20,
        skip: filters.offset ?? 0,
      }),
      prismaClient.learningResource.count({ where }),
    ]);

    return {
      resources: resources.map(this.formatResource),
      total,
    };
  }

  async update(id: string, input: UpdateResourceInput): Promise<ResourceWithSkill> {
    const resource = await prismaClient.learningResource.update({
      where: { id },
      data: {
        title: input.title,
        description: input.description,
        url: input.url,
        provider: input.provider,
        type: input.type,
        difficulty: input.difficulty,
        language: input.language,
        durationMinutes: input.durationMinutes,
        rating: input.rating,
        qualityScore: input.qualityScore,
        verifiedSource: input.verifiedSource,
        lastCheckedAt: new Date(),
      },
      include: {
        skill: {
          select: { id: true, name: true, slug: true, category: true },
        },
      },
    });

    return this.formatResource(resource);
  }

  async delete(id: string): Promise<void> {
    await prismaClient.learningResource.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async getResourceTypes(): Promise<{ type: LearningResourceType; count: number }[]> {
    const results = await prismaClient.learningResource.groupBy({
      by: ['type'],
      where: { deletedAt: null },
      _count: { type: true },
    });

    return results.map((r) => ({ type: r.type, count: r._count.type }));
  }

  async getResourceDifficulties(): Promise<{ difficulty: ResourceDifficulty | null; count: number }[]> {
    const results = await prismaClient.learningResource.groupBy({
      by: ['difficulty'],
      where: { deletedAt: null },
      _count: { difficulty: true },
    });

    return results.map((r) => ({ difficulty: r.difficulty, count: r._count.difficulty }));
  }

  private formatResource(resource: any): ResourceWithSkill {
    return {
      id: resource.id,
      title: resource.title,
      description: resource.description,
      url: resource.url,
      provider: resource.provider,
      type: resource.type,
      skillId: resource.skillId,
      difficulty: resource.difficulty,
      language: resource.language,
      durationMinutes: resource.durationMinutes,
      rating: resource.rating,
      qualityScore: resource.qualityScore,
      verifiedSource: resource.verifiedSource,
      lastCheckedAt: resource.lastCheckedAt,
      createdAt: resource.createdAt,
      updatedAt: resource.updatedAt,
      skill: resource.skill
        ? {
            id: resource.skill.id,
            name: resource.skill.name,
            slug: resource.skill.slug,
            category: resource.skill.category,
          }
        : null,
    };
  }
}

export const learningResourceService = new LearningResourceService();