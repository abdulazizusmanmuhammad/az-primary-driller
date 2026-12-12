import { LinkStatus, NotificationType, UserRole } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import { notifyUser, writeAuditLog } from '../lib/access.js';
import { requireAuth, requireCsrf, requireRole } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';

const router = Router();

router.use(requireAuth, requireRole(UserRole.PARENT), requireCsrf);

const linkRequestSchema = z.object({
  studentEmail: z.string().email().transform((v) => v.trim().toLowerCase()),
});

async function assertActiveParentLink(parentId: string, studentId: string) {
  const link = await prisma.parentStudentLink.findUnique({
    where: { parentId_studentId: { parentId, studentId } },
  });

  if (!link || link.status !== LinkStatus.ACTIVE) {
    throw new HttpError(
      403,
      'CHILD_ACCESS_DENIED',
      'You are not authorized to view records for this student.'
    );
  }

  return link;
}

router.get('/dashboard', async (req, res, next) => {
  try {
    const parentId = req.authUser!.id;

    const [links, notifications] = await Promise.all([
      prisma.parentStudentLink.findMany({
        where: { parentId },
        include: {
          student: {
            select: {
              id: true,
              fullName: true,
              email: true,
              studentProfile: { include: { class: true } },
              studentStats: true,
            },
          },
        },
        orderBy: { requestedAt: 'desc' },
      }),
      prisma.notification.findMany({
        where: { userId: parentId },
        orderBy: { createdAt: 'desc' },
        take: 15,
      }),
    ]);

    const activeChildren = links
      .filter((l) => l.status === LinkStatus.ACTIVE)
      .map((l) => ({
        id: l.student.id,
        fullName: l.student.fullName,
        email: l.student.email,
        classId: l.student.studentProfile?.classId ?? null,
        className: l.student.studentProfile?.class?.name ?? null,
        stats: l.student.studentStats ?? null,
        linkedAt: l.approvedAt,
      }));

    const pendingRequests = links
      .filter((l) => l.status === LinkStatus.PENDING)
      .map((l) => ({
        id: l.id,
        studentId: l.student.id,
        studentName: l.student.fullName,
        studentEmail: l.student.email,
        requestedAt: l.requestedAt,
        status: l.status.toLowerCase(),
      }));

    res.status(200).json({
      linkedChildrenCount: activeChildren.length,
      children: activeChildren,
      pendingRequests,
      notifications,
    });
  } catch (error) {
    next(error);
  }
});

router.get('/children', async (req, res, next) => {
  try {
    const links = await prisma.parentStudentLink.findMany({
      where: { parentId: req.authUser!.id, status: LinkStatus.ACTIVE },
      include: {
        student: {
          select: {
            id: true,
            fullName: true,
            email: true,
            studentProfile: { include: { class: true } },
            studentStats: true,
          },
        },
      },
      orderBy: { approvedAt: 'desc' },
    });

    res.status(200).json({
      children: links.map((l) => ({
        id: l.student.id,
        fullName: l.student.fullName,
        email: l.student.email,
        classId: l.student.studentProfile?.classId ?? null,
        className: l.student.studentProfile?.class?.name ?? null,
        stats: l.student.studentStats ?? null,
      })),
    });
  } catch (error) {
    next(error);
  }
});

