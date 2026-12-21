import { ApprovalStatus, UserRole, type Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { prisma } from '../db/prisma.js';
import { createOpaqueToken, hashToken } from '../lib/crypto.js';
import { isPasswordResetEmailConfigured, sendPasswordResetEmail } from '../lib/email.js';
import { logger } from '../lib/logger.js';
import { requireAuth, requireCsrf, toAuthUser } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';

const router = Router();

// ── Rate limiting for authentication endpoints ──────────────────────────
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 requests per window per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many attempts. Please try again later.',
    },
  },
});

const registrationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 3, // 3 registration attempts per window per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many registration attempts. Please try again later.',
    },
  },
});

const loginSchema = z.object({
  email: z.string().email().transform((value) => value.trim().toLowerCase()),
  password: z.string().min(1).max(200),
  expectedRole: z.enum(['student', 'parent', 'teacher', 'admin']).optional(),
});

const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().email().transform((value) => value.trim().toLowerCase()),
  classId: z.string().trim().min(1),
  password: z.string().min(8).max(200),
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

const forgotPasswordSchema = z.object({
  email: z.string().email().transform((value) => value.trim().toLowerCase()),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1).max(500),
  password: z.string().min(8).max(200),
});

// Password reset tokens are short-lived (1 hour). Production delivery uses
// the configured email provider; a development fallback returns the token
// only outside production when email delivery is not configured.
const PASSWORD_RESET_TTL_MINUTES = 60;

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
    schoolName: user.schoolName,
    phone: user.phone,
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

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const { email, password, expectedRole } = loginSchema.parse(req.body);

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

    if (expectedRole && user.role.toLowerCase() !== expectedRole) {
      throw new HttpError(
        403,
        'ROLE_MISMATCH',
        'This account belongs to a different portal. Please use the correct login page.'
      );
    }

    await issueSessionCookies(req, res, user.id);

    res.status(200).json({ user: presentUser(toAuthUser(user)) });
  } catch (error) {
    next(error);
  }
});

