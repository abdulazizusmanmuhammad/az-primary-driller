import {
  ApprovalStatus,
  AttemptStatus,
  AttendanceStatus,
  LinkStatus,
  NoteStatus,
  NotificationType,
  Prisma,
  UserRole,
} from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '../db/prisma.js';
import { notifyUser, writeAuditLog } from '../lib/access.js';
import { requireAuth, requireCsrf, requireRole } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';

const router = Router();

router.use(requireAuth, requireRole('ADMIN'), requireCsrf);

router.get('/attendance', async (req, res, next) => {
  try {
    const classId = typeof req.query.classId === 'string' ? req.query.classId : undefined;
    const from = typeof req.query.from === 'string' ? new Date(req.query.from) : undefined;
    const to = typeof req.query.to === 'string' ? new Date(req.query.to) : undefined;

    const records = await prisma.attendanceRecord.findMany({
      where: {
        ...(classId ? { session: { classId } } : {}),
        ...(from || to
          ? {
              recordedAt: {
                ...(from ? { gte: from } : {}),
                ...(to ? { lte: to } : {}),
              },
            }
          : {}),
      },
      include: {
        student: { select: { id: true, fullName: true, email: true } },
        session: {
          include: {
            class: true,
            subject: true,
            teacher: { select: { id: true, fullName: true } },
          },
        },
      },
      orderBy: { recordedAt: 'desc' },
      take: 500,
    });

    const summary = {
      present: records.filter((record) => record.status === AttendanceStatus.PRESENT).length,
      late: records.filter((record) => record.status === AttendanceStatus.LATE).length,
      absent: records.filter((record) => record.status === AttendanceStatus.ABSENT).length,
      total: records.length,
    };

    res.status(200).json({
      summary,
      records: records.map((record) => ({
        ...record,
        status: record.status.toLowerCase(),
        session: { ...record.session, status: record.session.status.toLowerCase() },
      })),
    });
  } catch (error) {
    next(error);
  }
});

const adminUserSelect = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  role: true,
  isActive: true,
  createdAt: true,
  lastLoginAt: true,
  teacherApplication: { select: { status: true } },
} satisfies Prisma.UserSelect;

type AdminUserRecord = Prisma.UserGetPayload<{ select: typeof adminUserSelect }>;

function serializeAdminUser(user: AdminUserRecord) {
  return {
    id: user.id,
    name: user.fullName,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role.toLowerCase(),
    isActive: user.isActive,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
    approvalStatus: user.teacherApplication?.status.toLowerCase() ?? null,
  };
}

const ADMIN_ROLE_MAP: Record<string, UserRole> = {
  student: UserRole.STUDENT,
  parent: UserRole.PARENT,
  teacher: UserRole.TEACHER,
  admin: UserRole.ADMIN,
};

const ADMIN_APPROVAL_MAP: Record<string, ApprovalStatus> = {
  pending: ApprovalStatus.PENDING,
  approved: ApprovalStatus.APPROVED,
  rejected: ApprovalStatus.REJECTED,
};

