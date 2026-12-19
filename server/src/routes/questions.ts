import { QuestionType, Difficulty } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import { requireAuth, requireCsrf, requireRole } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import { writeAuditLog } from '../lib/access.js';

const router = Router();

const questionSchema = z.object({
  classId: z.string().trim().min(1),
  subjectId: z.string().trim().min(1),
  topicId: z.string().trim().min(1),
  type: z.nativeEnum(QuestionType),
  prompt: z.string().trim().min(1).max(2000),
  options: z.array(z.string().trim().min(1).max(500)).min(2).max(6),
  correctAnswer: z.string().trim().min(1).max(500),
  explanation: z.string().trim().max(2000).optional().nullable(),
  difficulty: z.nativeEnum(Difficulty).default(Difficulty.BEGINNER),
  isPublished: z.boolean().default(false),
});

router.use(requireAuth, requireRole('ADMIN', 'TEACHER'));

// GET /api/questions — List questions with filters
router.get('/', async (req, res, next) => {
  try {
    const classId = typeof req.query.classId === 'string' ? req.query.classId : undefined;
    const subjectId = typeof req.query.subjectId === 'string' ? req.query.subjectId : undefined;
    const topicId = typeof req.query.topicId === 'string' ? req.query.topicId : undefined;
    const type = typeof req.query.type === 'string' ? req.query.type : undefined;
    const difficulty = typeof req.query.difficulty === 'string' ? req.query.difficulty : undefined;
    const isPublished = typeof req.query.isPublished === 'string' ? req.query.isPublished === 'true' : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : undefined;

    const where: any = {};
    if (classId) where.classId = classId;
    if (subjectId) where.subjectId = subjectId;
    if (topicId) where.topicId = topicId;
    if (type) where.type = type;
    if (difficulty) where.difficulty = difficulty;
    if (isPublished !== undefined) where.isPublished = isPublished;
    if (search) {
      where.OR = [
        { prompt: { contains: search, mode: 'insensitive' } },
        { explanation: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (req.authUser!.role === 'TEACHER') {
      const assignments = await prisma.teacherClassAssignment.findMany({
        where: { teacherId: req.authUser!.id },
        select: { classId: true, subjectId: true },
      });
      if (assignments.length > 0) {
        where.OR = assignments.map((a) => ({
          classId: a.classId,
          subjectId: a.subjectId,
        }));
      } else {
        where.classId = '';
      }
    }

    const questions = await prisma.question.findMany({
      where,
      include: {
        class: { select: { id: true, name: true } },
        subject: { select: { id: true, name: true } },
        topic: { select: { id: true, title: true } },
        createdByUser: { select: { id: true, fullName: true } },
      },
      orderBy: [{ createdAt: 'desc' }],
    });

    const safeQuestions = questions.map((q) => {
      const { correctAnswer, ...safe } = q;
      return safe;
    });

    res.status(200).json({ questions: safeQuestions });
  } catch (error) {
    next(error);
  }
});

// GET /api/questions/:id — Get a single question
router.get('/:id', async (req, res, next) => {
  try {
    const question = await prisma.question.findUnique({
      where: { id: String(req.params.id) },
      include: {
        class: true,
        subject: true,
        topic: true,
        createdByUser: { select: { id: true, fullName: true } },
      },
    });
    if (!question) {
      throw new HttpError(404, 'QUESTION_NOT_FOUND', 'Question not found.');
    }

    if (req.authUser!.role === 'TEACHER') {
      const assignment = await prisma.teacherClassAssignment.findUnique({
        where: {
          teacherId_classId_subjectId: {
            teacherId: req.authUser!.id,
            classId: question.classId,
            subjectId: question.subjectId,
          },
        },
      });
      if (!assignment) {
        throw new HttpError(403, 'CLASS_NOT_ASSIGNED', 'You are not assigned to teach this class and subject.');
      }
    }

    res.status(200).json({ question });
  } catch (error) {
    next(error);
  }
});

// POST /api/questions — Create a question
router.post('/', requireCsrf, async (req, res, next) => {
  try {
    const body = questionSchema.parse(req.body);

    const topic = await prisma.topic.findUnique({
      where: { id: body.topicId },
      include: { class: true, subject: true },
    });
    if (!topic) {
      throw new HttpError(404, 'TOPIC_NOT_FOUND', 'Topic not found.');
    }
    if (topic.classId !== body.classId) {
      throw new HttpError(400, 'TOPIC_CLASS_MISMATCH', 'Topic does not belong to the specified class.');
    }
    if (topic.subjectId !== body.subjectId) {
      throw new HttpError(400, 'TOPIC_SUBJECT_MISMATCH', 'Topic does not belong to the specified subject.');
    }

    if (req.authUser!.role === 'TEACHER') {
      const assignment = await prisma.teacherClassAssignment.findUnique({
        where: {
          teacherId_classId_subjectId: {
            teacherId: req.authUser!.id,
            classId: body.classId,
            subjectId: body.subjectId,
          },
        },
      });
      if (!assignment) {
        throw new HttpError(403, 'CLASS_NOT_ASSIGNED', 'You are not assigned to teach this class and subject.');
      }
    }

    const question = await prisma.question.create({
      data: {
        classId: body.classId,
        subjectId: body.subjectId,
        topicId: body.topicId,
        type: body.type,
        prompt: body.prompt,
        options: body.options,
        correctAnswer: body.correctAnswer,
        explanation: body.explanation ?? null,
        difficulty: body.difficulty,
        isPublished: body.isPublished,
        createdBy: req.authUser!.id,
      },
      include: {
        class: { select: { id: true, name: true } },
        subject: { select: { id: true, name: true } },
        topic: { select: { id: true, title: true } },
      },
    });
    await writeAuditLog({
      actorId: req.authUser!.id,
      action: 'question.create',
      entityType: 'question',
      entityId: question.id,
      metadata: { classId: question.classId, subjectId: question.subjectId, topicId: question.topicId },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    res.status(201).json({ question });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/questions/:id — Update a question
router.patch('/:id', requireCsrf, async (req, res, next) => {
  try {
    const body = questionSchema.partial().parse(req.body);
    const question = await prisma.question.findUnique({ where: { id: String(req.params.id) } });
    if (!question) {
      throw new HttpError(404, 'QUESTION_NOT_FOUND', 'Question not found.');
    }

    if (req.authUser!.role === 'TEACHER') {
      const assignment = await prisma.teacherClassAssignment.findUnique({
        where: {
          teacherId_classId_subjectId: {
            teacherId: req.authUser!.id,
            classId: question.classId,
            subjectId: question.subjectId,
          },
        },
      });
      if (!assignment) {
        throw new HttpError(403, 'CLASS_NOT_ASSIGNED', 'You are not assigned to teach this class and subject.');
      }
    }

    const updateData: any = {};
    if (body.prompt !== undefined) updateData.prompt = body.prompt;
    if (body.options !== undefined) updateData.options = body.options;
    if (body.correctAnswer !== undefined) updateData.correctAnswer = body.correctAnswer;
    if (body.explanation !== undefined) updateData.explanation = body.explanation;
    if (body.difficulty !== undefined) updateData.difficulty = body.difficulty;
    if (body.isPublished !== undefined) updateData.isPublished = body.isPublished;
    if (body.classId !== undefined) updateData.classId = body.classId;
    if (body.subjectId !== undefined) updateData.subjectId = body.subjectId;
    if (body.topicId !== undefined) updateData.topicId = body.topicId;

    const updated = await prisma.question.update({
      where: { id: String(req.params.id) },
      data: updateData,
      include: {
        class: { select: { id: true, name: true } },
        subject: { select: { id: true, name: true } },
        topic: { select: { id: true, title: true } },
      },
    });
    await writeAuditLog({
      actorId: req.authUser!.id,
      action: 'question.update',
      entityType: 'question',
      entityId: updated.id,
      metadata: { fields: Object.keys(body) },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    res.status(200).json({ question: updated });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/questions/:id — Delete a question
router.delete('/:id', requireCsrf, async (req, res, next) => {
  try {
    const question = await prisma.question.findUnique({
      where: { id: String(req.params.id) },
      include: {
        _count: { select: { examQuestions: true, answers: true } },
      },
    });
    if (!question) {
      throw new HttpError(404, 'QUESTION_NOT_FOUND', 'Question not found.');
    }

    if (req.authUser!.role === 'TEACHER') {
      const assignment = await prisma.teacherClassAssignment.findUnique({
        where: {
          teacherId_classId_subjectId: {
            teacherId: req.authUser!.id,
            classId: question.classId,
            subjectId: question.subjectId,
          },
        },
      });
      if (!assignment) {
        throw new HttpError(403, 'CLASS_NOT_ASSIGNED', 'You are not assigned to teach this class and subject.');
      }
    }

    if (question._count.examQuestions > 0) {
      throw new HttpError(409, 'QUESTION_IN_USE', 'Cannot delete a question that is used in examinations.');
    }
    await prisma.question.delete({ where: { id: String(req.params.id) } });
    await writeAuditLog({
      actorId: req.authUser!.id,
      action: 'question.delete',
      entityType: 'question',
      entityId: question.id,
      metadata: { classId: question.classId, subjectId: question.subjectId },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;