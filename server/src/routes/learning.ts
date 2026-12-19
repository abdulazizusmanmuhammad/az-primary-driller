import { randomUUID } from 'node:crypto';
import {
  AttemptStatus,
  Difficulty,
  NotificationType,
  Prisma,
  QuestionType,
  SessionStatus,
  SessionType,
} from '@prisma/client';
import { Router, type Request } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import {
  assertTeacherAssigned,
  notifyClassStudentsDeduped,
  writeAuditLog,
} from '../lib/access.js';
import {
  asOptions,
  getAcademicContext,
  getTopicAvailability,
  getTopicProgressSummaries,
  normalizeDifficulty,
  normalizeQuestionType,
  parseSnapshot,
  syncTopicProgress,
} from '../lib/learning.js';
import { notifyTopicRelease } from '../lib/learningNotifications.js';
import { requireApprovedTeacher, requireAuth, requireCsrf, requireRole } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import { prisma as db } from '../db/prisma.js';

type LearningScope = 'teacher' | 'admin';

const dateField = z
  .union([z.string().trim().min(1), z.date()])
  .refine((value) => !Number.isNaN(new Date(value).getTime()), 'Invalid date')
  .nullable()
  .optional();

const topicInputSchema = z.object({
  classId: z.string().trim().min(1).optional(),
  subjectId: z.string().trim().min(1).optional(),
  title: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  difficulty: z.string().trim().optional(),
  estimatedMinutes: z.coerce.number().int().min(1).max(480).nullable().optional(),
  learningObjective: z.string().trim().max(2000).nullable().optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
  weekNumber: z.coerce.number().int().min(1).max(52).nullable().optional(),
  releaseDate: dateField,
  isPublished: z.boolean().optional(),
});

const noteInputSchema = z.object({
  topicId: z.string().trim().min(1).optional(),
  title: z.string().trim().min(2).max(200).optional(),
  content: z.string().trim().min(1).max(30000).optional(),
  examples: z.array(z.string().trim().max(2000)).max(30).nullable().optional(),
  importantPoints: z.array(z.string().trim().max(2000)).max(30).nullable().optional(),
  imageUrl: z.string().trim().url().max(1000).nullable().optional().or(z.literal('').transform(() => null)),
  isPublished: z.boolean().optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
});

const practiceTestInputSchema = z.object({
  topicId: z.string().trim().min(1).optional(),
  title: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().max(3000).nullable().optional(),
  instructions: z.string().trim().max(5000).nullable().optional(),
  durationMinutes: z.coerce.number().int().min(1).max(240).nullable().optional(),
  requiredForMock: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
  questions: z.array(z.unknown()).max(100).optional(),
});

const topicMockInputSchema = z.object({
  topicId: z.string().trim().min(1).optional(),
  title: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().max(3000).nullable().optional(),
  instructions: z.string().trim().max(5000).nullable().optional(),
  durationMinutes: z.coerce.number().int().min(1).max(240).optional(),
  passingScore: z.coerce.number().int().min(0).max(100).optional(),
  isPublished: z.boolean().optional(),
  questions: z.array(z.unknown()).max(100).optional(),
});

const questionInputSchema = z.object({
  type: z.unknown().optional(),
  prompt: z.string().trim().min(1).max(2000).optional(),
  options: z.array(z.unknown()).max(6).optional(),
  correctAnswer: z.unknown().optional(),
  explanation: z.string().trim().max(4000).nullable().optional(),
  difficulty: z.unknown().optional(),
  isPublished: z.boolean().optional(),
});

function serializeQuestion(question: any) {
  return {
    ...question,
    type: String(question.type).toLowerCase(),
    options: asOptions(question.options),
  };
}

function validateQuestionInput(input: any, defaults: { isPublished?: boolean } = {}) {
  const parsed = questionInputSchema.parse(input ?? {});
  const type = normalizeQuestionType(parsed.type ?? 'mcq');
  if (!type) {
    throw new HttpError(400, 'INVALID_QUESTION_TYPE', 'Question type must be MCQ, true/false, or fill blank.');
  }

  const prompt = String(parsed.prompt ?? '').trim();
  if (prompt.length < 2) {
    throw new HttpError(400, 'INVALID_QUESTION_PROMPT', 'Enter a question prompt.');
  }

  let options: string[] = [];
  let correctAnswer = '';

  if (type === QuestionType.MCQ) {
    const rawOptions = Array.isArray(parsed.options) ? parsed.options : [];
    options = rawOptions.map((option) => String(option ?? '').trim());
    if (options.length < 2 || options.length > 6) {
      throw new HttpError(400, 'INVALID_QUESTION_OPTIONS', 'MCQ questions need between 2 and 6 options.');
    }
    if (options.some((option) => !option)) {
      throw new HttpError(400, 'INVALID_QUESTION_OPTIONS', 'Options cannot be empty.');
    }
    const unique = new Set(options.map((option) => option.toLowerCase()));
    if (unique.size !== options.length) {
      throw new HttpError(400, 'DUPLICATE_QUESTION_OPTIONS', 'Options must be unique.');
    }
    const answer = String(parsed.correctAnswer ?? '').trim();
    const matched = options.find((option) => option.toLowerCase() === answer.toLowerCase());
    if (!matched) {
      throw new HttpError(400, 'INVALID_CORRECT_ANSWER', 'Select one of the options as the correct answer.');
    }
    correctAnswer = matched;
  } else if (type === QuestionType.TRUE_FALSE) {
    options = ['True', 'False'];
    const raw = parsed.correctAnswer;
    const normalized = typeof raw === 'boolean' ? String(raw) : String(raw ?? '').trim().toLowerCase();
    if (!['true', 'false'].includes(normalized)) {
      throw new HttpError(400, 'INVALID_CORRECT_ANSWER', 'True/false questions need True or False as the correct answer.');
    }
    correctAnswer = normalized === 'true' ? 'True' : 'False';
  } else {
    options = [];
    correctAnswer = String(parsed.correctAnswer ?? '').trim();
    if (!correctAnswer) {
      throw new HttpError(400, 'INVALID_CORRECT_ANSWER', 'Enter the expected answer for the fill blank question.');
    }
  }

  const difficulty = normalizeDifficulty(parsed.difficulty ?? 'beginner');
  if (!difficulty) {
    throw new HttpError(400, 'INVALID_DIFFICULTY', 'Choose Beginner, Intermediate, or Challenge.');
  }

  return {
    type,
    prompt,
    options: options as Prisma.InputJsonValue,
    correctAnswer,
    explanation: parsed.explanation ? String(parsed.explanation).trim() : null,
    difficulty,
    isPublished: parsed.isPublished ?? defaults.isPublished ?? true,
  };
}

