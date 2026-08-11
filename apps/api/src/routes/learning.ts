// Learning Routes
// Skill Gap Analysis, Learning Paths, and Learning Resources

import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { authMiddleware, adminMiddleware, type AuthVariables } from '../middleware/auth';
import { skillGapService, SkillGapResult } from '../services/skill-intelligence/gap';
import { learningPathService, LearningPlanResult } from '../services/skill-intelligence/learning-path';
import { learningResourceService, CreateResourceInput, UpdateResourceInput, ResourceFilters } from '../services/skill-intelligence/learning-resource';
import { LearningResourceType, ResourceDifficulty } from '@prisma/client';
import prismaClient from '../lib/prisma';

const learning = new Hono<{ Variables: AuthVariables }>();

// Validation schemas
const gapAnalysisSchema = z.object({
  targetSkillId: z.string().cuid(),
});

const learningPathSchema = z.object({
  targetSkillId: z.string().cuid(),
});

const createResourceSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  url: z.string().url(),
  provider: z.string().max(100).optional(),
  type: z.nativeEnum(LearningResourceType),
  skillId: z.string().cuid(),
  difficulty: z.nativeEnum(ResourceDifficulty).optional(),
  language: z.string().max(10).optional(),
  durationMinutes: z.number().int().min(1).max(10000).optional(),
  rating: z.number().min(0).max(5).optional(),
  qualityScore: z.number().min(0).max(1).optional(),
  verifiedSource: z.boolean().optional(),
});

const updateResourceSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  url: z.string().url().optional(),
  provider: z.string().max(100).optional(),
  type: z.nativeEnum(LearningResourceType).optional(),
  difficulty: z.nativeEnum(ResourceDifficulty).optional(),
  language: z.string().max(10).optional(),
  durationMinutes: z.number().int().min(1).max(10000).optional(),
  rating: z.number().min(0).max(5).optional(),
  qualityScore: z.number().min(0).max(1).optional(),
  verifiedSource: z.boolean().optional(),
});

const listResourcesSchema = z.object({
  skillId: z.string().cuid().optional(),
  type: z.nativeEnum(LearningResourceType).optional(),
  difficulty: z.nativeEnum(ResourceDifficulty).optional(),
  verifiedSource: z.boolean().optional(),
  search: z.string().optional(),
  limit: z.number().int().min(1).max(100).optional(),
  offset: z.number().int().min(0).optional(),
});

// GET /learning/gap/:skillId - Analyze skill gap for authenticated user
learning.get('/gap/:skillId', authMiddleware, async (c) => {
  const user = c.get('user');
  const skillId = c.req.param('skillId');

  const skill = await prismaClient.skill.findUnique({ where: { id: skillId } });
  if (!skill) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Skill not found' } }, 404);
  }

  const gap = await skillGapService.calculateSkillGap(user.id, skillId);
  if (!gap) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Could not analyze gap' } }, 404);
  }

  return c.json({ data: gap });
});

// GET /learning/path/:skillId - Generate learning path for authenticated user
learning.get('/path/:skillId', authMiddleware, async (c) => {
  const user = c.get('user');
  const skillId = c.req.param('skillId');

  const skill = await prismaClient.skill.findUnique({ where: { id: skillId } });
  if (!skill) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Skill not found' } }, 404);
  }

  const learningPath = await learningPathService.generateLearningPath(user.id, skillId);
  if (!learningPath) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Could not generate learning path' } }, 404);
  }

  // Convert Map to object for JSON serialization
  const resourcesObj: Record<string, any[]> = {};
  for (const [skillId, resources] of learningPath.resources.entries()) {
    resourcesObj[skillId] = resources;
  }

  return c.json({
    data: {
      learningPath: learningPath.learningPath,
      gapAnalysis: learningPath.gapAnalysis,
      resources: resourcesObj,
    },
  });
});

