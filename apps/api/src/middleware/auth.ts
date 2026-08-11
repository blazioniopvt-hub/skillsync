// Auth middleware - Session validation
import { createMiddleware } from 'hono/factory';
import { getCookie } from 'hono/cookie';
import { UserRole } from '@prisma/client';
import { verifySessionToken, getAuthSecret, SESSION_COOKIE_NAME } from '../auth/utils';
import prismaClient from '../lib/prisma';

export interface AuthVariables {
  user: {
    id: string;
    email: string;
    username: string | null;
    status: string;
    role: UserRole;
    isAdmin: boolean;
  };
  session: {
    id: string;
    token: string;
    expiresAt: Date;
  };
}

export const authMiddleware = createMiddleware<{ Variables: AuthVariables }>(async (c, next) => {
  const secret = getAuthSecret(c);
  if (!secret) {
    return c.json({ error: { code: 'SERVER_ERROR', message: 'Authentication not configured' } }, 500);
  }

  const cookieToken = getCookie(c, SESSION_COOKIE_NAME);
  if (!cookieToken) {
    return c.json({ error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }, 401);
  }

  const verified = await verifySessionToken(cookieToken, secret);
  if (!verified) {
    return c.json({ error: { code: 'UNAUTHORIZED', message: 'Invalid or expired session' } }, 401);
  }

  const session = await prismaClient.session.findUnique({
    where: { token: verified.token },
    include: { user: true },
  });

  if (!session || session.expiresAt < new Date()) {
    return c.json({ error: { code: 'UNAUTHORIZED', message: 'Session expired' } }, 401);
  }

  if (session.user.status !== 'ACTIVE') {
    return c.json({ error: { code: 'FORBIDDEN', message: 'Account is not active' } }, 403);
  }

  const isAdmin = session.user.role === UserRole.ADMIN;

  c.set('user', {
    id: session.user.id,
    email: session.user.email,
    username: session.user.username,
    status: session.user.status,
    role: session.user.role,
    isAdmin,
  });
  c.set('session', {
    id: session.id,
    token: session.token,
    expiresAt: session.expiresAt,
  });

  await next();
});

export const optionalAuthMiddleware = createMiddleware<{ Variables: Partial<AuthVariables> }>(async (c, next) => {
  const secret = getAuthSecret(c);
  if (!secret) {
    return next();
  }

  const cookieToken = getCookie(c, SESSION_COOKIE_NAME);
  if (!cookieToken) {
    return next();
  }

  const verified = await verifySessionToken(cookieToken, secret);
  if (!verified) {
    return next();
  }

  const session = await prismaClient.session.findUnique({
    where: { token: verified.token },
    include: { user: true },
  });

  if (!session || session.expiresAt < new Date() || session.user.status !== 'ACTIVE') {
    return next();
  }

  const isAdmin = session.user.role === UserRole.ADMIN;

  c.set('user', {
    id: session.user.id,
    email: session.user.email,
    username: session.user.username,
    status: session.user.status,
    role: session.user.role,
    isAdmin,
  });
  c.set('session', {
    id: session.id,
    token: session.token,
    expiresAt: session.expiresAt,
  });

  await next();
});

// Admin-only middleware - requires authenticated user with admin privileges
export const adminMiddleware = createMiddleware<{ Variables: AuthVariables }>(async (c, next) => {
  const user = c.get('user');
  if (!user || !user.isAdmin) {
    return c.json({ error: { code: 'FORBIDDEN', message: 'Admin access required' } }, 403);
  }
  await next();
});