router.get('/overview', async (_req, res, next) => {
  try {
    const [
      students,
      parents,
      teachers,
      admins,
      pendingTeachers,
      pendingParentLinks,
      totalQuestions,
      publishedQuestions,
      totalExaminations,
      publishedExaminations,
      subjectsCount,
      assignments,
      questionGroups,
      subjects,
    ] = await Promise.all([
      prisma.user.count({ where: { role: UserRole.STUDENT, isActive: true } }),
      prisma.user.count({ where: { role: UserRole.PARENT, isActive: true } }),
      prisma.user.count({ where: { role: UserRole.TEACHER, isActive: true } }),
      prisma.user.count({ where: { role: UserRole.ADMIN, isActive: true } }),
      prisma.teacherApplication.count({ where: { status: ApprovalStatus.PENDING } }),
      prisma.parentStudentLink.count({ where: { status: LinkStatus.PENDING } }),
      prisma.question.count(),
      prisma.question.count({ where: { isPublished: true } }),
      prisma.examination.count(),
      prisma.examination.count({ where: { isPublished: true } }),
      prisma.subject.count(),
      prisma.assignment.count(),
      prisma.question.groupBy({
        by: ['subjectId'],
        where: { isPublished: true },
        _count: { _all: true },
      }),
      prisma.subject.findMany({
        select: { id: true, name: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      }),
    ]);

    const questionCountBySubject = new Map(
      questionGroups.map((group) => [group.subjectId, group._count._all])
    );

    res.status(200).json({
      stats: {
        students,
        parents,
        teachers,
        admins,
        pendingTeachers,
        pendingParentLinks,
        totalQuestions,
        publishedQuestions,
        totalExaminations,
        publishedExaminations,
        subjects: subjectsCount,
        assignments,
      },
      roleDistribution: [
        { role: 'student', count: students },
        { role: 'parent', count: parents },
        { role: 'teacher', count: teachers },
        { role: 'admin', count: admins },
      ],
      subjectQuestionCounts: subjects.map((subject) => ({
        id: subject.id,
        name: subject.name,
        value: questionCountBySubject.get(subject.id) ?? 0,
      })),
    });
  } catch (error) {
    next(error);
  }
});

router.get('/users', async (req, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const roleParam = typeof req.query.role === 'string' ? req.query.role.toLowerCase() : 'all';
    const statusParam = typeof req.query.status === 'string' ? req.query.status.toLowerCase() : 'all';

    if (roleParam !== 'all' && !ADMIN_ROLE_MAP[roleParam]) {
      throw new HttpError(400, 'INVALID_ROLE', 'The requested role filter is invalid.');
    }
    if (!['all', 'active', 'inactive'].includes(statusParam)) {
      throw new HttpError(400, 'INVALID_STATUS', 'The requested status filter is invalid.');
    }

    const where: Prisma.UserWhereInput = {
      ...(roleParam !== 'all' ? { role: ADMIN_ROLE_MAP[roleParam] } : {}),
      ...(statusParam === 'active'
        ? { isActive: true }
        : statusParam === 'inactive'
          ? { isActive: false }
          : {}),
      ...(search
        ? {
            OR: [
              { fullName: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [users, total] = await prisma.$transaction([
      prisma.user.findMany({
        where,
        select: adminUserSelect,
        orderBy: { createdAt: 'desc' },
        take: 500,
      }),
      prisma.user.count({ where }),
    ]);

    res.status(200).json({
      users: users.map(serializeAdminUser),
      total,
      limited: total > users.length,
    });
  } catch (error) {
    next(error);
  }
});

router.get('/teacher-applications', async (req, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const statusParam = typeof req.query.status === 'string' ? req.query.status.toLowerCase() : 'all';

    if (statusParam !== 'all' && !ADMIN_APPROVAL_MAP[statusParam]) {
      throw new HttpError(400, 'INVALID_STATUS', 'The requested status filter is invalid.');
    }

    const where: Prisma.TeacherApplicationWhereInput = {
      ...(statusParam !== 'all' ? { status: ADMIN_APPROVAL_MAP[statusParam] } : {}),
      ...(search
        ? {
            OR: [
              { schoolName: { contains: search, mode: 'insensitive' } },
              { user: { fullName: { contains: search, mode: 'insensitive' } } },
              { user: { email: { contains: search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [applications, total] = await prisma.$transaction([
      prisma.teacherApplication.findMany({
        where,
        include: {
          user: { select: { id: true, fullName: true, email: true, isActive: true } },
        },
        orderBy: { submittedAt: 'desc' },
        take: 500,
      }),
      prisma.teacherApplication.count({ where }),
    ]);

    res.status(200).json({
      applications: applications.map((application) => ({
        id: application.id,
        userId: application.user.id,
        name: application.user.fullName,
        email: application.user.email,
        isActive: application.user.isActive,
        phone: application.phone,
        schoolName: application.schoolName,
        experience: application.experience,
        subjectsTaught: application.subjectsTaught,
        classLevels: application.classLevels,
        status: application.status.toLowerCase(),
        submittedAt: application.submittedAt,
        decidedAt: application.decidedAt,
        decisionNote: application.decisionNote,
      })),
      total,
      limited: total > applications.length,
    });
  } catch (error) {
    next(error);
  }
});

router.get('/reports', async (_req, res, next) => {
  try {
    const [
      attempts,
      subjects,
      studentsCount,
      teachersCount,
      parentsCount,
      totalQuestions,
      publishedQuestions,
      totalExaminations,
      publishedExaminations,
      pendingApplications,
    ] = await Promise.all([
      prisma.attempt.findMany({
        where: { status: { in: [AttemptStatus.SUBMITTED, AttemptStatus.GRADED] } },
        orderBy: { submittedAt: 'desc' },
        take: 10000,
        select: {
          id: true,
          studentId: true,
          mode: true,
          scoredMarks: true,
          totalMarks: true,
          passed: true,
          startedAt: true,
          submittedAt: true,
          attemptSnapshot: true,
          student: { select: { fullName: true, email: true } },
          examination: {
            select: {
              title: true,
              subjectId: true,
              subject: { select: { name: true } },
            },
          },
          practiceTest: {
            select: {
              title: true,
              topic: {
                select: {
                  subjectId: true,
                  subject: { select: { name: true } },
                },
              },
            },
          },
          topicMock: {
            select: {
              title: true,
              topic: {
                select: {
                  subjectId: true,
                  subject: { select: { name: true } },
                },
              },
            },
          },
        },
      }),
      prisma.subject.findMany({
        select: { id: true, name: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      }),
      prisma.user.count({ where: { role: UserRole.STUDENT, isActive: true } }),
      prisma.user.count({ where: { role: UserRole.TEACHER, isActive: true } }),
      prisma.user.count({ where: { role: UserRole.PARENT, isActive: true } }),
      prisma.question.count(),
      prisma.question.count({ where: { isPublished: true } }),
      prisma.examination.count(),
      prisma.examination.count({ where: { isPublished: true } }),
      prisma.teacherApplication.count({ where: { status: ApprovalStatus.PENDING } }),
    ]);

    const subjectById = new Map(subjects.map((subject) => [subject.id, subject]));
    const subjectStats = new Map(
      subjects.map((subject) => [
        subject.id,
        { id: subject.id, name: subject.name, attempts: 0, scoreTotal: 0, passed: 0 },
      ])
    );
    const modeDistribution = new Map<string, number>();

    const normalizedAttempts = attempts.map((attempt) => {
      const totalMarks = attempt.totalMarks === null ? 0 : Number(attempt.totalMarks);
      const scoredMarks = attempt.scoredMarks === null ? 0 : Number(attempt.scoredMarks);
      const scorePercent = totalMarks > 0 ? Math.round((scoredMarks / totalMarks) * 100) : 0;
      const mode = attempt.mode.toLowerCase();
      const subjectId =
        attempt.examination?.subjectId ??
        attempt.practiceTest?.topic.subjectId ??
        attempt.topicMock?.topic.subjectId ??
        null;
      const subjectName =
        attempt.examination?.subject.name ??
        attempt.practiceTest?.topic.subject.name ??
        attempt.topicMock?.topic.subject.name ??
        (subjectId ? subjectById.get(subjectId)?.name : null) ??
        null;
      const title =
        attempt.examination?.title ??
        attempt.practiceTest?.title ??
        attempt.topicMock?.title ??
        null;
      const snapshot = attempt.attemptSnapshot as { questions?: unknown[] } | null;
      const totalQuestionsInAttempt = Array.isArray(snapshot?.questions)
        ? snapshot.questions.length
        : null;
      const passed = attempt.passed ?? scorePercent >= 50;

      modeDistribution.set(mode, (modeDistribution.get(mode) ?? 0) + 1);

      if (subjectId) {
        const stats = subjectStats.get(subjectId);
        if (stats) {
          stats.attempts += 1;
          stats.scoreTotal += scorePercent;
          if (passed) stats.passed += 1;
        }
      }

      return {
        id: attempt.id,
        studentId: attempt.studentId,
        studentName: attempt.student.fullName,
        studentEmail: attempt.student.email,
        mode,
        title,
        subjectId,
        subjectName,
        scoredMarks,
        totalMarks,
        scorePercent,
        totalQuestions: totalQuestionsInAttempt,
        passed,
        completedAt: attempt.submittedAt ?? attempt.startedAt,
      };
    });

    const totalAttempts = normalizedAttempts.length;
    const averageScore = totalAttempts
      ? Math.round(
          normalizedAttempts.reduce((sum, attempt) => sum + attempt.scorePercent, 0) / totalAttempts
        )
      : 0;
    const passedAttempts = normalizedAttempts.filter((attempt) => attempt.passed).length;
    const passRate = totalAttempts ? Math.round((passedAttempts / totalAttempts) * 100) : 0;

    res.status(200).json({
      metrics: {
        students: studentsCount,
        teachers: teachersCount,
        parents: parentsCount,
        totalAttempts,
        averageScore,
        passRate,
        totalQuestions,
        publishedQuestions,
        totalExaminations,
        publishedExaminations,
        pendingApplications,
      },
      subjectPerformance: [...subjectStats.values()].map((subject) => ({
        id: subject.id,
        name: subject.name,
        attempts: subject.attempts,
        averageScore: subject.attempts
          ? Math.round(subject.scoreTotal / subject.attempts)
          : 0,
      })),
      modeDistribution: [...modeDistribution.entries()].map(([mode, count]) => ({
        mode,
        count,
      })),
      recentAttempts: normalizedAttempts.slice(0, 12),
      attemptsAnalyzed: totalAttempts,
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

router.get('/parents', async (req, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const parents = await prisma.user.findMany({
      where: {
        role: UserRole.PARENT,
        ...(search
          ? {
              OR: [
                { fullName: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        isActive: true,
        createdAt: true,
        lastLoginAt: true,
        parentLinks: {
          where: { status: LinkStatus.ACTIVE },
          include: {
            student: { select: { id: true, fullName: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    res.status(200).json({
      parents: parents.map((p) => ({
        id: p.id,
        fullName: p.fullName,
        email: p.email,
        phone: p.phone,
        isActive: p.isActive,
        createdAt: p.createdAt,
        lastLoginAt: p.lastLoginAt,
        linkedChildren: p.parentLinks.map((l) => l.student),
      })),
    });
  } catch (error) {
    next(error);
  }
});

router.get('/parent-links', async (req, res, next) => {
  try {
    const statusParam = typeof req.query.status === 'string' ? req.query.status.toUpperCase() : undefined;
    const links = await prisma.parentStudentLink.findMany({
      where: statusParam && statusParam in LinkStatus ? { status: statusParam as LinkStatus } : undefined,
      include: {
        parent: { select: { id: true, fullName: true, email: true } },
        student: {
          select: {
            id: true,
            fullName: true,
            email: true,
            studentProfile: { include: { class: true } },
          },
        },
      },
      orderBy: { requestedAt: 'desc' },
      take: 200,
    });

    res.status(200).json({
      links: links.map((l) => ({
        ...l,
        status: l.status.toLowerCase(),
      })),
    });
  } catch (error) {
    next(error);
  }
});

router.post('/parent-links/:id/approve', async (req, res, next) => {
  try {
    const linkId = String(req.params.id);
    const existing = await prisma.parentStudentLink.findUnique({ where: { id: linkId } });
    if (!existing) {
      throw new HttpError(404, 'LINK_NOT_FOUND', 'Parent-student link request not found.');
    }

    const updated = await prisma.parentStudentLink.update({
      where: { id: linkId },
      data: {
        status: LinkStatus.ACTIVE,
        approvedAt: new Date(),
        approvedBy: req.authUser!.id,
      },
    });

    await notifyUser({
      userId: existing.parentId,
      type: NotificationType.MESSAGE,
      title: 'Child link approved',
      message: 'Your parent-child linking request has been approved by an administrator.',
      entityType: 'parent_student_link',
      entityId: updated.id,
    });

    await writeAuditLog({
      actorId: req.authUser!.id,
      action: 'admin.parent_link.approve',
      entityType: 'parent_student_link',
      entityId: updated.id,
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(200).json({ link: { ...updated, status: updated.status.toLowerCase() } });
  } catch (error) {
    next(error);
  }
});

router.post('/parent-links/:id/reject', async (req, res, next) => {
  try {
    const linkId = String(req.params.id);
    const existing = await prisma.parentStudentLink.findUnique({ where: { id: linkId } });
    if (!existing) {
      throw new HttpError(404, 'LINK_NOT_FOUND', 'Parent-student link request not found.');
    }

    const updated = await prisma.parentStudentLink.update({
      where: { id: linkId },
      data: {
        status: LinkStatus.REVOKED,
        approvedAt: new Date(),
        approvedBy: req.authUser!.id,
      },
    });

    await notifyUser({
      userId: existing.parentId,
      type: NotificationType.MESSAGE,
      title: 'Child link declined',
      message: 'Your parent-child linking request was declined. Please contact the school administrator.',
      entityType: 'parent_student_link',
      entityId: updated.id,
    });

    await writeAuditLog({
      actorId: req.authUser!.id,
      action: 'admin.parent_link.reject',
      entityType: 'parent_student_link',
      entityId: updated.id,
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(200).json({ link: { ...updated, status: updated.status.toLowerCase() } });
  } catch (error) {
    next(error);
  }
});

// POST /api/admin/teacher-applications/:id/decide — Approve or reject a teacher application
router.post('/teacher-applications/:id/decide', async (req, res, next) => {
  try {
    const applicationId = String(req.params.id);
    const { decision, decisionNote } = z.object({
      decision: z.enum(['approve', 'reject']),
      decisionNote: z.string().trim().max(1000).optional().nullable(),
    }).parse(req.body);

    const application = await prisma.teacherApplication.findUnique({
      where: { id: applicationId },
      include: { user: true },
    });

    if (!application) {
      throw new HttpError(404, 'APPLICATION_NOT_FOUND', 'Teacher application not found.');
    }

    if (application.status !== ApprovalStatus.PENDING) {
      throw new HttpError(400, 'APPLICATION_ALREADY_DECIDED', 'This application has already been decided.');
    }

    if (application.user.role !== UserRole.TEACHER) {
      throw new HttpError(400, 'INVALID_APPLICANT_ROLE', 'Only teacher accounts can receive an application decision.');
    }

    const status = decision === 'approve' ? ApprovalStatus.APPROVED : ApprovalStatus.REJECTED;
    const decidedAt = new Date();

    const updated = await prisma.teacherApplication.update({
      where: { id: applicationId },
      data: {
        status,
        decidedAt,
        decidedBy: req.authUser!.id,
        decisionNote: decisionNote ?? null,
      },
    });

    await notifyUser({
      userId: application.userId,
      type: NotificationType.MESSAGE,
      title: decision === 'approve' ? 'Teacher application approved' : 'Teacher application decision',
      message: decision === 'approve'
        ? 'Congratulations! Your teacher application has been approved. You can now access the Teacher Portal.'
        : `Your teacher application was not approved. ${decisionNote || 'Please contact support for more details.'}`,
      entityType: 'teacher_application',
      entityId: updated.id,
    });

    await writeAuditLog({
      actorId: req.authUser!.id,
      action: `admin.teacher_application.${decision}`,
      entityType: 'teacher_application',
      entityId: updated.id,
      metadata: { decisionNote },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(200).json({
      application: {
        ...updated,
        status: updated.status.toLowerCase(),
        name: application.user.fullName,
        email: application.user.email,
      },
      user: {
        id: application.user.id,
        fullName: application.user.fullName,
        email: application.user.email,
        role: application.user.role.toLowerCase(),
        isActive: application.user.isActive,
      },
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/admin/users/:id — Update a user (admin only)
router.patch('/users/:id', async (req, res, next) => {
  try {
    const userId = String(req.params.id);
    const { name, email, isActive } = z.object({
      name: z.string().trim().min(2).max(120).optional(),
      email: z.string().email().transform((v) => v.trim().toLowerCase()).optional(),
      isActive: z.boolean().optional(),
    }).parse(req.body);

    const existing = await prisma.user.findUnique({ where: { id: userId } });
    if (!existing) {
      throw new HttpError(404, 'USER_NOT_FOUND', 'User not found.');
    }

    if (isActive === false && existing.id === req.authUser!.id) {
      throw new HttpError(400, 'CANNOT_DISABLE_SELF', 'You cannot disable your own administrator account.');
    }

    if (isActive === false && existing.isActive && existing.role === UserRole.ADMIN) {
      const otherActiveAdmins = await prisma.user.count({
        where: { role: UserRole.ADMIN, isActive: true, id: { not: existing.id } },
      });
      if (otherActiveAdmins === 0) {
        throw new HttpError(400, 'LAST_ADMIN', 'At least one active administrator account must remain.');
      }
    }

    if (email && email !== existing.email) {
      const duplicate = await prisma.user.findUnique({ where: { email }, select: { id: true } });
      if (duplicate) {
        throw new HttpError(409, 'EMAIL_IN_USE', 'An account with this email address already exists.');
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: userId },
        data: {
          ...(name !== undefined ? { fullName: name } : {}),
          ...(email !== undefined && email !== existing.email
            ? { email, emailVerifiedAt: null }
            : {}),
          ...(isActive !== undefined ? { isActive } : {}),
        },
        select: adminUserSelect,
      });

      if (isActive === false) {
        await tx.session.updateMany({
          where: { userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      return user;
    });

    await writeAuditLog({
      actorId: req.authUser!.id,
      action: 'admin.user.update',
      entityType: 'user',
      entityId: userId,
      metadata: { fields: Object.keys(req.body) },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(200).json({ user: serializeAdminUser(updated) });
  } catch (error) {
    next(error);
  }
});

// POST /api/admin/create-admin — Create a new administrator account
router.post('/create-admin', async (req, res, next) => {
  try {
    const { name, email, password } = z.object({
      name: z.string().trim().min(2).max(120),
      email: z.string().email().transform((v) => v.trim().toLowerCase()),
      password: z.string().min(8).max(200),
    }).parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) {
      throw new HttpError(409, 'EMAIL_IN_USE', 'An account with this email address already exists.');
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        role: UserRole.ADMIN,
        fullName: name,
        isActive: true,
        isDemo: false,
      },
      select: {
        id: true, email: true, fullName: true, role: true, isActive: true, createdAt: true,
      },
    });

    await writeAuditLog({
      actorId: req.authUser!.id,
      action: 'admin.create_admin',
      entityType: 'user',
      entityId: user.id,
      metadata: { email: user.email, role: user.role },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(201).json({ user });
  } catch (error) {
    next(error);
  }
});

const ADMIN_NOTE_STATUS_MAP: Record<string, NoteStatus> = {
  draft: NoteStatus.DRAFT,
  published: NoteStatus.PUBLISHED,
};

router.get('/notes', async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1);
    const pageSize = Math.min(
      50,
      Math.max(1, Number.parseInt(String(req.query.pageSize ?? '20'), 10) || 20),
    );
    const status = typeof req.query.status === 'string' ? req.query.status.toLowerCase() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const classId =
      typeof req.query.classId === 'string' && req.query.classId.trim()
        ? req.query.classId.trim()
        : undefined;
    const subjectId =
      typeof req.query.subjectId === 'string' && req.query.subjectId.trim()
        ? req.query.subjectId.trim()
        : undefined;

    const where: Prisma.TeacherNoteWhereInput = {
      ...(ADMIN_NOTE_STATUS_MAP[status] ? { status: ADMIN_NOTE_STATUS_MAP[status] } : {}),
      ...(classId ? { classId } : {}),
      ...(subjectId ? { subjectId } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { content: { contains: search, mode: 'insensitive' } },
              { teacher: { fullName: { contains: search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [
      notes,
      total,
      statusCounts,
      deliveries,
      readDeliveries,
      notificationsSent,
      unreadNotifications,
    ] = await Promise.all([
      prisma.teacherNote.findMany({
        where,
        include: {
          teacher: { select: { id: true, fullName: true, email: true } },
          class: { select: { id: true, name: true } },
          subject: { select: { id: true, name: true } },
          targetStudent: { select: { id: true, fullName: true, email: true } },
          recipients: { select: { readAt: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.teacherNote.count({ where }),
      prisma.teacherNote.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      prisma.teacherNoteRecipient.count(),
      prisma.teacherNoteRecipient.count({ where: { readAt: { not: null } } }),
      prisma.notification.count({ where: { entityType: 'teacher_note' } }),
      prisma.notification.count({ where: { entityType: 'teacher_note', readAt: null } }),
    ]);

    const counts = new Map(statusCounts.map((item) => [item.status, item._count._all]));
    const published = counts.get(NoteStatus.PUBLISHED) ?? 0;
    const drafts = counts.get(NoteStatus.DRAFT) ?? 0;

    res.status(200).json({
      notes: notes.map((note) => ({
        id: note.id,
        title: note.title,
        contentPreview: note.content.length > 200 ? `${note.content.slice(0, 200)}…` : note.content,
        status: note.status.toLowerCase(),
        audienceType: note.audienceType.toLowerCase(),
        teacherId: note.teacher.id,
        teacherName: note.teacher.fullName,
        teacherEmail: note.teacher.email,
        classId: note.classId,
        className: note.class.name,
        subjectId: note.subjectId,
        subjectName: note.subject.name,
        studentId: note.targetStudent?.id ?? null,
        studentName: note.targetStudent?.fullName ?? null,
        publishedAt: note.publishedAt,
        createdAt: note.createdAt,
        updatedAt: note.updatedAt,
        recipientCount: note.recipients.length,
        readCount: note.recipients.filter((recipient) => recipient.readAt !== null).length,
      })),
      summary: {
        totalNotes: published + drafts,
        published,
        drafts,
        deliveries,
        readDeliveries,
        unreadDeliveries: deliveries - readDeliveries,
        notificationsSent,
        unreadNotifications,
        readRate: deliveries > 0 ? Math.round((readDeliveries / deliveries) * 100) : 0,
      },
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/notes/:id', async (req, res, next) => {
  try {
    const note = await prisma.teacherNote.findUnique({
      where: { id: req.params.id },
      include: {
        teacher: { select: { id: true, fullName: true, email: true } },
        class: { select: { id: true, name: true } },
        subject: { select: { id: true, name: true } },
        targetStudent: { select: { id: true, fullName: true, email: true } },
        recipients: {
          include: {
            student: { select: { id: true, fullName: true, email: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!note) {
      throw new HttpError(404, 'NOTE_NOT_FOUND', 'Note not found.');
    }

    const notifications = await prisma.notification.findMany({
      where: { entityType: 'teacher_note', entityId: note.id },
      select: { id: true, userId: true, title: true, readAt: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });

    res.status(200).json({
      note: {
        id: note.id,
        title: note.title,
        content: note.content,
        status: note.status.toLowerCase(),
        audienceType: note.audienceType.toLowerCase(),
        teacherName: note.teacher.fullName,
        teacherEmail: note.teacher.email,
        className: note.class.name,
        subjectName: note.subject.name,
        studentName: note.targetStudent?.fullName ?? null,
        publishedAt: note.publishedAt,
        createdAt: note.createdAt,
        updatedAt: note.updatedAt,
        recipientCount: note.recipients.length,
        readCount: note.recipients.filter((recipient) => recipient.readAt !== null).length,
        recipients: note.recipients.map((recipient) => ({
          studentId: recipient.studentId,
          studentName: recipient.student.fullName,
          studentEmail: recipient.student.email,
          readAt: recipient.readAt,
        })),
      },
      notifications: notifications.map((notification) => ({
        id: notification.id,
        userId: notification.userId,
        title: notification.title,
        readAt: notification.readAt,
        createdAt: notification.createdAt,
      })),
    });
  } catch (error) {
    next(error);
  }
});

export default router;
