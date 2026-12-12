import { ApprovalStatus, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { prisma } from '../db/prisma.js';
import { createOpaqueToken, hashToken } from '../lib/crypto.js';
import { requireAuth, toAuthUser } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().email().transform((value) => value.trim().toLowerCase()),
  password: z.string().min(1).max(200),
});

const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().email().transform((value) => value.trim().toLowerCase()),
  classId: z.string().trim().min(1),
  password: z.string().min(6).max(200),
});

const parentRegisterSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().email().transform((value) => value.trim().toLowerCase()),
  phone: z.string().trim().min(7).max(40).optional().nullable(),
  password: z.string().min(8).max(200),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(8).max(200),
});

const teacherRegisterSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().email().transform((value) => value.trim().toLowerCase()),
  phone: z.string().trim().min(7).max(40),
  schoolName: z.string().trim().min(2).max(200),
  experience: z.string().trim().min(1).max(100),
  subjectsTaught: z.array(z.string().trim().min(1)).min(1),
  classLevels: z.array(z.string().trim().min(1)).min(1),
  password: z.string().min(8).max(200),
});

const cookieOptions = {
  path: '/',
  sameSite: env.isProduction ? ('none' as const) : ('lax' as const),
  secure: env.isProduction || env.COOKIE_SECURE,
};

function presentUser(user: ReturnType<typeof toAuthUser>) {
  return {
    id: user.id,
    email: user.email,
    name: user.fullName,
    fullName: user.fullName,
    role: user.role.toLowerCase(),
    isDemo: user.isDemo,
    classId: user.classId,
    className: user.className,
    assignedClassIds: user.assignedClassIds,
    approvalStatus: user.approvalStatus?.toLowerCase() ?? null,
    specialtySubject: user.specialtySubject,
    linkedStudentIds: user.linkedStudentIds,
  };
}

async function issueSessionCookies(req: Request, res: Response, userId: string) {
  const sessionToken = createOpaqueToken();
  const csrfToken = createOpaqueToken(24);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + env.SESSION_TTL_HOURS * 60 * 60 * 1000);

  await prisma.session.create({
    data: {
      userId,
      tokenHash: hashToken(sessionToken),
      csrfTokenHash: hashToken(csrfToken),
      ip: req.ip,
      userAgent: req.get('user-agent')?.slice(0, 500),
      lastSeenAt: now,
      expiresAt,
    },
  });

  await prisma.user.update({
    where: { id: userId },
    data: { lastLoginAt: now },
  });

  res.cookie(env.SESSION_COOKIE_NAME, sessionToken, {
    ...cookieOptions,
    httpOnly: true,
    maxAge: env.SESSION_TTL_HOURS * 60 * 60 * 1000,
  });
  res.cookie(env.CSRF_COOKIE_NAME, csrfToken, {
    ...cookieOptions,
    httpOnly: false,
    maxAge: env.SESSION_TTL_HOURS * 60 * 60 * 1000,
  });
}

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        studentProfile: { include: { class: true } },
        teacherProfile: true,
        teacherAssignments: true,
        teacherApplication: true,
        parentLinks: true,
      },
    });

    if (!user || !user.isActive || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new HttpError(
        401,
        'INVALID_CREDENTIALS',
        'Invalid email address or password. Please check your details and try again.'
      );
    }

    await issueSessionCookies(req, res, user.id);

    res.status(200).json({ user: presentUser(toAuthUser(user)) });
  } catch (error) {
    next(error);
  }
});

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, classId, password } = registerSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) {
      throw new HttpError(409, 'EMAIL_IN_USE', 'An account with this email address already exists.');
    }

    const classRecord = await prisma.class.findUnique({ where: { id: classId }, select: { id: true } });
    if (!classRecord) {
      throw new HttpError(400, 'INVALID_CLASS', 'Please select a valid primary class.');
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          passwordHash,
          role: UserRole.STUDENT,
          fullName: name,
          isActive: true,
          isDemo: false,
          studentProfile: {
            create: {
              classId: classRecord.id,
            },
          },
        },
        include: {
          studentProfile: { include: { class: true } },
          teacherProfile: true,
          teacherAssignments: true,
          teacherApplication: true,
          parentLinks: true,
        },
      });
      return created;
    });

    await issueSessionCookies(req, res, user.id);

    res.status(201).json({ user: presentUser(toAuthUser(user)) });
  } catch (error) {
    next(error);
  }
});

router.post('/teacher-register', async (req, res, next) => {
  try {
    const {
      name,
      email,
      phone,
      schoolName,
      experience,
      subjectsTaught,
      classLevels,
      password,
    } = teacherRegisterSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) {
      throw new HttpError(409, 'EMAIL_IN_USE', 'An account with this email address already exists.');
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          passwordHash,
          role: UserRole.TEACHER,
          fullName: name,
          phone,
          isActive: true,
          isDemo: false,
          teacherProfile: {
            create: {
              specialtySubject: subjectsTaught[0] ?? null,
            },
          },
          teacherApplication: {
            create: {
              phone,
              schoolName,
              experience,
              subjectsTaught,
              classLevels,
              status: ApprovalStatus.PENDING,
            },
          },
        },
        include: {
          studentProfile: { include: { class: true } },
          teacherProfile: true,
          teacherAssignments: true,
          teacherApplication: true,
          parentLinks: true,
        },
      });
      return created;
    });

    await issueSessionCookies(req, res, user.id);

    res.status(201).json({ user: presentUser(toAuthUser(user)) });
  } catch (error) {
    next(error);
  }
});

router.post('/parent-register', async (req, res, next) => {
  try {
    const { name, email, phone, password } = parentRegisterSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) {
      throw new HttpError(409, 'EMAIL_IN_USE', 'An account with this email address already exists.');
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        role: UserRole.PARENT,
        fullName: name,
        phone: phone || null,
        isActive: true,
        isDemo: false,
        parentProfile: { create: {} },
      },
      include: {
        studentProfile: { include: { class: true } },
        teacherProfile: true,
        teacherAssignments: true,
        teacherApplication: true,
        parentLinks: true,
      },
    });

    await issueSessionCookies(req, res, user.id);

    res.status(201).json({ user: presentUser(toAuthUser(user)) });
  } catch (error) {
    next(error);
  }
});

router.post('/change-password', requireAuth, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { id: req.authUser!.id },
      select: { id: true, passwordHash: true },
    });

    if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      throw new HttpError(401, 'INVALID_PASSWORD', 'Current password is incorrect.');
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    res.status(200).json({ message: 'Password updated successfully.' });
  } catch (error) {
    next(error);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    res.status(200).json({ user: presentUser(req.authUser!) });
  } catch (error) {
    next(error);
  }
});

router.post('/logout', async (req, res, next) => {
  try {
    const rawToken = req.cookies?.[env.SESSION_COOKIE_NAME];

    if (rawToken && typeof rawToken === 'string') {
      await prisma.session.updateMany({
        where: { tokenHash: hashToken(rawToken), revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    res.clearCookie(env.SESSION_COOKIE_NAME, cookieOptions);
    res.clearCookie(env.CSRF_COOKIE_NAME, cookieOptions);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;
