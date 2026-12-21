import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import { requireAuth, requireCsrf, requireRole } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import { writeAuditLog } from '../lib/access.js';

const router = Router();

const subjectSchema = z.object({
  name: z.string().trim().min(1).max(100),
  shortDesc: z.string().trim().max(300).optional().nullable(),
  color: z.string().trim().max(20).optional().nullable(),
  bg: z.string().trim().max(20).optional().nullable(),
  iconName: z.string().trim().max(50).optional().nullable(),
  sortOrder: z.coerce.number().int().min(0).default(0),
});

router.use(requireAuth);

// GET /api/subjects — List all subjects
router.get('/', async (_req, res, next) => {
  try {
    const subjects = await prisma.subject.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        _count: { select: { topics: true, questions: true, examinations: true, assignments: true } },
      },
    });
    res.status(200).json({ subjects });
  } catch (error) {
    next(error);
  }
});

// GET /api/subjects/:id — Get a single subject
router.get('/:id', async (req, res, next) => {
  try {
    const subject = await prisma.subject.findUnique({
      where: { id: String(req.params.id) },
      include: {
        topics: { orderBy: { sortOrder: 'asc' } },
        examinations: true,
        assignments: true,
      },
    });
    if (!subject) {
      throw new HttpError(404, 'SUBJECT_NOT_FOUND', 'Subject not found.');
    }
    res.status(200).json({ subject });
  } catch (error) {
    next(error);
  }
});

// POST /api/subjects — Create a subject
router.post('/', requireRole('ADMIN'), requireCsrf, async (req, res, next) => {
  try {
    const body = subjectSchema.parse(req.body);
    const existing = await prisma.subject.findFirst({ where: { name: body.name } });
    if (existing) {
      throw new HttpError(409, 'SUBJECT_EXISTS', 'A subject with this name already exists.');
    }
    const subject = await prisma.subject.create({
      data: {
        id: randomUUID(),
        name: body.name,
        shortDesc: body.shortDesc ?? null,
        color: body.color ?? null,
        bg: body.bg ?? null,
        iconName: body.iconName ?? null,
        sortOrder: body.sortOrder,
      },
    });
    await writeAuditLog({
      actorId: req.authUser!.id,
      action: 'subject.create',
      entityType: 'subject',
      entityId: subject.id,
      metadata: { name: subject.name },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    res.status(201).json({ subject });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/subjects/:id — Update a subject
router.patch('/:id', requireRole('ADMIN'), requireCsrf, async (req, res, next) => {
  try {
    const body = subjectSchema.partial().parse(req.body);
    const subject = await prisma.subject.findUnique({ where: { id: String(req.params.id) } });
    if (!subject) {
      throw new HttpError(404, 'SUBJECT_NOT_FOUND', 'Subject not found.');
    }
    const updated = await prisma.subject.update({
      where: { id: String(req.params.id) },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.shortDesc !== undefined ? { shortDesc: body.shortDesc } : {}),
        ...(body.color !== undefined ? { color: body.color } : {}),
        ...(body.bg !== undefined ? { bg: body.bg } : {}),
        ...(body.iconName !== undefined ? { iconName: body.iconName } : {}),
        ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
      },
    });
    await writeAuditLog({
      actorId: req.authUser!.id,
      action: 'subject.update',
      entityType: 'subject',
      entityId: updated.id,
      metadata: { fields: Object.keys(body) },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    res.status(200).json({ subject: updated });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/subjects/:id — Delete a subject
router.delete('/:id', requireRole('ADMIN'), requireCsrf, async (req, res, next) => {
  try {
    const subject = await prisma.subject.findUnique({
      where: { id: String(req.params.id) },
      include: {
        _count: { select: { topics: true, questions: true, examinations: true, assignments: true } },
      },
    });
    if (!subject) {
      throw new HttpError(404, 'SUBJECT_NOT_FOUND', 'Subject not found.');
    }
    if (subject._count.topics > 0 || subject._count.questions > 0 || subject._count.examinations > 0 || subject._count.assignments > 0) {
      throw new HttpError(409, 'SUBJECT_IN_USE', 'Cannot delete a subject that has topics, questions, examinations, or assignments.');
    }
    await prisma.subject.delete({ where: { id: String(req.params.id) } });
    await writeAuditLog({
      actorId: req.authUser!.id,
      action: 'subject.delete',
      entityType: 'subject',
      entityId: subject.id,
      metadata: { name: subject.name },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;