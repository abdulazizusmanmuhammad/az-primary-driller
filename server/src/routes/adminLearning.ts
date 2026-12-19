import { NotificationType, SessionStatus, SessionType } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import { notifyClassStudentsDeduped, writeAuditLog } from '../lib/access.js';
import { getLiveClassState, serializeSessionWithState } from '../lib/liveClasses.js';
import { requireAuth, requireCsrf, requireRole } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';

const router = Router();
router.use(requireAuth, requireRole('ADMIN'), requireCsrf);

const dateOnlySchema = z
  .union([z.string().trim().min(1), z.date()])
  .refine((value) => !Number.isNaN(new Date(value).getTime()), 'Invalid date');

const sessionInputSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  startDate: dateOnlySchema.optional(),
  endDate: dateOnlySchema.optional(),
  isActive: z.boolean().optional(),
});

const termInputSchema = z.object({
  sessionId: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(120).optional(),
  startDate: dateOnlySchema.optional(),
  endDate: dateOnlySchema.optional(),
  weekCount: z.coerce.number().int().min(1).max(52).optional(),
  isActive: z.boolean().optional(),
});

function parseDate(value: string | Date | undefined) {
  if (value === undefined) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new HttpError(400, 'INVALID_DATE', 'Enter a valid date.');
  return date;
}

function assertStartBeforeEnd(start: Date, end: Date, message: string) {
  if (end < start) throw new HttpError(400, 'INVALID_DATE_RANGE', message);
}

router.get('/academic-sessions', async (_req, res, next) => {
  try {
    const sessions = await prisma.academicSession.findMany({
      include: { terms: { orderBy: { startDate: 'asc' } } },
      orderBy: [{ startDate: 'desc' }],
    });
    res.status(200).json({ sessions });
  } catch (error) {
    next(error);
  }
});