router.post('/register', registrationLimiter, async (req, res, next) => {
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

router.post('/teacher-register', registrationLimiter, async (req, res, next) => {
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

router.post('/parent-register', registrationLimiter, async (req, res, next) => {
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

router.post('/change-password', requireAuth, requireCsrf, async (req, res, next) => {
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
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { passwordHash },
      }),
      prisma.session.updateMany({
        where: {
          userId: user.id,
          revokedAt: null,
          id: { not: req.authSessionId! },
        },
        data: { revokedAt: new Date() },
      }),
    ]);

    res.status(200).json({ message: 'Password updated successfully.' });
  } catch (error) {
    next(error);
  }
});

// POST /api/auth/forgot-password — Initiate a password reset
router.post('/forgot-password', authLimiter, async (req, res, next) => {
  try {
    const { email } = forgotPasswordSchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, role: true, fullName: true, isActive: true },
    });

    // Respond generically whether or not the email exists to prevent
    // email enumeration. If the user exists, create a short-lived reset token.
    let resetToken: string | undefined;
    if (user?.isActive) {
      resetToken = createOpaqueToken();
      const now = new Date();
      const expiresAt = new Date(now.getTime() + PASSWORD_RESET_TTL_MINUTES * 60 * 1000);
      await prisma.$transaction([
        prisma.passwordResetToken.updateMany({
          where: { userId: user.id, usedAt: null },
          data: { usedAt: now },
        }),
        prisma.passwordResetToken.create({
          data: {
            userId: user.id,
            tokenHash: hashToken(resetToken),
            expiresAt,
          },
        }),
      ]);

      if (isPasswordResetEmailConfigured()) {
        const sent = await sendPasswordResetEmail({
          to: user.email,
          name: user.fullName,
          token: resetToken,
        });
        if (!sent) {
          logger.error({ userId: user.id }, 'Password reset email delivery failed');
        }
      } else if (env.isProduction) {
        logger.error(
          { userId: user.id },
          'Password reset requested but RESEND_API_KEY, EMAIL_FROM, or FRONTEND_URL is not configured'
        );
      }
    }

    const exposeDevelopmentToken =
      !env.isProduction && !isPasswordResetEmailConfigured() && resetToken;

    res.status(200).json({
      message:
        'If an account with this email address exists, password reset instructions have been sent.',
      ...(exposeDevelopmentToken ? { resetToken } : {}),
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/auth/reset-password — Complete a password reset using a token
router.post('/reset-password', authLimiter, async (req, res, next) => {
  try {
    const { token, password } = resetPasswordSchema.parse(req.body);

    const resetToken = await prisma.passwordResetToken.findFirst({
      where: { tokenHash: hashToken(token) },
      include: { user: true },
    });

    if (!resetToken || resetToken.usedAt || !resetToken.user) {
      throw new HttpError(
        400,
        'INVALID_RESET_TOKEN',
        'This reset token is invalid or has already been used.'
      );
    }

    if (resetToken.expiresAt <= new Date()) {
      throw new HttpError(
        400,
        'RESET_TOKEN_EXPIRED',
        'This reset token has expired. Please request a new one.'
      );
    }

    if (!resetToken.user.isActive) {
      throw new HttpError(
        403,
        'ACCOUNT_INACTIVE',
        'This account is inactive and cannot be reset.'
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await prisma.$transaction([
      prisma.passwordResetToken.update({
        where: { id: resetToken.id },
        data: { usedAt: new Date() },
      }),
      prisma.user.update({
        where: { id: resetToken.userId },
        data: { passwordHash },
      }),
      // Force re-login on all other devices by revoking existing sessions.
      prisma.session.updateMany({
        where: { userId: resetToken.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    res.status(200).json({
      message: 'Password has been reset successfully. Please sign in with your new password.',
    });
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

router.patch('/profile', requireAuth, requireCsrf, async (req, res, next) => {
  try {
    const { name, email, classId, schoolName, phone } = z
      .object({
        name: z.string().trim().min(2).max(120).optional(),
        email: z
          .string()
          .email()
          .transform((v) => v.trim().toLowerCase())
          .optional(),
        classId: z.string().trim().min(1).optional(),
        schoolName: z.string().trim().max(200).optional().nullable(),
        phone: z.string().trim().max(40).optional().nullable(),
      })
      .parse(req.body);

    const userId = req.authUser!.id;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, role: true },
    });

    if (!user) {
      throw new HttpError(404, 'USER_NOT_FOUND', 'User not found.');
    }

    if (email && email !== user.email) {
      const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
      if (existing) {
        throw new HttpError(409, 'EMAIL_IN_USE', 'An account with this email address already exists.');
      }
    }

    const updatesStudentProfile = classId !== undefined || schoolName !== undefined;
    if (updatesStudentProfile && user.role !== UserRole.STUDENT) {
      throw new HttpError(
        403,
        'PROFILE_FIELD_NOT_ALLOWED',
        'Class and school details can only be updated on student accounts.'
      );
    }

    if (classId !== undefined) {
      const classRecord = await prisma.class.findUnique({
        where: { id: classId },
        select: { id: true },
      });
      if (!classRecord) {
        throw new HttpError(400, 'INVALID_CLASS', 'Please select a valid primary class.');
      }
    }

    const userUpdate: Prisma.UserUpdateInput = {
      ...(name !== undefined ? { fullName: name } : {}),
      ...(email !== undefined && email !== user.email
        ? { email, emailVerifiedAt: null }
        : {}),
      ...(phone !== undefined ? { phone: phone || null } : {}),
    };

    const updated = await prisma.$transaction(async (tx) => {
      if (Object.keys(userUpdate).length > 0) {
        await tx.user.update({ where: { id: userId }, data: userUpdate });
      }

      if (updatesStudentProfile) {
        await tx.studentProfile.upsert({
          where: { userId },
          update: {
            ...(classId !== undefined ? { classId } : {}),
            ...(schoolName !== undefined ? { schoolName: schoolName || null } : {}),
          },
          create: {
            userId,
            classId: classId ?? null,
            schoolName: schoolName || null,
          },
        });
      }

      return tx.user.findUnique({
        where: { id: userId },
        include: {
          studentProfile: { include: { class: true } },
          teacherProfile: true,
          teacherAssignments: true,
          teacherApplication: true,
          parentLinks: true,
        },
      });
    });

    if (!updated) {
      throw new HttpError(404, 'USER_NOT_FOUND', 'User not found.');
    }

    res.status(200).json({ user: presentUser(toAuthUser(updated)) });
  } catch (error) {
    next(error);
  }
});

router.post('/logout', requireAuth, requireCsrf, async (req, res, next) => {
  try {
    if (req.authSessionId) {
      await prisma.session.updateMany({
        where: { id: req.authSessionId, revokedAt: null },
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
