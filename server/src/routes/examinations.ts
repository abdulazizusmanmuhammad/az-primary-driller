import { Prisma } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import { requireAuth, requireCsrf, requireRole } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import { writeAuditLog } from '../lib/access.js';

const router = Router();

const examinationSchema = z.object({
  title: z.string().trim().min(1).max(200),
  classId: z.string().trim().min(1),
  subjectId: z.string().trim().min(1),
  durationMinutes: z.coerce.number().int().min(5).max(480),
  totalMarks: z.coerce.number().min(0).max(10000),
  passingMarks: z.coerce.number().min(0).max(10000),
  questionCount: z.coerce.number().int().min(1).max(200),
  isPublished: z.boolean().default(false),
  questionIds: z.array(z.string().uuid()).min(1).max(200),
});

router.use(requireAuth);

// GET /api/examinations — List examinations
router.get('/', async (req, res, next) => {
  try {
    const classId = typeof req.query.classId === 'string' ? req.query.classId : undefined;
    const subjectId = typeof req.query.subjectId === 'string' ? req.query.subjectId : undefined;
    const isPublished = typeof req.query.isPublished === 'string' ? req.query.isPublished === 'true' : undefined;

    const where: any = {};
    if (classId) where.classId = classId;
    if (subjectId) where.subjectId = subjectId;
    if (isPublished !== undefined) where.isPublished = isPublished;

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
    } else if (req.authUser!.role === 'STUDENT') {
      const profile = await prisma.studentProfile.findUnique({
        where: { userId: req.authUser!.id },
        select: { classId: true },
      });
      if (!profile?.classId) {
        throw new HttpError(403, 'STUDENT_CLASS_REQUIRED', 'Your student class has not been set.');
      }
      where.classId = profile.classId;
      where.isPublished = true;
    }

    const examinations = await prisma.examination.findMany({
      where,
      include: {
        class: { select: { id: true, name: true } },
        subject: { select: { id: true, name: true } },
        createdByUser: { select: { id: true, fullName: true } },
        examQuestions: {
          include: { question: { select: { id: true, prompt: true, type: true, difficulty: true } } },
          orderBy: { sortOrder: 'asc' },
        },
        _count: { select: { attempts: true } },
      },
      orderBy: [{ createdAt: 'desc' }],
    });

    const safeExaminations = examinations.map((exam) => {
      if (req.authUser!.role === 'STUDENT') {
        const { examQuestions, ...safe } = exam;
        return { ...safe, questionCount: examQuestions.length };
      }
      return exam;
    });

    res.status(200).json({ examinations: safeExaminations });
  } catch (error) {
    next(error);
  }
});

// GET /api/examinations/:id — Get examination detail
router.get('/:id', async (req, res, next) => {
  try {
    const examination = await prisma.examination.findUnique({
      where: { id: String(req.params.id) },
      include: {
        class: true,
        subject: true,
        createdByUser: { select: { id: true, fullName: true } },
        examQuestions: {
          include: { question: true },
          orderBy: { sortOrder: 'asc' },
        },
        attempts: req.authUser!.role === 'STUDENT'
          ? { where: { studentId: req.authUser!.id }, orderBy: { startedAt: 'desc' } }
          : { orderBy: { startedAt: 'desc' }, take: 50 },
      },
    });
    if (!examination) {
      throw new HttpError(404, 'EXAMINATION_NOT_FOUND', 'Examination not found.');
    }

    if (req.authUser!.role === 'STUDENT') {
      const profile = await prisma.studentProfile.findUnique({
        where: { userId: req.authUser!.id },
        select: { classId: true },
      });
      if (!profile?.classId || profile.classId !== examination.classId) {
        throw new HttpError(403, 'CLASS_ACCESS_DENIED', 'You are not authorized to view this examination.');
      }
      if (!examination.isPublished) {
        throw new HttpError(403, 'EXAMINATION_NOT_PUBLISHED', 'This examination is not published.');
      }
    } else if (req.authUser!.role === 'TEACHER') {
      const assignment = await prisma.teacherClassAssignment.findUnique({
        where: {
          teacherId_classId_subjectId: {
            teacherId: req.authUser!.id,
            classId: examination.classId,
            subjectId: examination.subjectId,
          },
        },
      });
      if (!assignment) {
        throw new HttpError(403, 'CLASS_NOT_ASSIGNED', 'You are not assigned to teach this class and subject.');
      }
    }

    if (req.authUser!.role === 'STUDENT') {
      const { examQuestions, ...safeExam } = examination;
      const safeQuestions = examQuestions.map((eq) => ({
        ...eq,
        question: {
          ...eq.question,
          correctAnswer: undefined,
          options: eq.question.options,
        },
      }));
      res.status(200).json({ examination: { ...safeExam, examQuestions: safeQuestions } });
    } else {
      res.status(200).json({ examination });
    }
  } catch (error) {
    next(error);
  }
});

