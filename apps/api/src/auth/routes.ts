// Auth routes - Register, Login, Logout, Me
import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { setCookie, deleteCookie } from 'hono/cookie';
import { registerSchema, loginSchema, type RegisterInput, type LoginInput } from './validation';
import { hashPassword, verifyPassword, createSessionToken, getSessionCookieOptions, getAuthSecret, generateSessionToken, SESSION_COOKIE_NAME } from './utils';
import prismaClient from '../lib/prisma';
import { authMiddleware, type AuthVariables } from '../middleware/auth';

const auth = new Hono<{ Variables: AuthVariables }>();

// POST /auth/register
auth.post('/register', zValidator('json', registerSchema), async (c) => {
  const body = c.req.valid('json') as RegisterInput;
  const secret = getAuthSecret(c);

  if (!secret) {
    return c.json({ error: { code: 'SERVER_ERROR', message: 'Authentication not configured' } }, 500);
  }

  // Check for existing user
  const existingUser = await prismaClient.user.findFirst({
    where: {
      OR: [
        { email: body.email },
        ...(body.username ? [{ username: body.username }] : []),
      ],
    },
  });

  if (existingUser) {
    return c.json(
      { error: { code: 'CONFLICT', message: 'An account with this email or username already exists' } },
      409
    );
  }

  // Hash password
  const passwordHash = await hashPassword(body.password);

  // Create user and profile in a transaction
  const user = await prismaClient.$transaction(async (tx) => {
    const newUser = await tx.user.create({
      data: {
        email: body.email,
        username: body.username,
        passwordHash,
        status: 'ACTIVE',
      },
    });

    await tx.profile.create({
      data: {
        userId: newUser.id,
        displayName: body.displayName || body.username || body.email.split('@')[0],
      },
    });

    return newUser;
  });

  // Create session in database
  const sessionToken = generateSessionToken();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await prismaClient.session.create({
    data: {
      userId: user.id,
      token: sessionToken,
      expiresAt,
    },
  });

  // Fetch profile for displayName
  const profile = await prismaClient.profile.findUnique({
    where: { userId: user.id },
  });

  // Create JWT token for cookie
  const jwtToken = await createSessionToken(user.id, sessionToken, secret);
  const cookieOptions = getSessionCookieOptions(c);
  setCookie(c, SESSION_COOKIE_NAME, jwtToken, cookieOptions);

  return c.json({
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      status: user.status,
      role: user.role,
      displayName: profile?.displayName || null,
    },
  }, 201);
});

// POST /auth/login
auth.post('/login', zValidator('json', loginSchema), async (c) => {
  const body = c.req.valid('json') as LoginInput;
  const secret = getAuthSecret(c);

  if (!secret) {
    return c.json({ error: { code: 'SERVER_ERROR', message: 'Authentication not configured' } }, 500);
  }

  // Find user by email
  const user = await prismaClient.user.findUnique({
    where: { email: body.email },
  });

  if (!user || !user.passwordHash) {
    // Generic error to prevent account enumeration
    return c.json(
      { error: { code: 'UNAUTHORIZED', message: 'Invalid email or password' } },
      401
    );
  }

  // Verify password
  const isValid = await verifyPassword(user.passwordHash, body.password);
  if (!isValid) {
    return c.json(
      { error: { code: 'UNAUTHORIZED', message: 'Invalid email or password' } },
      401
    );
  }

  if (user.status !== 'ACTIVE') {
    return c.json(
      { error: { code: 'FORBIDDEN', message: 'Account is not active' } },
      403
    );
  }

  // Update last login
  await prismaClient.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  // Create session in database
  const sessionToken = generateSessionToken();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await prismaClient.session.create({
    data: {
      userId: user.id,
      token: sessionToken,
      expiresAt,
    },
  });

  // Fetch profile for displayName
  const profile = await prismaClient.profile.findUnique({
    where: { userId: user.id },
  });

  // Create JWT token for cookie
  const jwtToken = await createSessionToken(user.id, sessionToken, secret);
  const cookieOptions = getSessionCookieOptions(c);
  setCookie(c, SESSION_COOKIE_NAME, jwtToken, cookieOptions);

  return c.json({
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      status: user.status,
      role: user.role,
      displayName: profile?.displayName || null,
    },
  });
});

// POST /auth/logout
auth.post('/logout', authMiddleware, async (c) => {
  const session = c.get('session');
  const secret = getAuthSecret(c);

  if (!secret) {
    return c.json({ error: { code: 'SERVER_ERROR', message: 'Authentication not configured' } }, 500);
  }

  // Delete session from database
  await prismaClient.session.delete({
    where: { token: session.token },
  }).catch(() => {});

  // Clear cookie
  deleteCookie(c, SESSION_COOKIE_NAME, { path: '/' });

  return c.json({ message: 'Logged out successfully' });
});

// GET /auth/me
auth.get('/me', authMiddleware, async (c) => {
  const user = c.get('user');

  // Fetch profile for additional info
  const profile = await prismaClient.profile.findUnique({
    where: { userId: user.id },
  });

  return c.json({
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      status: user.status,
      role: user.role,
      displayName: profile?.displayName || null,
    },
  });
});

export default auth;