router.post('/link-requests', async (req, res, next) => {
  try {
    const { studentEmail } = linkRequestSchema.parse(req.body);
    const parentId = req.authUser!.id;

    const student = await prisma.user.findUnique({
      where: { email: studentEmail },
      select: { id: true, role: true, fullName: true, email: true },
    });

    if (!student || student.role !== UserRole.STUDENT) {
      throw new HttpError(404, 'STUDENT_NOT_FOUND', 'No student account found with that email.');
    }

    const existing = await prisma.parentStudentLink.findUnique({
      where: { parentId_studentId: { parentId, studentId: student.id } },
    });

    if (existing) {
      if (existing.status === LinkStatus.ACTIVE) {
        throw new HttpError(409, 'ALREADY_LINKED', 'This student is already linked to your account.');
      }
      if (existing.status === LinkStatus.PENDING) {
        throw new HttpError(409, 'REQUEST_PENDING', 'A linking request for this student is already pending.');
      }
    }

    const link = existing
      ? await prisma.parentStudentLink.update({
          where: { id: existing.id },
          data: { status: LinkStatus.PENDING, requestedAt: new Date(), approvedAt: null, approvedBy: null },
        })
      : await prisma.parentStudentLink.create({
          data: {
            parentId,
            studentId: student.id,
            status: LinkStatus.PENDING,
          },
        });

    await notifyUser({
      userId: student.id,
      type: NotificationType.MESSAGE,
      title: 'Parent link requested',
      message: `${req.authUser!.fullName} requested to link with your student account (pending admin approval).`,
      entityType: 'parent_student_link',
      entityId: link.id,
    });

    await writeAuditLog({
      actorId: parentId,
      action: 'parent.link_request',
      entityType: 'parent_student_link',
      entityId: link.id,
      metadata: { studentId: student.id },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(201).json({
      request: {
        id: link.id,
        studentId: student.id,
        studentName: student.fullName,
        studentEmail: student.email,
        status: link.status.toLowerCase(),
        requestedAt: link.requestedAt,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/children/:studentId/overview', async (req, res, next) => {
  try {
    const parentId = req.authUser!.id;
    const studentId = String(req.params.studentId);

    await assertActiveParentLink(parentId, studentId);

    const [student, attempts, submissions, attendance, badges, progress] = await Promise.all([
      prisma.user.findUnique({
        where: { id: studentId },
        select: {
          id: true,
          fullName: true,
          email: true,
          studentProfile: { include: { class: true } },
          studentStats: true,
        },
      }),
      prisma.attempt.findMany({
        where: { studentId },
        include: { examination: true },
        orderBy: { startedAt: 'desc' },
        take: 25,
      }),
      prisma.assignmentSubmission.findMany({
        where: { studentId },
        include: { assignment: { include: { subject: true } } },
        orderBy: { updatedAt: 'desc' },
        take: 25,
      }),
      prisma.attendanceRecord.findMany({
        where: { studentId },
        include: { session: { include: { subject: true } } },
        orderBy: { recordedAt: 'desc' },
        take: 50,
      }),
      prisma.studentBadge.findMany({
        where: { studentId },
        include: { badge: true },
        orderBy: { awardedAt: 'desc' },
      }),
      prisma.progress.findMany({
        where: { studentId },
        include: { subject: true },
        orderBy: { updatedAt: 'desc' },
        take: 30,
      }),
    ]);

    if (!student) {
      throw new HttpError(404, 'STUDENT_NOT_FOUND', 'Student not found.');
    }

    const attendanceSummary = {
      present: attendance.filter((a) => a.status === 'PRESENT').length,
      late: attendance.filter((a) => a.status === 'LATE').length,
      absent: attendance.filter((a) => a.status === 'ABSENT').length,
      total: attendance.length,
    };

    res.status(200).json({
      student: {
        id: student.id,
        fullName: student.fullName,
        email: student.email,
        className: student.studentProfile?.class?.name ?? null,
        stats: student.studentStats ?? null,
      },
      attempts: attempts.map((a) => {
        const scored = a.scoredMarks !== null ? Number(a.scoredMarks) : null;
        const total = a.totalMarks !== null ? Number(a.totalMarks) : null;
        const scorePercent =
          scored !== null && total !== null && total > 0 ? Math.round((scored / total) * 100) : null;
        return {
          id: a.id,
          mode: a.mode.toLowerCase(),
          status: a.status.toLowerCase(),
          scorePercent,
          correctCount: scored,
          totalQuestions: total,
          subjectName: null,
          topicTitle: null,
          examTitle: a.examination?.title ?? null,
          startedAt: a.startedAt,
          submittedAt: a.submittedAt,
        };
      }),
      submissions: submissions.map((s) => ({
        id: s.id,
        assignmentTitle: s.assignment.title,
        subjectName: s.assignment.subject.name,
        status: s.status.toLowerCase(),
        grade: s.grade ? Number(s.grade) : null,
        totalMarks: s.assignment.totalMarks ? Number(s.assignment.totalMarks) : null,
        submittedAt: s.submittedAt,
        isLate: s.isLate,
      })),
      attendance: {
        summary: attendanceSummary,
        records: attendance.map((r) => ({
          id: r.id,
          status: r.status.toLowerCase(),
          recordedAt: r.recordedAt,
          subjectName: r.session.subject.name,
          sessionTitle: r.session.title,
        })),
      },
      badges: badges.map((b) => ({
        id: b.badge.id,
        name: b.badge.name,
        description: b.badge.description,
        earnedAt: b.awardedAt,
      })),
      progress: progress.map((p) => ({
        id: `${p.studentId}-${p.subjectId}`,
        subjectName: p.subject.name,
        topicTitle: p.milestoneLabel || 'Overall Mastery',
        masteryPercent: Number(p.masteryPercent),
        questionsAnswered: p.drillsCompleted,
      })),
    });
  } catch (error) {
    next(error);
  }
});

const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(40).optional().nullable(),
});

router.get('/profile', async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.authUser!.id },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        createdAt: true,
        parentLinks: {
          where: { status: LinkStatus.ACTIVE },
          include: {
            student: {
              select: {
                id: true,
                fullName: true,
                studentProfile: { include: { class: true } },
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new HttpError(404, 'USER_NOT_FOUND', 'Parent account not found.');
    }

    res.status(200).json({
      profile: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        createdAt: user.createdAt,
        linkedChildren: user.parentLinks.map((l) => ({
          id: l.student.id,
          fullName: l.student.fullName,
          className: l.student.studentProfile?.class?.name ?? null,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
});

router.patch('/profile', async (req, res, next) => {
  try {
    const { fullName, phone } = profileUpdateSchema.parse(req.body);
    const updated = await prisma.user.update({
      where: { id: req.authUser!.id },
      data: {
        fullName,
        phone: phone || null,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        createdAt: true,
      },
    });

    res.status(200).json({ profile: updated });
  } catch (error) {
    next(error);
  }
});

export default router;
