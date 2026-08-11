// Resume Routes
import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { authMiddleware, type AuthVariables } from '../../middleware/auth';
import { resumeAnalysisService } from '../../services/resume/analysis';
import { createStorageProviderFromEnv } from '../../services/storage';
import prismaClient from '../../lib/prisma';
import uploadRoutes from './upload';

const resumeRoutes = new Hono<{ Variables: AuthVariables }>();

// Validation schemas
const uploadResumeSchema = z.object({
  fileName: z.string().min(1, 'File name is required'),
  fileType: z.enum(['PDF', 'DOCX', 'TXT']),
  fileSize: z.number().positive('File size must be positive'),
  mimeType: z.string().optional(),
});

const analyzeResumeSchema = z.object({
  resumeId: z.string().cuid(),
});

const confirmAnalysisSchema = z.object({
  analysisId: z.string().cuid().optional(),
  acceptedSkills: z.array(z.string()).optional(),
  acceptedExperiences: z.array(z.string()).optional(),
  acceptedProjects: z.array(z.string()).optional(),
  acceptedEducation: z.array(z.string()).optional(),
  acceptedCertifications: z.array(z.string()).optional(),
});

// File upload endpoint
resumeRoutes.route('/upload', uploadRoutes);

// POST /resumes - Create resume record (for direct upload)
resumeRoutes.post(
  '/',
  authMiddleware,
  zValidator('json', uploadResumeSchema),
  async (c) => {
    const user = c.get('user');
    const body = c.req.valid('json');

    // Create resume record
    const resume = await prismaClient.resume.create({
      data: {
        userId: user.id,
        originalFilename: body.fileName,
        storageKey: `resumes/${user.id}/${Date.now()}-${body.fileName}`,
        fileType: body.fileType,
        fileSize: body.fileSize,
        mimeType: body.mimeType,
        status: 'UPLOADED',
      },
    });

    // TODO: In production, return a presigned upload URL
    // For now, return the resume record
    return c.json({ data: resume }, 201);
  }
);

// GET /resumes - List user's resumes
resumeRoutes.get('/', authMiddleware, async (c) => {
  const user = c.get('user');
  const limit = parseInt(c.req.query('limit') || '20', 10);
  const offset = parseInt(c.req.query('offset') || '0', 10);

  const [resumes, total] = await Promise.all([
    prismaClient.resume.findMany({
      where: { userId: user.id, status: { not: 'DELETED' } },
      orderBy: { createdAt: 'desc' },
      take: Math.min(limit, 100),
      skip: offset,
      include: {
        analysis: {
          select: {
            id: true,
            status: true,
            createdAt: true,
            completedAt: true,
          },
        },
      },
    }),
    prismaClient.resume.count({ where: { userId: user.id, status: { not: 'DELETED' } } }),
  ]);

  return c.json({ data: { resumes, total } });
});

// GET /resumes/:id - Get resume details
resumeRoutes.get('/:id', authMiddleware, async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');

  const resume = await prismaClient.resume.findFirst({
    where: { id, userId: user.id },
    include: {
      analysis: true,
    },
  });

  if (!resume) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Resume not found' } }, 404);
  }

  return c.json({ data: resume });
});

// POST /resumes/:id/analyze - Analyze a resume
resumeRoutes.post(
  '/:id/analyze',
  authMiddleware,
  zValidator('json', analyzeResumeSchema),
  async (c) => {
    const user = c.get('user');
    const resumeId = c.req.param('id');

    const resume = await prismaClient.resume.findFirst({
      where: { id: resumeId, userId: user.id },
    });

    if (!resume) {
      return c.json({ error: { code: 'NOT_FOUND', message: 'Resume not found' } }, 404);
    }

    if (resume.status !== 'READY' && resume.status !== 'UPLOADED') {
      return c.json({ error: { code: 'INVALID_STATUS', message: 'Resume cannot be analyzed in current state' } }, 400);
    }

    if (!resume.storageKey) {
      return c.json({ error: { code: 'MISSING_STORAGE_KEY', message: 'Resume has no associated storage object' } }, 400);
    }

    try {
      const storage = createStorageProviderFromEnv();
      const exists = await storage.exists(resume.storageKey);
      if (!exists) {
        return c.json({ error: { code: 'FILE_NOT_FOUND', message: 'Stored resume file not found' } }, 404);
      }

      const fileBuffer = await storage.download(resume.storageKey);
      if (!fileBuffer || fileBuffer.length === 0) {
        return c.json({ error: { code: 'EMPTY_FILE', message: 'Stored file is empty' } }, 400);
      }

      const analysis = await resumeAnalysisService.analyzeResume(user.id, resumeId, fileBuffer, resume.fileType as any);
      return c.json({ data: analysis });
    } catch (error) {
      console.error('Resume analysis error:', error);
      if (error instanceof Error && error.message.includes('not configured')) {
        return c.json({ error: { code: 'AI_NOT_CONFIGURED', message: error.message } }, 503);
      }
      return c.json({ error: { code: 'ANALYSIS_FAILED', message: error instanceof Error ? error.message : 'Failed to analyze resume' } }, 500);
    }
  });