router.post('/academic-sessions', async (req, res, next) => {
  try {
    const body = sessionInputSchema.parse(req.body ?? {});
    if (!body.name || !body.startDate || !body.endDate) {
      throw new HttpError(400, 'VALIDATION_ERROR', 'Session name, start date, and end date are required.');
    }
    const startDate = parseDate(body.startDate)!;
    const endDate = parseDate(body.endDate)!;
    assertStartBeforeEnd(startDate, endDate, 'The session end date must be on or after the start date.');
    const isActive = body.isActive ?? false;

    const session = await prisma.$transaction(async (tx) => {
      if (isActive) {
        await tx.academicSession.updateMany({ where: { isActive: true }, data: { isActive: false } });
      }
      return tx.academicSession.create({
        data: { name: body.name!, startDate, endDate, isActive },
        include: { terms: true },
      });
    });
    await writeAuditLog({
      actorId: req.authUser!.id,
      action: 'academic_session.create',
      entityType: 'academic_session',
      entityId: session.id,
      metadata: { name: session.name },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    res.status(201).json({ session });
  } catch (error) {
    next(error);
  }
});

router.patch('/academic-sessions/:id', async (req, res, next) => {
  try {
    const body = sessionInputSchema.parse(req.body ?? {});
    const existing = await prisma.academicSession.findUnique({
      where: { id: String(req.params.id) },
      include: { terms: true },
    });
    if (!existing) throw new HttpError(404, 'ACADEMIC_SESSION_NOT_FOUND', 'Academic session not found.');

    const startDate = parseDate(body.startDate) ?? existing.startDate;
    const endDate = parseDate(body.endDate) ?? existing.endDate;
    assertStartBeforeEnd(startDate, endDate, 'The session end date must be on or after the start date.');
    for (const term of existing.terms) {
      if (term.startDate < startDate || term.endDate > endDate) {
        throw new HttpError(409, 'SESSION_TERMS_OUTSIDE_RANGE', 'One or more terms fall outside the updated session dates.');
      }
    }

    const session = await prisma.$transaction(async (tx) => {
      if (body.isActive === true) {
        await tx.academicSession.updateMany({ where: { isActive: true, id: { not: existing.id } }, data: { isActive: false } });
      }
      return tx.academicSession.update({
        where: { id: existing.id },
        data: {
          ...(body.name !== undefined ? { name: body.name } : {}),
          ...(body.startDate !== undefined ? { startDate } : {}),
          ...(body.endDate !== undefined ? { endDate } : {}),
          ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
        },
        include: { terms: { orderBy: { startDate: 'asc' } } },
      });
    });
    await writeAuditLog({
      actorId: req.authUser!.id,
      action: 'academic_session.update',
      entityType: 'academic_session',
      entityId: session.id,
      metadata: { fields: Object.keys(req.body ?? {}) },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    res.status(200).json({ session });
  } catch (error) {
    next(error);
  }
});

router.get('/academic-terms', async (_req, res, next) => {
  try {
    const terms = await prisma.academicTerm.findMany({
      include: { session: true },
      orderBy: [{ startDate: 'desc' }],
    });
    res.status(200).json({ terms });
  } catch (error) {
    next(error);
  }
});

router.post('/academic-terms', async (req, res, next) => {
  try {
    const body = termInputSchema.parse(req.body ?? {});
    if (!body.sessionId || !body.name || !body.startDate || !body.endDate) {
      throw new HttpError(400, 'VALIDATION_ERROR', 'Session, term name, start date, and end date are required.');
    }
    const parentSession = await prisma.academicSession.findUnique({ where: { id: body.sessionId } });
    if (!parentSession) throw new HttpError(404, 'ACADEMIC_SESSION_NOT_FOUND', 'Academic session not found.');
    const startDate = parseDate(body.startDate)!;
    const endDate = parseDate(body.endDate)!;
    assertStartBeforeEnd(startDate, endDate, 'The term end date must be on or after the start date.');
    if (startDate < parentSession.startDate || endDate > parentSession.endDate) {
      throw new HttpError(400, 'TERM_OUTSIDE_SESSION', 'Term dates must fall within the selected academic session.');
    }
    const duplicate = await prisma.academicTerm.findFirst({
      where: { sessionId: body.sessionId, name: { equals: body.name, mode: 'insensitive' } },
    });
    if (duplicate) throw new HttpError(409, 'TERM_NAME_EXISTS', 'A term with this name already exists in the session.');
    const isActive = body.isActive ?? false;

    const term = await prisma.$transaction(async (tx) => {
      if (isActive) {
        await tx.academicTerm.updateMany({ where: { isActive: true }, data: { isActive: false } });
        await tx.academicSession.update({ where: { id: body.sessionId! }, data: { isActive: true } });
      }
      return tx.academicTerm.create({
        data: {
          sessionId: body.sessionId!,
          name: body.name!,
          startDate,
          endDate,
          weekCount: body.weekCount ?? 12,
          isActive,
        },
        include: { session: true },
      });
    });
    await writeAuditLog({
      actorId: req.authUser!.id,
      action: 'academic_term.create',
      entityType: 'academic_term',
      entityId: term.id,
      metadata: { name: term.name, sessionId: term.sessionId },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    res.status(201).json({ term });
  } catch (error) {
    next(error);
  }
});

router.patch('/academic-terms/:id', async (req, res, next) => {
  try {
    const body = termInputSchema.parse(req.body ?? {});
    const existing = await prisma.academicTerm.findUnique({ where: { id: String(req.params.id) } });
    if (!existing) throw new HttpError(404, 'ACADEMIC_TERM_NOT_FOUND', 'Academic term not found.');
    const sessionId = body.sessionId ?? existing.sessionId;
    const parentSession = await prisma.academicSession.findUnique({ where: { id: sessionId } });
    if (!parentSession) throw new HttpError(404, 'ACADEMIC_SESSION_NOT_FOUND', 'Academic session not found.');
    const startDate = parseDate(body.startDate) ?? existing.startDate;
    const endDate = parseDate(body.endDate) ?? existing.endDate;
    assertStartBeforeEnd(startDate, endDate, 'The term end date must be on or after the start date.');
    if (startDate < parentSession.startDate || endDate > parentSession.endDate) {
      throw new HttpError(400, 'TERM_OUTSIDE_SESSION', 'Term dates must fall within the selected academic session.');
    }
    const name = body.name ?? existing.name;
    const duplicate = await prisma.academicTerm.findFirst({
      where: { sessionId, name: { equals: name, mode: 'insensitive' }, id: { not: existing.id } },
    });
    if (duplicate) throw new HttpError(409, 'TERM_NAME_EXISTS', 'A term with this name already exists in the session.');

    if (existing.isActive && body.isActive === false) {
      const otherActive = await prisma.academicTerm.findFirst({
        where: { isActive: true, id: { not: existing.id } },
        select: { id: true },
      });
      if (!otherActive) {
        throw new HttpError(409, 'ACTIVE_TERM_REQUIRED', 'At least one active term is required. Activate another term first.');
      }
    }

    const term = await prisma.$transaction(async (tx) => {
      if (body.isActive === true) {
        await tx.academicTerm.updateMany({ where: { isActive: true, id: { not: existing.id } }, data: { isActive: false } });
        await tx.academicSession.update({ where: { id: sessionId }, data: { isActive: true } });
      }
      return tx.academicTerm.update({
        where: { id: existing.id },
        data: {
          ...(body.sessionId !== undefined ? { sessionId } : {}),
          ...(body.name !== undefined ? { name } : {}),
          ...(body.startDate !== undefined ? { startDate } : {}),
          ...(body.endDate !== undefined ? { endDate } : {}),
          ...(body.weekCount !== undefined ? { weekCount: body.weekCount } : {}),
          ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
        },
        include: { session: true },
      });
    });
    await writeAuditLog({
      actorId: req.authUser!.id,
      action: 'academic_term.update',
      entityType: 'academic_term',
      entityId: term.id,
      metadata: { fields: Object.keys(req.body ?? {}) },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    res.status(200).json({ term });
  } catch (error) {
    next(error);
  }
});

router.get('/live-classes', async (req, res, next) => {
  try {
    const classId = typeof req.query.classId === 'string' ? req.query.classId : undefined;
    const subjectId = typeof req.query.subjectId === 'string' ? req.query.subjectId : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status.toLowerCase() : '';
    const from = typeof req.query.from === 'string' ? new Date(req.query.from) : undefined;
    const to = typeof req.query.to === 'string' ? new Date(req.query.to) : undefined;
    const statusMap: Record<string, SessionStatus> = {
      scheduled: SessionStatus.SCHEDULED,
      cancelled: SessionStatus.CANCELLED,
      completed: SessionStatus.COMPLETED,
    };

    const sessions = await prisma.classSession.findMany({
      where: {
        type: SessionType.ONLINE,
        ...(classId ? { classId } : {}),
        ...(subjectId ? { subjectId } : {}),
        ...(statusMap[status] ? { status: statusMap[status] } : {}),
        ...(from || to
          ? {
              startsAt: {
                ...(from ? { gte: from } : {}),
                ...(to ? { lte: to } : {}),
              },
            }
          : {}),
      },
      include: {
        class: { select: { id: true, name: true } },
        subject: { select: { id: true, name: true } },
        teacher: { select: { id: true, fullName: true } },
        topic: { select: { id: true, title: true } },
        _count: { select: { attendance: true } },
      },
      orderBy: [{ startsAt: 'desc' }],
      take: 200,
    });

    res.status(200).json({
      sessions: sessions.map((session) => serializeSessionWithState(session)),
    });
  } catch (error) {
    next(error);
  }
});

router.post('/live-classes/:id/cancel', async (req, res, next) => {
  try {
    const existing = await prisma.classSession.findUnique({
      where: { id: String(req.params.id) },
      include: { subject: { select: { name: true } } },
    });
    if (!existing) throw new HttpError(404, 'SESSION_NOT_FOUND', 'Class session not found.');
    if (existing.type !== SessionType.ONLINE) {
      throw new HttpError(400, 'NOT_ONLINE_SESSION', 'Only live online classes can be cancelled from this screen.');
    }
    if (existing.status === SessionStatus.CANCELLED) {
      const cancelled = await prisma.classSession.findUnique({ where: { id: existing.id } });
      res.status(200).json({ session: serializeSessionWithState(cancelled!) });
      return;
    }
    if (existing.status === SessionStatus.COMPLETED || existing.endsAt < new Date()) {
      throw new HttpError(409, 'CLASS_ALREADY_ENDED', 'This class has already ended and cannot be cancelled.');
    }

    const session = await prisma.classSession.update({
      where: { id: existing.id },
      data: { status: SessionStatus.CANCELLED },
    });
    await notifyClassStudentsDeduped({
      classId: session.classId,
      type: NotificationType.CANCELLATION,
      title: 'Live class cancelled',
      message: `${existing.subject.name}: ${session.title}`,
      entityType: 'class_session',
      entityId: session.id,
    });
    await writeAuditLog({
      actorId: req.authUser!.id,
      action: 'live_class.cancel',
      entityType: 'class_session',
      entityId: session.id,
      metadata: { title: session.title },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    res.status(200).json({ session: serializeSessionWithState(session) });
  } catch (error) {
    next(error);
  }
});

export default router;
