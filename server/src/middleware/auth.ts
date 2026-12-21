import type { ApprovalStatus, UserRole } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { prisma } from '../db/prisma.js';
import { hashToken, safeEqual } from '../lib/crypto.js';
import { HttpError } from './errorHandler.js';

export type AuthUser = {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isDemo: boolean;
  isActive: boolean;
  classId: string | null;
  className: string | null;
  schoolName: string | null;
  phone: string | null;
  assignedClassIds: string[];
  approvalStatus: ApprovalStatus | null;
  specialtySubject: string | null;
  linkedStudentIds: string[];
};

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthUser;
      authSessionId?: string;
      authCsrfTokenHash?: string;
    }
  }
}

const SESSION_TOUCH_INTERVAL_MS = 5 * 60 * 1000;

export function toAuthUser(user: {
  id: string;
  email: string;
  fullName: string;
  phone?: string | null;
  role: UserRole;
  isDemo: boolean;
  isActive: boolean;
  studentProfile?: {
    classId: string | null;
    schoolName?: string | null;
    class?: { name: string } | null;
  } | null;
  teacherProfile?: { specialtySubject: string | null } | null;
  teacherAssignments?: { classId: string }[];
  teacherApplication?: { status: ApprovalStatus } | null;
  parentLinks?: { studentId: string }[];
}): AuthUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    isDemo: user.isDemo,
    isActive: user.isActive,
    classId: user.studentProfile?.classId ?? null,
    className: user.studentProfile?.class?.name ?? null,
    schoolName: user.studentProfile?.schoolName ?? null,
    phone: user.phone ?? null,
    assignedClassIds: [
      ...new Set((user.teacherAssignments ?? []).map((assignment) => assignment.classId)),
    ],
    approvalStatus: user.teacherApplication?.status ?? null,
    specialtySubject: user.teacherProfile?.specialtySubject ?? null,
    linkedStudentIds: (user.parentLinks ?? []).map((link) => link.studentId),
  };
}

export async function loadSessionUser(req: Request) {
  const rawToken = req.cookies?.[env.SESSION_COOKIE_NAME];

  if (!rawToken || typeof rawToken !== 'string') {
    throw new HttpError(401, 'AUTH_REQUIRED', 'Please sign in to continue.');
  }

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(rawToken) },
    include: {
      user: {
        include: {
          studentProfile: { include: { class: true } },
          teacherProfile: true,
          teacherAssignments: true,
          teacherApplication: true,
          parentLinks: true,
        },
      },
    },
  });

  const now = new Date();

  if (!session || session.revokedAt || session.expiresAt <= now || !session.user.isActive) {
    throw new HttpError(401, 'AUTH_REQUIRED', 'Your session has expired. Please sign in again.');
  }

  const idleCutoff = new Date(now.getTime() - env.SESSION_IDLE_TTL_MINUTES * 60 * 1000);
  if (session.lastSeenAt < idleCutoff) {
    await prisma.session.update({
      where: { id: session.id },
      data: { revokedAt: now },
    });
    throw new HttpError(401, 'SESSION_IDLE_EXPIRED', 'Your session expired due to inactivity.');
  }

  if (now.getTime() - session.lastSeenAt.getTime() > SESSION_TOUCH_INTERVAL_MS) {
    await prisma.session.update({
      where: { id: session.id },
      data: { lastSeenAt: now },
    });
  }

  req.authUser = toAuthUser(session.user);
  req.authSessionId = session.id;
  req.authCsrfTokenHash = session.csrfTokenHash;

  return req.authUser;
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    await loadSessionUser(req);
    next();
  } catch (error) {
    next(error);
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.authUser) {
      next(new HttpError(401, 'AUTH_REQUIRED', 'Please sign in to continue.'));
      return;
    }

    if (!roles.includes(req.authUser.role)) {
      next(new HttpError(403, 'FORBIDDEN', 'You do not have access to this resource.'));
      return;
    }

    next();
  };
}

export function requireApprovedTeacher(req: Request, _res: Response, next: NextFunction) {
  if (!req.authUser || req.authUser.role !== 'TEACHER') {
    next(new HttpError(403, 'FORBIDDEN', 'Teacher access is required.'));
    return;
  }

  if (req.authUser.approvalStatus !== 'APPROVED') {
    next(
      new HttpError(
        403,
        'TEACHER_NOT_APPROVED',
        'Your teacher account must be approved before you can use classroom tools.'
      )
    );
    return;
  }

  next();
}

export function requireCsrf(req: Request, _res: Response, next: NextFunction) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    next();
    return;
  }

  const headerToken = req.get('x-csrf-token');
  const cookieToken = req.cookies?.[env.CSRF_COOKIE_NAME];

  if (!headerToken || !cookieToken || headerToken !== cookieToken) {
    next(new HttpError(403, 'CSRF_FAILED', 'Your security token is missing or invalid.'));
    return;
  }

  if (!req.authCsrfTokenHash || !safeEqual(hashToken(headerToken), req.authCsrfTokenHash)) {
    next(new HttpError(403, 'CSRF_FAILED', 'Your security token is invalid.'));
    return;
  }

  next();
}
