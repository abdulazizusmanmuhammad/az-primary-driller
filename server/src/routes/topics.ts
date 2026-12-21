import { randomUUID } from 'node:crypto';
import { Difficulty, Prisma } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import { requireAuth, requireCsrf, requireRole } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import { writeAuditLog } from '../lib/access.js';

const router = Router();

const topicSchema = z.object({
  classId: z.string().trim().min(1),
  subjectId: z.string().trim().min(1),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(1000).optional().nullable(),
  difficulty: z.nativeEnum(Difficulty).default(Difficulty.BEGINNER),
  estimatedMinutes: z.coerce.number().int().min(1).max(480).optional().nullable(),
  learningObjective: z.string().trim().max(1000).optional().nullable(),
  sortOrder: z.coerce.number().int().min(0).default(0),
});

router.use(requireAuth);

// GET /api/topics — List topics with optional filters
router.get('/', async (req, res, next) => {
  try {
    const classId = typeof req.query.classId === 'string' ? req.query.classId : undefined;
    const subjectId = typeof req.query.subjectId === 'string' ? req.query.subjectId : undefined;

    const topics = await prisma.topic.findMany({
      where: {
        ...(classId ? { classId } : {}),
        ...(subjectId ? { subjectId } : {}),
      },
      include: {
        class: { select: { id: true, name: true } },
        subject: { select: { id: true, name: true } },
        _count: { select: { questions: true, assignments: true } },
      },
      orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
    });
    res.status(200).json({ topics });
  } catch (error) {
    next(error);
  }
});

// GET /api/topics/:id — Get a single topic
router.get('/:id', async (req, res, next) => {
  try {
    const topic = await prisma.topic.findUnique({
      where: { id: String(req.params.id) },
      include: {
        class: true,
        subject: true,
        questions: { where: { isPublished: true }, select: { id: true, type: true, difficulty: true, prompt: true } },
      },
    });
    if (!topic) {
      throw new HttpError(404, 'TOPIC_NOT_FOUND', 'Topic not found.');
    }
    res.status(200).json({ topic });
  } catch (error) {
    next(error);
  }
});

// POST /api/topics — Create a topic
router.post('/', requireRole('ADMIN'), requireCsrf, async (req, res, next) => {
  try {
    const body = topicSchema.parse(req.body);

    const [classRecord, subject] = await Promise.all([
      prisma.class.findUnique({ where: { id: body.classId }, select: { id: true } }),
      prisma.subject.findUnique({ where: { id: body.subjectId }, select: { id: true } }),
    ]);
    if (!classRecord) {
      throw new HttpError(400, 'INVALID_CLASS', 'The specified class does not exist.');
    }
    if (!subject) {
      throw new HttpError(400, 'INVALID_SUBJECT', 'The specified subject does not exist.');
    }

    const lastTopic = await prisma.topic.findFirst({
      where: { classId: body.classId, subjectId: body.subjectId },
      orderBy: { sortOrder: 'desc' },
      select: { sortOrder: true },
    });
    const sortOrder = body.sortOrder ?? (lastTopic ? lastTopic.sortOrder + 1 : 1);

    const topic = await prisma.topic.create({
      data: {
        id: randomUUID(),
        classId: body.classId,
        subjectId: body.subjectId,
        title: body.title,
        description: body.description ?? null,
        difficulty: body.difficulty,
        estimatedMinutes: body.estimatedMinutes ?? null,
        learningObjective: body.learningObjective ?? null,
        sortOrder,
      },
      include: { class: true, subject: true },
    });
    await writeAuditLog({
      actorId: req.authUser!.id,
      action: 'topic.create',
      entityType: 'topic',
      entityId: topic.id,
      metadata: { title: topic.title, classId: topic.classId, subjectId: topic.subjectId },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    res.status(201).json({ topic });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/topics/:id — Update a topic
router.patch('/:id', requireRole('ADMIN'), requireCsrf, async (req, res, next) => {
  try {
    const body = topicSchema.partial().parse(req.body);
    const topic = await prisma.topic.findUnique({ where: { id: String(req.params.id) } });
    if (!topic) {
      throw new HttpError(404, 'TOPIC_NOT_FOUND', 'Topic not found.');
    }

    if (body.classId !== undefined) {
      const classRecord = await prisma.class.findUnique({
        where: { id: body.classId },
        select: { id: true },
      });
      if (!classRecord) {
        throw new HttpError(400, 'INVALID_CLASS', 'The specified class does not exist.');
      }
    }
    if (body.subjectId !== undefined) {
      const subject = await prisma.subject.findUnique({
        where: { id: body.subjectId },
        select: { id: true },
      });
      if (!subject) {
        throw new HttpError(400, 'INVALID_SUBJECT', 'The specified subject does not exist.');
      }
    }

    const updated = await prisma.topic.update({
      where: { id: String(req.params.id) },
      data: {
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.difficulty !== undefined ? { difficulty: body.difficulty } : {}),
        ...(body.estimatedMinutes !== undefined ? { estimatedMinutes: body.estimatedMinutes } : {}),
        ...(body.learningObjective !== undefined ? { learningObjective: body.learningObjective } : {}),
        ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
        ...(body.classId !== undefined ? { classId: body.classId } : {}),
        ...(body.subjectId !== undefined ? { subjectId: body.subjectId } : {}),
      },
      include: { class: true, subject: true },
    });
    await writeAuditLog({
      actorId: req.authUser!.id,
      action: 'topic.update',
      entityType: 'topic',
      entityId: updated.id,
      metadata: { fields: Object.keys(body) },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    res.status(200).json({ topic: updated });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/topics/:id — Delete a topic
router.delete('/:id', requireRole('ADMIN'), requireCsrf, async (req, res, next) => {
  try {
    const topic = await prisma.topic.findUnique({
      where: { id: String(req.params.id) },
      include: {
        _count: { select: { questions: true, assignments: true, examinationTopics: true } },
      },
    });
    if (!topic) {
      throw new HttpError(404, 'TOPIC_NOT_FOUND', 'Topic not found.');
    }
    if (topic._count.questions > 0 || topic._count.assignments > 0 || topic._count.examinationTopics > 0) {
      throw new HttpError(409, 'TOPIC_IN_USE', 'Cannot delete a topic that has questions, assignments, or examination associations.');
    }
    await prisma.topic.delete({ where: { id: String(req.params.id) } });
    await writeAuditLog({
      actorId: req.authUser!.id,
      action: 'topic.delete',
      entityType: 'topic',
      entityId: topic.id,
      metadata: { title: topic.title },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;