// GET /resumes/:id/analysis - Get analysis results
resumeRoutes.get('/:id/analysis', authMiddleware, async (c) => {
  const user = c.get('user');
  const resumeId = c.req.param('id');

  const resume = await prismaClient.resume.findFirst({
    where: { id: resumeId, userId: user.id },
    include: { analysis: true },
  });

  if (!resume) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Resume not found' } }, 404);
  }

  if (!resume.analysis) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Analysis not found' } }, 404);
  }

  return c.json({ data: resume.analysis });
});

// POST /resumes/:id/confirm - Confirm analysis results
resumeRoutes.post(
  '/:id/confirm',
  authMiddleware,
  zValidator('json', confirmAnalysisSchema),
  async (c) => {
    const user = c.get('user');
    const resumeId = c.req.param('id');
    const body = c.req.valid('json');

    const resume = await prismaClient.resume.findFirst({
      where: { id: resumeId, userId: user.id },
      include: { analysis: true },
    });

    if (!resume || !resume.analysis) {
      return c.json({ error: { code: 'NOT_FOUND', message: 'Resume or analysis not found' } }, 404);
    }

    const analysisSkills = (resume.analysis.skills as any[]) || [];
    const analysisExperiences = (resume.analysis.experiences as any[]) || [];
    const acceptedSkillsList = body.acceptedSkills || analysisSkills.map((s: any) => s.matchedSkillId || s.name).filter(Boolean);

    let addedSkillsCount = 0;
    let addedProjectsCount = 0;

    await prismaClient.$transaction(async (tx) => {
      // 1. Persist accepted skills
      for (const rawSkillIdOrName of acceptedSkillsList) {
        // Try finding skill in catalog by id or slug
        const skill = await tx.skill.findFirst({
          where: {
            OR: [
              { id: rawSkillIdOrName },
              { slug: rawSkillIdOrName.toLowerCase().replace(/\s+/g, '-') },
              { name: { equals: rawSkillIdOrName, mode: 'insensitive' } },
            ],
          },
        });

        if (skill) {
          const userSkill = await tx.userSkill.upsert({
            where: {
              userId_skillId: {
                userId: user.id,
                skillId: skill.id,
              },
            },
            update: {
              verificationStatus: 'UNVERIFIED',
            },
            create: {
              userId: user.id,
              skillId: skill.id,
              proficiencyLevel: 'INTERMEDIATE',
              confidence: 70,
              verificationStatus: 'UNVERIFIED',
            },
          });

          // Attach evidence referencing resume
          await tx.skillEvidence.create({
            data: {
              userSkillId: userSkill.id,
              skillId: skill.id,
              type: 'WORK_EXPERIENCE',
              title: `Parsed from Resume (${resume.originalFilename})`,
              description: `Extracted via resume analysis on ${new Date().toLocaleDateString()}`,
            },
          });

          addedSkillsCount++;
        }
      }

      // 2. Persist accepted experiences as projects
      const experiencesToPersist = body.acceptedExperiences 
        ? analysisExperiences.filter((exp: any) => body.acceptedExperiences?.includes(exp.company || exp.role))
        : analysisExperiences;

      for (const exp of experiencesToPersist) {
        if (exp.company || exp.role) {
          const title = `${exp.role || 'Role'} at ${exp.company || 'Company'}`;
          const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`;

          await tx.project.create({
            data: {
              ownerId: user.id,
              title,
              slug,
              description: exp.description || `Work experience from ${exp.startDate || 'past'} to ${exp.endDate || 'present'}`,
              status: exp.current ? 'IN_PROGRESS' : 'COMPLETED',
              visibility: 'PUBLIC',
            },
          });
          addedProjectsCount++;
        }
      }
    });

    return c.json({
      message: 'Analysis confirmed successfully',
      data: {
        addedSkillsCount,
        addedProjectsCount,
      },
    });
  });

// DELETE /resumes/:id - Delete a resume
resumeRoutes.delete('/:id', authMiddleware, async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');

  const resume = await prismaClient.resume.findFirst({
    where: { id, userId: user.id },
  });

  if (!resume) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Resume not found' } }, 404);
  }

  // Soft delete
  await prismaClient.resume.update({
    where: { id },
    data: { status: 'DELETED', deletedAt: new Date() },
  });

  // TODO: Delete file from storage

  return c.json({ message: 'Resume deleted' });
});

export default resumeRoutes;