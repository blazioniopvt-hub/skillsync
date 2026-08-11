import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { authMiddleware, type AuthVariables } from '../../middleware/auth';
import { createStorageProviderFromEnv } from '../../services/storage';
import { documentExtractionService } from '../../services/document';
import { documentNormalizationService } from '../../services/document';
import { resumeAnalysisService } from '../../services/resume/analysis';
import prismaClient from '../../lib/prisma';

const resumeUploadRoutes = new Hono<{ Variables: AuthVariables }>();

// Validation schemas
const uploadResumeSchema = z.object({
  fileName: z.string().min(1, 'File name is required'),
  fileType: z.enum(['PDF', 'DOCX', 'TXT']),
  fileSize: z.number().positive('File size must be positive'),
  mimeType: z.string().optional(),
});

// POST /resumes/upload - Upload resume file
const uploadRoutes = new Hono<{ Variables: AuthVariables }>();

uploadRoutes.post(
  '/',
  authMiddleware,
  async (c) => {
    const user = c.get('user');
    const body = await c.req.parseBody();
    
    const file = body['file'] as File;
    const resumeId = body['resumeId'] as string | undefined;

    if (!file) {
      return c.json({ error: { code: 'NO_FILE', message: 'No file provided' } }, 400);
    }

    // Validate file type
    const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
    if (!['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'].includes(file.type)) {
      return c.json({ error: { code: 'INVALID_FILE_TYPE', message: 'Unsupported file type. Supported: PDF, DOCX, TXT' } }, 400);
    }

    // Check file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      return c.json({ error: { code: 'FILE_TOO_LARGE', message: 'File size exceeds 10MB limit' } }, 400);
    }

try {
      // Convert file to buffer
      const fileBuffer = Buffer.from(await file.arrayBuffer());
      
      // Determine file type from MIME type
      const fileTypeMap: Record<string, 'PDF' | 'DOCX' | 'TXT'> = {
        'application/pdf': 'PDF',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
        'text/plain': 'TXT',
      };
      
      const fileType = fileTypeMap[file.type] || 'TXT';
  
      // Get or create resume record
      let resume;
      if (body.resumeId) {
        // Use existing resume record
        const existingResume = await prismaClient.resume.findFirst({
          where: { id: body.resumeId as string, userId: c.get('user').id },
        });
        if (!existingResume) {
          return c.json({ error: { code: 'NOT_FOUND', message: 'Resume not found' } }, 404);
        }
        resume = existingResume;
        
        // Update the existing record
        await prismaClient.resume.update({
          where: { id: body.resumeId as string },
          data: {
            originalFilename: file.name,
            storageKey: `resumes/${c.get('user').id}/${Date.now()}-${file.name}`,
            fileType: file.type === 'application/pdf' ? 'PDF' : file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ? 'DOCX' : 'TXT',
            fileSize: file.size,
            mimeType: file.type,
            status: 'UPLOADED',
          },
        });
      } else {
        // Create new resume record
        const resumeRecord = await prismaClient.resume.create({
          data: {
            userId: c.get('user').id,
            originalFilename: file.name,
            storageKey: `resumes/${c.get('user').id}/${Date.now()}-${file.name}`,
            fileType: file.type === 'application/pdf' ? 'PDF' : file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ? 'DOCX' : 'TXT',
            fileSize: file.size,
            mimeType: file.type,
            status: 'UPLOADED',
          },
        });
        resume = resumeRecord;
      }

      // Upload file to storage
      const storage = createStorageProviderFromEnv();
      await storage.upload({
        key: resume.storageKey,
        content: fileBuffer,
        contentType: file.type,
      });

      // Update resume status
      await prismaClient.resume.update({
        where: { id: resume.id },
        data: { status: 'READY' },
      });

      return c.json({ data: { resumeId: resume.id } }, 201);
    } catch (error) {
      console.error('Upload error:', error);
      return c.json({ error: { code: 'UPLOAD_FAILED', message: 'Failed to upload resume' } }, 500);
    }
  });

export default uploadRoutes;