// GET /learning/plan/:skillId - Combined learning plan (gap + path + resources)
learning.get('/plan/:skillId', authMiddleware, async (c) => {
  const user = c.get('user');
  const skillId = c.req.param('skillId');

  const skill = await prismaClient.skill.findUnique({ where: { id: skillId } });
  if (!skill) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Skill not found' } }, 404);
  }

  const [gap, learningPath] = await Promise.all([
    skillGapService.calculateSkillGap(user.id, skillId),
    learningPathService.generateLearningPath(user.id, skillId),
  ]);

  if (!gap || !learningPath) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Could not generate learning plan' } }, 404);
  }

  const resourcesObj: Record<string, any[]> = {};
  for (const [skillId, resources] of learningPath.resources.entries()) {
    resourcesObj[skillId] = resources;
  }

  return c.json({
    data: {
      targetSkill: {
        id: skill.id,
        name: skill.name,
        slug: skill.slug,
        category: skill.category,
        subcategory: skill.subcategory,
      },
      readiness: gap.readiness,
      knownCount: gap.knownCount,
      partialCount: gap.partialCount,
      missingCount: gap.missingCount,
      foundationRequiredCount: gap.foundationRequiredCount,
      prioritizedGaps: gap.prioritizedGaps,
      learningPath: learningPath.learningPath,
      resources: resourcesObj,
    },
  });
});

// GET /learning/resources - List learning resources with filters
learning.get('/resources', zValidator('query', listResourcesSchema), async (c) => {
  const filters = c.req.valid('query');
  const result = await learningResourceService.list(filters as ResourceFilters);
  return c.json({ data: result });
});

// GET /learning/resources/types - Get resource type counts
learning.get('/resources/types', async (c) => {
  const types = await learningResourceService.getResourceTypes();
  return c.json({ data: types });
});

// GET /learning/resources/difficulties - Get resource difficulty counts
learning.get('/resources/difficulties', async (c) => {
  const difficulties = await learningResourceService.getResourceDifficulties();
  return c.json({ data: difficulties });
});

// GET /learning/resources/:skillId - Get resources for a specific skill
learning.get('/resources/:skillId', async (c) => {
  const skillId = c.req.param('skillId');
  const type = c.req.query('type') as LearningResourceType | undefined;
  const difficulty = c.req.query('difficulty') as ResourceDifficulty | undefined;
  const verifiedOnly = c.req.query('verifiedOnly') === 'true';
  const limit = parseInt(c.req.query('limit') || '20', 10);

  const skill = await prismaClient.skill.findUnique({ where: { id: skillId } });
  if (!skill) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Skill not found' } }, 404);
  }

  const resources = await learningResourceService.getBySkillId(skillId, {
    type,
    difficulty,
    verifiedOnly,
    limit: Math.min(limit, 50),
  });

  return c.json({ data: resources });
});

// GET /learning/resources/detail/:resourceId - Get single resource details
learning.get('/resources/detail/:resourceId', async (c) => {
  const resourceId = c.req.param('resourceId');
  const resource = await learningResourceService.getById(resourceId);
  
  if (!resource) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Resource not found' } }, 404);
  }

  return c.json({ data: resource });
});

// POST /learning/resources - Create a new learning resource (admin only)
learning.post('/resources', authMiddleware, adminMiddleware, zValidator('json', createResourceSchema), async (c) => {
  const body = c.req.valid('json');

  // Verify skill exists
  const skill = await prismaClient.skill.findUnique({ where: { id: body.skillId } });
  if (!skill) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Skill not found' } }, 404);
  }

  try {
    const resource = await learningResourceService.create(body as CreateResourceInput);
    return c.json({ data: resource }, 201);
  } catch (error) {
    return c.json({ error: { code: 'SERVER_ERROR', message: 'Failed to create resource' } }, 500);
  }
});

// PATCH /learning/resources/:resourceId - Update a learning resource (admin only)
learning.patch('/resources/:resourceId', authMiddleware, adminMiddleware, zValidator('json', updateResourceSchema), async (c) => {
  const resourceId = c.req.param('resourceId');
  const body = c.req.valid('json');

  const existing = await learningResourceService.getById(resourceId);
  if (!existing) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Resource not found' } }, 404);
  }

  try {
    const resource = await learningResourceService.update(resourceId, body as UpdateResourceInput);
    return c.json({ data: resource });
  } catch (error) {
    return c.json({ error: { code: 'SERVER_ERROR', message: 'Failed to update resource' } }, 500);
  }
});

// DELETE /learning/resources/:resourceId - Delete a learning resource (admin only)
learning.delete('/resources/:resourceId', authMiddleware, adminMiddleware, async (c) => {
  const resourceId = c.req.param('resourceId');

  const existing = await learningResourceService.getById(resourceId);
  if (!existing) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Resource not found' } }, 404);
  }

  await learningResourceService.delete(resourceId);
  return c.json({ message: 'Resource deleted' });
});

export default learning;