import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import { requireAuth, requireCsrf, requireRole } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import { writeAuditLog } from '../lib/access.js';

const router = Router();

const classSchema = z.object({
  name: z.string().trim().min(1).max(100),
  ageRange: z.string().trim().max(50).optional().nullable(),
  focus: z.string().trim().max(200).optional().nullable(),
  sortOrder: z.coerce.number().int().min(0).default(0),
});

router.use(requireAuth);

// GET /api/classes — List all classes
router.get('/', async (_req, res, next) => {
  try {
    const classes = await prisma.class.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        _count: { select: { studentProfiles: true, topics: true, examinations: true, assignments: true } },
      },
    });
    res.status(200).json({ classes });
  } catch (error) {
    next(error);
  }
});

// GET /api/classes/:id — Get a single class
router.get('/:id', async (req, res, next) => {
  try {
    const classRecord = await prisma.class.findUnique({
      where: { id: String(req.params.id) },
      include: {
        studentProfiles: {
          select: { id: true, classId: true, schoolName: true, user: { select: { id: true, fullName: true } } },
        },
        topics: { include: { subject: true }, orderBy: { sortOrder: 'asc' } },
        examinations: true,
        assignments: true,
        schedules: { include: { subject: true, teacher: { select: { id: true, fullName: true } } } },
      },
    });
    if (!classRecord) {
      throw new HttpError(404, 'CLASS_NOT_FOUND', 'Class not found.');
    }
    res.status(200).json({ class: classRecord });
  } catch (error) {
    next(error);
  }
});

// POST /api/classes — Create a class
router.post('/', requireRole('ADMIN'), requireCsrf, async (req, res, next) => {
  try {
    const body = classSchema.parse(req.body);
    const existing = await prisma.class.findFirst({ where: { name: body.name } });
    if (existing) {
      throw new HttpError(409, 'CLASS_EXISTS', 'A class with this name already exists.');
    }
    const classRecord = await prisma.class.create({
      data: {
        id: randomUUID(),
        name: body.name,
        ageRange: body.ageRange ?? null,
        focus: body.focus ?? null,
        sortOrder: body.sortOrder,
      },
    });
    await writeAuditLog({
      actorId: req.authUser!.id,
      action: 'class.create',
      entityType: 'class',
      entityId: classRecord.id,
      metadata: { name: classRecord.name },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    res.status(201).json({ class: classRecord });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/classes/:id — Update a class
router.patch('/:id', requireRole('ADMIN'), requireCsrf, async (req, res, next) => {
  try {
    const body = classSchema.partial().parse(req.body);
    const classRecord = await prisma.class.findUnique({ where: { id: String(req.params.id) } });
    if (!classRecord) {
      throw new HttpError(404, 'CLASS_NOT_FOUND', 'Class not found.');
    }
    const updated = await prisma.class.update({
      where: { id: String(req.params.id) },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.ageRange !== undefined ? { ageRange: body.ageRange } : {}),
        ...(body.focus !== undefined ? { focus: body.focus } : {}),
        ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
      },
    });
    await writeAuditLog({
      actorId: req.authUser!.id,
      action: 'class.update',
      entityType: 'class',
      entityId: updated.id,
      metadata: { fields: Object.keys(body) },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    res.status(200).json({ class: updated });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/classes/:id — Delete a class
router.delete('/:id', requireRole('ADMIN'), requireCsrf, async (req, res, next) => {
  try {
    const classRecord = await prisma.class.findUnique({
      where: { id: String(req.params.id) },
      include: {
        _count: { select: { studentProfiles: true, examinations: true, assignments: true } },
      },
    });
    if (!classRecord) {
      throw new HttpError(404, 'CLASS_NOT_FOUND', 'Class not found.');
    }
    if (classRecord._count.studentProfiles > 0 || classRecord._count.examinations > 0 || classRecord._count.assignments > 0) {
      throw new HttpError(409, 'CLASS_IN_USE', 'Cannot delete a class that has students, examinations, or assignments.');
    }
    await prisma.class.delete({ where: { id: String(req.params.id) } });
    await writeAuditLog({
      actorId: req.authUser!.id,
      action: 'class.delete',
      entityType: 'class',
      entityId: classRecord.id,
      metadata: { name: classRecord.name },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;