// POST /api/examinations — Create an examination (admin or teacher)
router.post('/', requireCsrf, requireRole('ADMIN', 'TEACHER'), async (req, res, next) => {
  try {
    const body = examinationSchema.parse(req.body);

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

    const examination = await prisma.examination.create({
      data: {
        title: body.title,
        classId: body.classId,
        subjectId: body.subjectId,
        durationMinutes: body.durationMinutes,
        totalMarks: new Prisma.Decimal(body.totalMarks),
        passingMarks: new Prisma.Decimal(body.passingMarks),
        questionCount: body.questionCount,
        isPublished: body.isPublished,
        createdBy: req.authUser!.id,
        examQuestions: {
          create: body.questionIds.map((qid, index) => ({
            questionId: qid,
            sortOrder: index,
            marks: new Prisma.Decimal(1),
          })),
        },
      },
      include: {
        class: { select: { id: true, name: true } },
        subject: { select: { id: true, name: true } },
        examQuestions: { include: { question: true }, orderBy: { sortOrder: 'asc' } },
      },
    });

    await writeAuditLog({
      actorId: req.authUser!.id,
      action: 'examination.create',
      entityType: 'examination',
      entityId: examination.id,
      metadata: { classId: examination.classId, subjectId: examination.subjectId },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(201).json({ examination });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/examinations/:id — Update an examination
router.patch('/:id', requireCsrf, async (req, res, next) => {
  try {
    const examinationId = String(req.params.id);
    const body = examinationSchema.partial().parse(req.body);

    const existing = await prisma.examination.findUnique({
      where: { id: examinationId },
    });

    if (!existing) {
      throw new HttpError(404, 'EXAMINATION_NOT_FOUND', 'Examination not found.');
    }

    if (req.authUser!.role === 'TEACHER') {
      const assignment = await prisma.teacherClassAssignment.findUnique({
        where: {
          teacherId_classId_subjectId: {
            teacherId: req.authUser!.id,
            classId: existing.classId,
            subjectId: existing.subjectId,
          },
        },
      });
      if (!assignment) {
        throw new HttpError(403, 'CLASS_NOT_ASSIGNED', 'You are not assigned to teach this class and subject.');
      }
    }

    const updateData: any = {};
    if (body.title !== undefined) updateData.title = body.title;
    if (body.classId !== undefined) updateData.classId = body.classId;
    if (body.subjectId !== undefined) updateData.subjectId = body.subjectId;
    if (body.durationMinutes !== undefined) updateData.durationMinutes = body.durationMinutes;
    if (body.totalMarks !== undefined) updateData.totalMarks = new Prisma.Decimal(body.totalMarks);
    if (body.passingMarks !== undefined) updateData.passingMarks = new Prisma.Decimal(body.passingMarks);
    if (body.questionCount !== undefined) updateData.questionCount = body.questionCount;
    if (body.isPublished !== undefined) updateData.isPublished = body.isPublished;

    const examination = await prisma.examination.update({
      where: { id: examinationId },
      data: updateData,
      include: {
        class: { select: { id: true, name: true } },
        subject: { select: { id: true, name: true } },
        examQuestions: { include: { question: true }, orderBy: { sortOrder: 'asc' } },
      },
    });

    await writeAuditLog({
      actorId: req.authUser!.id,
      action: 'examination.update',
      entityType: 'examination',
      entityId: examination.id,
      metadata: { fields: Object.keys(body) },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(200).json({ examination });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/examinations/:id — Delete an examination
router.delete('/:id', requireCsrf, async (req, res, next) => {
  try {
    const examinationId = String(req.params.id);

    const existing = await prisma.examination.findUnique({
      where: { id: examinationId },
      include: { _count: { select: { attempts: true } } },
    });

    if (!existing) {
      throw new HttpError(404, 'EXAMINATION_NOT_FOUND', 'Examination not found.');
    }

    if (req.authUser!.role === 'TEACHER') {
      const assignment = await prisma.teacherClassAssignment.findUnique({
        where: {
          teacherId_classId_subjectId: {
            teacherId: req.authUser!.id,
            classId: existing.classId,
            subjectId: existing.subjectId,
          },
        },
      });
      if (!assignment) {
        throw new HttpError(403, 'CLASS_NOT_ASSIGNED', 'You are not assigned to teach this class and subject.');
      }
    }

    if (existing._count.attempts > 0) {
      throw new HttpError(409, 'EXAMINATION_HAS_ATTEMPTS', 'Cannot delete an examination that has student attempts.');
    }

    await prisma.examination.delete({ where: { id: examinationId } });

    await writeAuditLog({
      actorId: req.authUser!.id,
      action: 'examination.delete',
      entityType: 'examination',
      entityId: examinationId,
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;
