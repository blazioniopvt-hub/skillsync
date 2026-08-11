// SkillSync API Entry Point
// Phase 3: Authentication & Identity System
// Phase 5: Skill Intelligence & Evidence Engine
// Phase 6: AI Skill Extraction & Normalization
// Phase 7: Resume/CV Intelligence
// Phase 8: Skill Graph & Relationship Intelligence

import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { rateLimiter } from 'hono-rate-limiter';

import prismaClient from './lib/prisma';
import authRoutes from './auth/routes';
import skillIntelligenceRoutes from './routes/skill-intelligence';
import skillGraphRoutes from './routes/skill-graph';
import aiRoutes from './routes/ai/skills';
import resumeRoutes from './routes/resume';
import learningRoutes from './routes/learning';

const app = new Hono();

app.use('*', logger());
const allowedOrigins = Array.from(new Set([
  'http://localhost:3000',
  ...(process.env.APP_URL ? [process.env.APP_URL.replace(/\/$/, '')] : []),
]));

app.use('*', cors({
  origin: (origin) => {
    if (!origin) return allowedOrigins[0];
    const normalized = origin.replace(/\/$/, '');
    if (allowedOrigins.includes(normalized)) {
      return origin;
    }
    return allowedOrigins[0];
  },
  credentials: true,
}));

// Rate limiter for auth endpoints
const authRateLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 20, // 20 requests per window
  standardHeaders: true,
  keyGenerator: (c) => c.req.header('x-forwarded-for') || c.req.header('x-real-ip') || 'anonymous',
});

// Root endpoint
app.get('/', (c) => {
  return c.json({
    name: 'SkillSync API',
    version: '0.0.0',
    status: 'ok',
    phase: '9 - Skill Gap Analysis & Learning Path Engine',
  });
});

// Application health check (no DB)
app.get('/health', (c) => {
  return c.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Database health check
app.get('/health/db', async (c) => {
  try {
    await prismaClient.$queryRaw`SELECT 1`;
    return c.json({
      status: 'healthy',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Database health check failed:', error);
    return c.json(
      {
        status: 'unhealthy',
        database: 'disconnected',
        timestamp: new Date().toISOString(),
      },
      503
    );
  }
});

// API version endpoint
app.get('/api/version', (c) => {
  return c.json({
    version: '0.0.0',
    phase: '9',
    timestamp: new Date().toISOString(),
  });
});

// Auth routes with rate limiting
app.use('/auth/*', authRateLimiter);
app.route('/auth', authRoutes);

// Skill Intelligence routes
app.route('/skill-intelligence', skillIntelligenceRoutes);

// Skill Graph routes
app.route('/skill-graph', skillGraphRoutes);

// AI Skill Extraction routes
app.route('/ai', aiRoutes);

// Resume routes
app.route('/resumes', resumeRoutes);

// Learning routes
app.route('/learning', learningRoutes);

import { serve } from '@hono/node-server';

const port = 4000;
console.log(`Server is running on port ${port}`);

serve({
  fetch: app.fetch,
  port,
});

export default app;