function normalizeDifficultyInput(value: unknown) {
  if (value === undefined || value === null || value === '') return undefined;
  const difficulty = normalizeDifficulty(value);
  if (!difficulty) {
    throw new HttpError(400, 'INVALID_DIFFICULTY', 'Choose Beginner, Intermediate, or Challenge.');
  }
  return difficulty;
}

function parseReleaseDate(value: unknown) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const parsed = new Date(value as string | Date);
  if (Number.isNaN(parsed.getTime())) {
    throw new HttpError(400, 'INVALID_RELEASE_DATE', 'Enter a valid release date.');
  }
  return parsed;
}

async function assertAccess(req: Request, classId: string, subjectId: string) {
  if (req.authUser!.role === 'TEACHER') {
    await assertTeacherAssigned(req.authUser!.id, classId, subjectId);
  }
}

async function getClassAndSubject(req: Request, classId?: string | null, subjectId?: string | null) {
  if (!classId || !subjectId) {
    throw new HttpError(400, 'CLASS_AND_SUBJECT_REQUIRED', 'Select a class and subject first.');
  }
  await assertAccess(req, classId, subjectId);
  const [classRecord, subject] = await Promise.all([
    prisma.class.findUnique({ where: { id: classId }, select: { id: true, name: true } }),
    prisma.subject.findUnique({ where: { id: subjectId }, select: { id: true, name: true, color: true, bg: true, iconName: true } }),
  ]);
  if (!classRecord) throw new HttpError(404, 'CLASS_NOT_FOUND', 'Class not found.');
  if (!subject) throw new HttpError(404, 'SUBJECT_NOT_FOUND', 'Subject not found.');
  return { classRecord, subject };
}

const topicTreeInclude = {
  class: { select: { id: true, name: true } },
  subject: { select: { id: true, name: true, iconName: true, color: true, bg: true } },
  notes: { orderBy: [{ sortOrder: 'asc' as const }, { createdAt: 'asc' as const }] },
  practiceTests: {
    orderBy: [{ sortOrder: 'asc' as const }, { createdAt: 'asc' as const }],
    include: {
      questions: { orderBy: { createdAt: 'asc' as const } },
      _count: { select: { attempts: true } },
    },
  },
  mock: {
    include: {
      questions: { orderBy: { createdAt: 'asc' as const } },
      _count: { select: { attempts: true } },
    },
  },
  _count: { select: { notes: true, practiceTests: true, questions: true } },
};

const topicTreeIncludeForList = {
  class: { select: { id: true, name: true } },
  subject: { select: { id: true, name: true, iconName: true, color: true, bg: true } },
  _count: {
    select: {
      notes: true,
      practiceTests: true,
      questions: true,
      progress: true,
    },
  },
};

function serializeTopicTree(topic: any, context: Awaited<ReturnType<typeof getAcademicContext>>, now = new Date()) {
  const availability = getTopicAvailability(topic, context.currentWeek, now);
  return {
    ...topic,
    difficulty: topic.difficulty,
    availability,
    notes: (topic.notes ?? []).map((note: any) => ({
      ...note,
      examples: Array.isArray(note.examples) ? note.examples : [],
      importantPoints: Array.isArray(note.importantPoints) ? note.importantPoints : [],
    })),
    practiceTests: (topic.practiceTests ?? []).map((test: any) => ({
      ...test,
      questions: (test.questions ?? []).map(serializeQuestion),
    })),
    mock: topic.mock
      ? { ...topic.mock, questions: (topic.mock.questions ?? []).map(serializeQuestion) }
      : null,
  };
}

async function loadTopicWithAccess(req: Request, topicId: string, includeTree = false) {
  const topic = await prisma.topic.findUnique({
    where: { id: topicId },
    ...(includeTree ? { include: topicTreeInclude } : {}),
  });
  if (!topic) throw new HttpError(404, 'TOPIC_NOT_FOUND', 'Topic not found.');
  await assertAccess(req, topic.classId, topic.subjectId);
  return topic;
}

async function loadNoteWithAccess(req: Request, noteId: string) {
  const note = await prisma.topicNote.findUnique({ where: { id: noteId }, include: { topic: true } });
  if (!note) throw new HttpError(404, 'NOTE_NOT_FOUND', 'Topic note not found.');
  await assertAccess(req, note.topic.classId, note.topic.subjectId);
  return note;
}

