import { ApprovalStatus, AttendanceStatus, LinkStatus, NotificationType, UserRole } from '@prisma/client';
import { Router } from 'express';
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

router.get('/overview', async (_req, res, next) => {
  try {
    const [
      students,
      teachers,
      parents,
      pendingTeachers,
      pendingParentLinks,
      examinations,
      assignments,
    ] = await Promise.all([
      prisma.user.count({ where: { role: UserRole.STUDENT, isActive: true } }),
      prisma.user.count({ where: { role: UserRole.TEACHER, isActive: true } }),
      prisma.user.count({ where: { role: UserRole.PARENT, isActive: true } }),
      prisma.teacherApplication.count({ where: { status: ApprovalStatus.PENDING } }),
      prisma.parentStudentLink.count({ where: { status: LinkStatus.PENDING } }),
      prisma.examination.count(),
      prisma.assignment.count(),
    ]);

    res.status(200).json({
      stats: {
        students,
        teachers,
        parents,
        pendingTeachers,
        pendingParentLinks,
        examinations,
        assignments,
      },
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

export default router;