async function loadPracticeTestWithAccess(req: Request, testId: string, includeQuestions = false) {
  const test = await prisma.practiceTest.findUnique({
    where: { id: testId },
    include: {
      topic: true,
      ...(includeQuestions ? { questions: { orderBy: { createdAt: 'asc' as const } }, _count: { select: { attempts: true } } } : {}),
    },
  });
  if (!test) throw new HttpError(404, 'PRACTICE_TEST_NOT_FOUND', 'Practice test not found.');
  await assertAccess(req, test.topic.classId, test.topic.subjectId);
  return test;
}

async function loadMockWithAccess(req: Request, mockId: string, includeQuestions = false) {
  const mock = await prisma.topicMock.findUnique({
    where: { id: mockId },
    include: {
      topic: true,
      ...(includeQuestions ? { questions: { orderBy: { createdAt: 'asc' as const } }, _count: { select: { attempts: true } } } : {}),
    },
  });
  if (!mock) throw new HttpError(404, 'TOPIC_MOCK_NOT_FOUND', 'Topic mock not found.');
  await assertAccess(req, mock.topic.classId, mock.topic.subjectId);
  return mock;
}

async function notifyPracticeTestPublished(testId: string) {
  const test = await prisma.practiceTest.findUnique({
    where: { id: testId },
    include: { topic: { include: { subject: { select: { name: true } } } } },
  });
  if (!test || !test.isPublished) return;
  const context = await getAcademicContext();
  if (!getTopicAvailability(test.topic, context.currentWeek).available) return;
  await notifyClassStudentsDeduped({
    classId: test.topic.classId,
    type: NotificationType.TEST,
    title: `New practice test: ${test.title}`,
    message: `${test.topic.subject.name}: "${test.title}" is ready for ${test.topic.title}.`,
    entityType: 'practice_test',
    entityId: test.id,
  });
}

async function notifyMockPublished(mockId: string) {
  const mock = await prisma.topicMock.findUnique({
    where: { id: mockId },
    include: { topic: { include: { subject: { select: { name: true } } } } },
  });
  if (!mock || !mock.isPublished) return;
  const context = await getAcademicContext();
  if (!getTopicAvailability(mock.topic, context.currentWeek).available) return;
  await notifyClassStudentsDeduped({
    classId: mock.topic.classId,
    type: NotificationType.MOCK,
    title: `New topic mock: ${mock.title}`,
    message: `${mock.topic.subject.name}: Complete the required practice tests to unlock "${mock.title}".`,
    entityType: 'topic_mock',
    entityId: mock.id,
  });
}

async function assertUniqueTopicSortOrder(classId: string, subjectId: string, sortOrder: number, excludeId?: string) {
  const clash = await prisma.topic.findFirst({
    where: {
      classId,
      subjectId,
      sortOrder,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true },
  });
  if (clash) {
    throw new HttpError(409, 'SORT_ORDER_CONFLICT', 'Another topic already uses this order position.');
  }
}

export function createLearningRouter(scope: LearningScope) {
  const router = Router();
  if (scope === 'teacher') {
    router.use(requireAuth, requireRole('TEACHER'), requireApprovedTeacher, requireCsrf);
  } else {
    router.use(requireAuth, requireRole('ADMIN'), requireCsrf);
  }

  router.get('/overview', async (req, res, next) => {
    try {
      let assignmentFilter: Prisma.TopicWhereInput = {};
      let studentClassIds: string[] = [];
      if (scope === 'teacher') {
        const assignments = await prisma.teacherClassAssignment.findMany({
          where: { teacherId: req.authUser!.id },
          select: { classId: true, subjectId: true },
        });
        assignmentFilter = { OR: assignments.map((item) => ({ classId: item.classId, subjectId: item.subjectId })) };
        studentClassIds = [...new Set(assignments.map((item) => item.classId))];
        if (assignments.length === 0) assignmentFilter = { id: '__none__' };
      }

      const topicWhere: Prisma.TopicWhereInput = scope === 'teacher' ? assignmentFilter : {};
      const [topics, publishedTopics, topicNotes, practiceTests, topicMocks, students, teachers, upcomingSessions] = await Promise.all([
        prisma.topic.count({ where: topicWhere }),
        prisma.topic.count({ where: { ...topicWhere, isPublished: true } }),
        prisma.topicNote.count({ where: { topic: topicWhere } }),
        prisma.practiceTest.count({ where: { topic: topicWhere } }),
        prisma.topicMock.count({ where: { topic: topicWhere } }),
        prisma.user.count({
          where: {
            role: 'STUDENT',
            isActive: true,
            ...(scope === 'teacher' ? { studentProfile: { classId: { in: studentClassIds } } } : {}),
          },
        }),
        scope === 'admin' ? prisma.user.count({ where: { role: 'TEACHER', isActive: true } }) : Promise.resolve(0),
        scope === 'teacher'
          ? prisma.classSession.count({ where: { teacherId: req.authUser!.id, startsAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } } })
          : prisma.classSession.count({ where: { startsAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } } }),
      ]);

      res.status(200).json({
        overview: {
          topics,
          publishedTopics,
          draftTopics: topics - publishedTopics,
          topicNotes,
          practiceTests,
          topicMocks,
          students,
          teachers,
          sessions: upcomingSessions,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  router.get('/topics', async (req, res, next) => {
    try {
      const classId = typeof req.query.classId === 'string' ? req.query.classId : '';
      const subjectId = typeof req.query.subjectId === 'string' ? req.query.subjectId : '';
      const weekNumberRaw = typeof req.query.weekNumber === 'string' ? req.query.weekNumber : '';
      if (scope === 'teacher' || classId || subjectId) {
        await getClassAndSubject(req, classId, subjectId);
      }
      const context = await getAcademicContext();
      const topics = await prisma.topic.findMany({
        where: {
          ...(classId ? { classId } : {}),
          ...(subjectId ? { subjectId } : {}),
          ...(weekNumberRaw ? { weekNumber: Number(weekNumberRaw) } : {}),
        },
        include: topicTreeIncludeForList,
        orderBy: [{ weekNumber: 'asc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
      });
      res.status(200).json({
        topics: topics.map((topic) => ({
          ...topic,
          availability: getTopicAvailability(topic, context.currentWeek),
        })),
        currentWeek: context.currentWeek,
      });
    } catch (error) {
      next(error);
    }
  });

  router.get('/topics/:id', async (req, res, next) => {
    try {
      const topic = (await loadTopicWithAccess(req, String(req.params.id), true)) as any;
      const context = await getAcademicContext();
      res.status(200).json({ topic: serializeTopicTree(topic, context), currentWeek: context.currentWeek });
    } catch (error) {
      next(error);
    }
  });

  router.post('/topics', async (req, res, next) => {
    try {
      const body = topicInputSchema.parse(req.body);
      if (!body.classId || !body.subjectId || !body.title) {
        throw new HttpError(400, 'VALIDATION_ERROR', 'Class, subject, and title are required.');
      }
      const { classRecord, subject } = await getClassAndSubject(req, body.classId, body.subjectId);
      const difficulty = normalizeDifficultyInput(body.difficulty) ?? Difficulty.BEGINNER;
      const releaseDate = parseReleaseDate(body.releaseDate) ?? null;
      const lastTopic = await prisma.topic.findFirst({
        where: { classId: body.classId, subjectId: body.subjectId },
        orderBy: { sortOrder: 'desc' },
        select: { sortOrder: true },
      });
      const sortOrder = body.sortOrder ?? (lastTopic ? lastTopic.sortOrder + 1 : 1);
      await assertUniqueTopicSortOrder(body.classId, body.subjectId, sortOrder);

      const topic = await prisma.topic.create({
        data: {
          id: randomUUID(),
          classId: body.classId,
          subjectId: body.subjectId,
          title: body.title,
          description: body.description ?? null,
          difficulty,
          estimatedMinutes: body.estimatedMinutes ?? null,
          learningObjective: body.learningObjective ?? null,
          sortOrder,
          weekNumber: body.weekNumber ?? null,
          releaseDate,
          isPublished: body.isPublished ?? true,
        },
        include: topicTreeInclude,
      });

      if (topic.isPublished) {
        await notifyTopicRelease(topic.id);
      }
      await writeAuditLog({
        actorId: req.authUser!.id,
        action: 'topic.create',
        entityType: 'topic',
        entityId: topic.id,
        metadata: { title: topic.title, classId: topic.classId, subjectId: topic.subjectId, weekNumber: topic.weekNumber },
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });

      const context = await getAcademicContext();
      res.status(201).json({
        topic: serializeTopicTree(topic, context),
        class: classRecord,
        subject,
      });
    } catch (error) {
      next(error);
    }
  });

  router.patch('/topics/:id', async (req, res, next) => {
    try {
      const body = topicInputSchema.parse(req.body);
      const existing = await loadTopicWithAccess(req, String(req.params.id));
      const nextClassId = body.classId ?? existing.classId;
      const nextSubjectId = body.subjectId ?? existing.subjectId;
      await getClassAndSubject(req, nextClassId, nextSubjectId);

      const sortOrder = body.sortOrder ?? existing.sortOrder;
      if (sortOrder !== existing.sortOrder || nextClassId !== existing.classId || nextSubjectId !== existing.subjectId) {
        await assertUniqueTopicSortOrder(nextClassId, nextSubjectId, sortOrder, existing.id);
      }

      const data: Prisma.TopicUpdateInput = {};
      if (body.classId !== undefined) data.class = { connect: { id: nextClassId } };
      if (body.subjectId !== undefined) data.subject = { connect: { id: nextSubjectId } };
      if (body.title !== undefined) data.title = body.title;
      if (body.description !== undefined) data.description = body.description;
      if (body.difficulty !== undefined) data.difficulty = normalizeDifficultyInput(body.difficulty) ?? existing.difficulty;
      if (body.estimatedMinutes !== undefined) data.estimatedMinutes = body.estimatedMinutes;
      if (body.learningObjective !== undefined) data.learningObjective = body.learningObjective;
      if (body.sortOrder !== undefined) data.sortOrder = sortOrder;
      if (body.weekNumber !== undefined) data.weekNumber = body.weekNumber;
      if (body.releaseDate !== undefined) data.releaseDate = parseReleaseDate(body.releaseDate);
      if (body.isPublished !== undefined) data.isPublished = body.isPublished;

      const topic = await prisma.topic.update({
        where: { id: existing.id },
        data,
        include: topicTreeInclude,
      });
      if (topic.isPublished) {
        await notifyTopicRelease(topic.id);
      }
      await writeAuditLog({
        actorId: req.authUser!.id,
        action: 'topic.update',
        entityType: 'topic',
        entityId: topic.id,
        metadata: { fields: Object.keys(req.body ?? {}) },
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });
      const context = await getAcademicContext();
      res.status(200).json({ topic: serializeTopicTree(topic, context) });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/topics/:id', async (req, res, next) => {
    try {
      const topic = await loadTopicWithAccess(req, String(req.params.id));
      const [questionCount, assignmentCount, examCount, practiceAttempts, mockAttempts] = await Promise.all([
        prisma.question.count({ where: { topicId: topic.id } }),
        prisma.assignment.count({ where: { topicId: topic.id } }),
        prisma.examinationTopic.count({ where: { topicId: topic.id } }),
        prisma.attempt.count({ where: { practiceTest: { topicId: topic.id } } }),
        prisma.attempt.count({ where: { topicMock: { topicId: topic.id } } }),
      ]);
      if (questionCount > 0 || assignmentCount > 0 || examCount > 0 || practiceAttempts > 0 || mockAttempts > 0) {
        throw new HttpError(409, 'TOPIC_IN_USE', 'This topic has questions, assignments, examinations, or test attempts and cannot be deleted.');
      }
      await prisma.topic.delete({ where: { id: topic.id } });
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

  router.get('/topic-notes', async (req, res, next) => {
    try {
      const topicId = typeof req.query.topicId === 'string' ? req.query.topicId : '';
      if (!topicId) throw new HttpError(400, 'TOPIC_REQUIRED', 'Select a topic first.');
      await loadTopicWithAccess(req, topicId);
      const notes = await prisma.topicNote.findMany({
        where: { topicId },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      });
      res.status(200).json({
        notes: notes.map((note) => ({
          ...note,
          examples: Array.isArray(note.examples) ? note.examples : [],
          importantPoints: Array.isArray(note.importantPoints) ? note.importantPoints : [],
        })),
      });
    } catch (error) {
      next(error);
    }
  });

  router.post('/topic-notes', async (req, res, next) => {
    try {
      const body = noteInputSchema.parse(req.body);
      if (!body.topicId || !body.title || !body.content) {
        throw new HttpError(400, 'VALIDATION_ERROR', 'Topic, title, and content are required.');
      }
      await loadTopicWithAccess(req, body.topicId);
      const note = await prisma.topicNote.create({
        data: {
          topicId: body.topicId,
          title: body.title,
          content: body.content,
          examples: (body.examples ?? []) as Prisma.InputJsonValue,
          importantPoints: (body.importantPoints ?? []) as Prisma.InputJsonValue,
          imageUrl: body.imageUrl ?? null,
          isPublished: body.isPublished ?? true,
          sortOrder: body.sortOrder ?? 0,
          createdBy: req.authUser!.id,
        },
      });
      await writeAuditLog({
        actorId: req.authUser!.id,
        action: 'topic_note.create',
        entityType: 'topic_note',
        entityId: note.id,
        metadata: { topicId: note.topicId, title: note.title },
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });
      res.status(201).json({ note: { ...note, examples: body.examples ?? [], importantPoints: body.importantPoints ?? [] } });
    } catch (error) {
      next(error);
    }
  });

  router.patch('/topic-notes/:id', async (req, res, next) => {
    try {
      const body = noteInputSchema.omit({ topicId: true }).parse(req.body);
      const existing = await loadNoteWithAccess(req, String(req.params.id));
      const note = await prisma.topicNote.update({
        where: { id: existing.id },
        data: {
          ...(body.title !== undefined ? { title: body.title } : {}),
          ...(body.content !== undefined ? { content: body.content } : {}),
          ...(body.examples !== undefined ? { examples: (body.examples ?? []) as Prisma.InputJsonValue } : {}),
          ...(body.importantPoints !== undefined
            ? { importantPoints: (body.importantPoints ?? []) as Prisma.InputJsonValue }
            : {}),
          ...(body.imageUrl !== undefined ? { imageUrl: body.imageUrl } : {}),
          ...(body.isPublished !== undefined ? { isPublished: body.isPublished } : {}),
          ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
        },
      });
      await writeAuditLog({
        actorId: req.authUser!.id,
        action: 'topic_note.update',
        entityType: 'topic_note',
        entityId: note.id,
        metadata: { fields: Object.keys(req.body ?? {}) },
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });
      res.status(200).json({
        note: {
          ...note,
          examples: Array.isArray(note.examples) ? note.examples : [],
          importantPoints: Array.isArray(note.importantPoints) ? note.importantPoints : [],
        },
      });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/topic-notes/:id', async (req, res, next) => {
    try {
      const existing = await loadNoteWithAccess(req, String(req.params.id));
      await prisma.topicNote.delete({ where: { id: existing.id } });
      await writeAuditLog({
        actorId: req.authUser!.id,
        action: 'topic_note.delete',
        entityType: 'topic_note',
        entityId: existing.id,
        metadata: { topicId: existing.topicId, title: existing.title },
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  router.get('/practice-tests', async (req, res, next) => {
    try {
      const topicId = typeof req.query.topicId === 'string' ? req.query.topicId : '';
      if (!topicId) throw new HttpError(400, 'TOPIC_REQUIRED', 'Select a topic first.');
      await loadTopicWithAccess(req, topicId);
      const tests = await prisma.practiceTest.findMany({
        where: { topicId },
        include: { questions: { orderBy: { createdAt: 'asc' } }, _count: { select: { attempts: true } } },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      });
      res.status(200).json({
        practiceTests: tests.map((test) => ({ ...test, questions: test.questions.map(serializeQuestion) })),
      });
    } catch (error) {
      next(error);
    }
  });

  router.get('/practice-tests/:id', async (req, res, next) => {
    try {
      const test = (await loadPracticeTestWithAccess(req, String(req.params.id), true)) as any;
      res.status(200).json({ practiceTest: { ...test, questions: (test.questions ?? []).map(serializeQuestion) } });
    } catch (error) {
      next(error);
    }
  });

  router.post('/practice-tests', async (req, res, next) => {
    try {
      const body = practiceTestInputSchema.parse(req.body);
      if (!body.topicId || !body.title) {
        throw new HttpError(400, 'VALIDATION_ERROR', 'Topic and title are required.');
      }
      const topic = await loadTopicWithAccess(req, body.topicId);
      const questionInputs = body.questions ?? [];
      const validatedQuestions = questionInputs.map((input) => validateQuestionInput(input));

      const test = await prisma.practiceTest.create({
        data: {
          topicId: body.topicId,
          title: body.title,
          description: body.description ?? null,
          instructions: body.instructions ?? null,
          durationMinutes: body.durationMinutes ?? null,
          requiredForMock: body.requiredForMock ?? true,
          isPublished: body.isPublished ?? true,
          sortOrder: body.sortOrder ?? 0,
          createdBy: req.authUser!.id,
          questions: {
            create: validatedQuestions.map((question) => ({
              classId: topic.classId,
              subjectId: topic.subjectId,
              topicId: topic.id,
              createdBy: req.authUser!.id,
              ...question,
            })),
          },
        },
        include: { questions: { orderBy: { createdAt: 'asc' } }, _count: { select: { attempts: true } } },
      });
      if (test.isPublished) await notifyPracticeTestPublished(test.id);
      await writeAuditLog({
        actorId: req.authUser!.id,
        action: 'practice_test.create',
        entityType: 'practice_test',
        entityId: test.id,
        metadata: { topicId: test.topicId, title: test.title, questionCount: validatedQuestions.length },
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });
      res.status(201).json({ practiceTest: { ...test, questions: test.questions.map(serializeQuestion) } });
    } catch (error) {
      next(error);
    }
  });

  router.patch('/practice-tests/:id', async (req, res, next) => {
    try {
      const body = practiceTestInputSchema.omit({ topicId: true, questions: true }).parse(req.body);
      const existing = await loadPracticeTestWithAccess(req, String(req.params.id));
      const test = await prisma.practiceTest.update({
        where: { id: existing.id },
        data: {
          ...(body.title !== undefined ? { title: body.title } : {}),
          ...(body.description !== undefined ? { description: body.description } : {}),
          ...(body.instructions !== undefined ? { instructions: body.instructions } : {}),
          ...(body.durationMinutes !== undefined ? { durationMinutes: body.durationMinutes } : {}),
          ...(body.requiredForMock !== undefined ? { requiredForMock: body.requiredForMock } : {}),
          ...(body.isPublished !== undefined ? { isPublished: body.isPublished } : {}),
          ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
        },
        include: { questions: { orderBy: { createdAt: 'asc' } }, _count: { select: { attempts: true } } },
      });
      if (test.isPublished && !existing.isPublished) await notifyPracticeTestPublished(test.id);
      await writeAuditLog({
        actorId: req.authUser!.id,
        action: 'practice_test.update',
        entityType: 'practice_test',
        entityId: test.id,
        metadata: { fields: Object.keys(req.body ?? {}) },
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });
      res.status(200).json({ practiceTest: { ...test, questions: test.questions.map(serializeQuestion) } });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/practice-tests/:id', async (req, res, next) => {
    try {
      const existing = await loadPracticeTestWithAccess(req, String(req.params.id));
      const attempts = await prisma.attempt.count({ where: { practiceTestId: existing.id } });
      if (attempts > 0) {
        throw new HttpError(409, 'PRACTICE_TEST_HAS_ATTEMPTS', 'This test has student attempts. Unpublish it instead of deleting it.');
      }
      await prisma.practiceTest.delete({ where: { id: existing.id } });
      await writeAuditLog({
        actorId: req.authUser!.id,
        action: 'practice_test.delete',
        entityType: 'practice_test',
        entityId: existing.id,
        metadata: { topicId: existing.topicId, title: existing.title },
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  router.post('/practice-tests/:id/questions', async (req, res, next) => {
    try {
      const test = await loadPracticeTestWithAccess(req, String(req.params.id));
      const input = validateQuestionInput(req.body);
      const question = await prisma.question.create({
        data: {
          classId: test.topic.classId,
          subjectId: test.topic.subjectId,
          topicId: test.topicId,
          practiceTestId: test.id,
          createdBy: req.authUser!.id,
          ...input,
        },
      });
      res.status(201).json({ question: serializeQuestion(question) });
    } catch (error) {
      next(error);
    }
  });

  router.get('/topic-mocks', async (req, res, next) => {
    try {
      const topicId = typeof req.query.topicId === 'string' ? req.query.topicId : '';
      if (!topicId) throw new HttpError(400, 'TOPIC_REQUIRED', 'Select a topic first.');
      await loadTopicWithAccess(req, topicId);
      const mock = await prisma.topicMock.findUnique({
        where: { topicId },
        include: { questions: { orderBy: { createdAt: 'asc' } }, _count: { select: { attempts: true } } },
      });
      res.status(200).json({
        topicMock: mock ? { ...mock, questions: mock.questions.map(serializeQuestion) } : null,
      });
    } catch (error) {
      next(error);
    }
  });

  router.get('/topic-mocks/:id', async (req, res, next) => {
    try {
      const mock = (await loadMockWithAccess(req, String(req.params.id), true)) as any;
      res.status(200).json({ topicMock: { ...mock, questions: (mock.questions ?? []).map(serializeQuestion) } });
    } catch (error) {
      next(error);
    }
  });

  router.post('/topic-mocks', async (req, res, next) => {
    try {
      const body = topicMockInputSchema.parse(req.body);
      if (!body.topicId || !body.title) {
        throw new HttpError(400, 'VALIDATION_ERROR', 'Topic and title are required.');
      }
      const topic = await loadTopicWithAccess(req, body.topicId);
      const existing = await prisma.topicMock.findUnique({ where: { topicId: body.topicId }, select: { id: true } });
      if (existing) {
        throw new HttpError(409, 'TOPIC_MOCK_EXISTS', 'This topic already has a mock test. Edit the existing mock instead.');
      }
      const validatedQuestions = (body.questions ?? []).map((input) => validateQuestionInput(input));
      const mock = await prisma.topicMock.create({
        data: {
          topicId: body.topicId,
          title: body.title,
          description: body.description ?? null,
          instructions: body.instructions ?? null,
          durationMinutes: body.durationMinutes ?? 20,
          passingScore: body.passingScore ?? 50,
          isPublished: body.isPublished ?? true,
          createdBy: req.authUser!.id,
          questions: {
            create: validatedQuestions.map((question) => ({
              classId: topic.classId,
              subjectId: topic.subjectId,
              topicId: topic.id,
              createdBy: req.authUser!.id,
              ...question,
            })),
          },
        },
        include: { questions: { orderBy: { createdAt: 'asc' } }, _count: { select: { attempts: true } } },
      });
      if (mock.isPublished) await notifyMockPublished(mock.id);
      await writeAuditLog({
        actorId: req.authUser!.id,
        action: 'topic_mock.create',
        entityType: 'topic_mock',
        entityId: mock.id,
        metadata: { topicId: mock.topicId, title: mock.title, questionCount: validatedQuestions.length },
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });
      res.status(201).json({ topicMock: { ...mock, questions: mock.questions.map(serializeQuestion) } });
    } catch (error) {
      next(error);
    }
  });

  router.patch('/topic-mocks/:id', async (req, res, next) => {
    try {
      const body = topicMockInputSchema.omit({ topicId: true, questions: true }).parse(req.body);
      const existing = await loadMockWithAccess(req, String(req.params.id));
      const mock = await prisma.topicMock.update({
        where: { id: existing.id },
        data: {
          ...(body.title !== undefined ? { title: body.title } : {}),
          ...(body.description !== undefined ? { description: body.description } : {}),
          ...(body.instructions !== undefined ? { instructions: body.instructions } : {}),
          ...(body.durationMinutes !== undefined ? { durationMinutes: body.durationMinutes } : {}),
          ...(body.passingScore !== undefined ? { passingScore: body.passingScore } : {}),
          ...(body.isPublished !== undefined ? { isPublished: body.isPublished } : {}),
        },
        include: { questions: { orderBy: { createdAt: 'asc' } }, _count: { select: { attempts: true } } },
      });
      if (mock.isPublished && !existing.isPublished) await notifyMockPublished(mock.id);
      await writeAuditLog({
        actorId: req.authUser!.id,
        action: 'topic_mock.update',
        entityType: 'topic_mock',
        entityId: mock.id,
        metadata: { fields: Object.keys(req.body ?? {}) },
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });
      res.status(200).json({ topicMock: { ...mock, questions: mock.questions.map(serializeQuestion) } });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/topic-mocks/:id', async (req, res, next) => {
    try {
      const existing = await loadMockWithAccess(req, String(req.params.id));
      const attempts = await prisma.attempt.count({ where: { topicMockId: existing.id } });
      if (attempts > 0) {
        throw new HttpError(409, 'TOPIC_MOCK_HAS_ATTEMPTS', 'This mock has student attempts. Unpublish it instead of deleting it.');
      }
      await prisma.topicMock.delete({ where: { id: existing.id } });
      await writeAuditLog({
        actorId: req.authUser!.id,
        action: 'topic_mock.delete',
        entityType: 'topic_mock',
        entityId: existing.id,
        metadata: { topicId: existing.topicId, title: existing.title },
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  router.post('/topic-mocks/:id/questions', async (req, res, next) => {
    try {
      const mock = await loadMockWithAccess(req, String(req.params.id));
      const input = validateQuestionInput(req.body);
      const question = await prisma.question.create({
        data: {
          classId: mock.topic.classId,
          subjectId: mock.topic.subjectId,
          topicId: mock.topicId,
          topicMockId: mock.id,
          createdBy: req.authUser!.id,
          ...input,
        },
      });
      res.status(201).json({ question: serializeQuestion(question) });
    } catch (error) {
      next(error);
    }
  });

  router.patch('/questions/:id', async (req, res, next) => {
    try {
      const question = await prisma.question.findUnique({
        where: { id: String(req.params.id) },
        include: {
          practiceTest: { include: { topic: true } },
          topicMock: { include: { topic: true } },
          topic: true,
        },
      });
      if (!question) throw new HttpError(404, 'QUESTION_NOT_FOUND', 'Question not found.');
      if (!question.practiceTestId && !question.topicMockId) {
        throw new HttpError(400, 'QUESTION_NOT_LEARNING', 'Only practice test and topic mock questions can be edited here.');
      }
      await assertAccess(req, question.topic.classId, question.topic.subjectId);
      const body = questionInputSchema.parse(req.body);
      const merged = {
        type: body.type !== undefined ? body.type : question.type,
        prompt: body.prompt !== undefined ? body.prompt : question.prompt,
        options: body.options !== undefined ? body.options : asOptions(question.options),
        correctAnswer: body.correctAnswer !== undefined ? body.correctAnswer : question.correctAnswer,
        explanation: body.explanation !== undefined ? body.explanation : question.explanation,
        difficulty: body.difficulty !== undefined ? body.difficulty : question.difficulty,
        isPublished: body.isPublished !== undefined ? body.isPublished : question.isPublished,
      };
      const input = validateQuestionInput(merged);
      const updated = await prisma.question.update({
        where: { id: question.id },
        data: input,
      });
      res.status(200).json({ question: serializeQuestion(updated) });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/questions/:id', async (req, res, next) => {
    try {
      const question = await prisma.question.findUnique({
        where: { id: String(req.params.id) },
        include: {
          topic: true,
          _count: { select: { answers: true, examQuestions: true } },
        },
      });
      if (!question) throw new HttpError(404, 'QUESTION_NOT_FOUND', 'Question not found.');
      if (!question.practiceTestId && !question.topicMockId) {
        throw new HttpError(400, 'QUESTION_NOT_LEARNING', 'Only practice test and topic mock questions can be deleted here.');
      }
      await assertAccess(req, question.topic.classId, question.topic.subjectId);
      if (question._count.answers > 0 || question._count.examQuestions > 0) {
        throw new HttpError(409, 'QUESTION_IN_USE', 'This question has attempts or examination links and cannot be deleted.');
      }
      await prisma.question.delete({ where: { id: question.id } });
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  router.get('/progress', async (req, res, next) => {
    try {
      const classId = typeof req.query.classId === 'string' ? req.query.classId : '';
      const subjectId = typeof req.query.subjectId === 'string' ? req.query.subjectId : '';
      const topicId = typeof req.query.topicId === 'string' ? req.query.topicId : '';
      await getClassAndSubject(req, classId, subjectId);

      const [students, topics, context] = await Promise.all([
        prisma.user.findMany({
          where: { role: 'STUDENT', isActive: true, studentProfile: { classId } },
          select: { id: true, fullName: true, email: true },
          orderBy: { fullName: 'asc' },
        }),
        prisma.topic.findMany({
          where: { classId, subjectId, ...(topicId ? { id: topicId } : {}) },
          orderBy: [{ weekNumber: 'asc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
          include: { _count: { select: { practiceTests: true, notes: true } }, mock: { select: { id: true, isPublished: true } } },
        }),
        getAcademicContext(),
      ]);

      const studentRows = [];
      let completedCount = 0;
      for (const student of students) {
        const summaries = await getTopicProgressSummaries(student.id, topics);
        const progress: Record<string, Awaited<ReturnType<typeof syncTopicProgress>>> = {};
        for (const topic of topics) {
          const summary = summaries.get(topic.id)!;
          progress[topic.id] = summary;
          if (summary.isCompleted) completedCount += 1;
        }
        studentRows.push({ ...student, progress });
      }
      const totalCells = students.length * topics.length;
      res.status(200).json({
        classId,
        subjectId,
        currentWeek: context.currentWeek,
        topics: topics.map((topic) => ({
          ...topic,
          availability: getTopicAvailability(topic, context.currentWeek),
        })),
        students: studentRows,
        summary: {
          studentCount: students.length,
          topicCount: topics.length,
          completionPercent: totalCells > 0 ? Math.round((completedCount / totalCells) * 100) : 0,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  router.get('/results', async (req, res, next) => {
    try {
      const classId = typeof req.query.classId === 'string' ? req.query.classId : '';
      const subjectId = typeof req.query.subjectId === 'string' ? req.query.subjectId : '';
      const topicId = typeof req.query.topicId === 'string' ? req.query.topicId : '';
      await getClassAndSubject(req, classId, subjectId);

      const topicScope = {
        classId,
        subjectId,
        ...(topicId ? { id: topicId } : {}),
      };
      const attempts = await prisma.attempt.findMany({
        where: {
          status: { in: [AttemptStatus.SUBMITTED, AttemptStatus.GRADED] },
          OR: [
            { practiceTest: { topic: topicScope } },
            { topicMock: { topic: topicScope } },
          ],
        },
        include: {
          student: { select: { id: true, fullName: true, email: true } },
          practiceTest: { include: { topic: { select: { id: true, title: true, weekNumber: true } } } },
          topicMock: { include: { topic: { select: { id: true, title: true, weekNumber: true } } } },
        },
        orderBy: { submittedAt: 'desc' },
        take: 300,
      });

      const results = attempts.map((attempt) => {
        const parent = attempt.practiceTest ?? attempt.topicMock;
        const topic = attempt.practiceTest?.topic ?? attempt.topicMock?.topic;
        const scored = Number(attempt.scoredMarks ?? 0);
        const total = Number(attempt.totalMarks ?? 0);
        return {
          id: attempt.id,
          student: attempt.student,
          kind: attempt.practiceTestId ? 'practice_test' : 'topic_mock',
          title: parent?.title ?? 'Learning test',
          topic: topic ?? null,
          mode: attempt.mode.toLowerCase(),
          status: attempt.status.toLowerCase(),
          scoredMarks: scored,
          totalMarks: total,
          percent: total > 0 ? Math.round((scored / total) * 100) : 0,
          passed: attempt.passed,
          startedAt: attempt.startedAt,
          submittedAt: attempt.submittedAt,
          durationSeconds: attempt.durationSeconds,
        };
      });
      res.status(200).json({ results });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
