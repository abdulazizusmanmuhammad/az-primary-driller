import {
  AttemptMode,
  AttemptStatus,
  NotificationType,
  Prisma,
  QuestionType,
  SessionStatus,
  SessionType,
} from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import { getStudentClassId, notifyClassStudentsDeduped } from '../lib/access.js';
import {
  asOptions,
  buildAttemptReview,
  buildQuestionSnapshot,
  getAcademicContext,
  getTopicAvailability,
  getTopicProgressSummaries,
  gradeSnapshot,
  parseSnapshot,
  sanitizeSnapshotQuestions,
  syncTopicProgress,
  unavailableTopicMessage,
  type SnapshotQuestion,
  type TopicProgressSummary,
} from '../lib/learning.js';
import { ensureStudentLearningNotifications } from '../lib/learningNotifications.js';
import { sanitizeStudentSession } from '../lib/liveClasses.js';
import { requireAuth, requireCsrf, requireRole } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';

const router = Router();
router.use(requireAuth, requireRole('STUDENT'), requireCsrf);

const selectedAnswerSchema = z.union([z.string().max(1000), z.boolean(), z.number(), z.null()]);
const submitSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().trim().min(1),
        selectedAnswer: selectedAnswerSchema.optional(),
      })
    )
    .max(200)
    .optional(),
});
const startSchema = z.object({
  idempotencyKey: z.string().trim().min(1).max(200).optional(),
});

type AttemptKind = 'practice' | 'mock';

function toStoredAnswer(value: string | boolean | number | null | undefined) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'boolean') return value ? 'True' : 'False';
  return String(value).trim();
}

function toAnswerMap(answers: { questionId: string; selectedAnswer: string | null }[]) {
  return new Map(answers.map((answer) => [answer.questionId, answer.selectedAnswer]));
}

function normalizeQuestionTypeForClient(type: string) {
  return String(type).toLowerCase();
}

function normalizeDifficultyForClient(value: string) {
  return value;
}

function serializeAttemptPayload(
  attempt: {
    id: string;
    studentId: string;
    practiceTestId: string | null;
    topicMockId: string | null;
    mode: AttemptMode;
    status: AttemptStatus;
    startedAt: Date;
    submittedAt: Date | null;
    scoredMarks: Prisma.Decimal | null;
    totalMarks: Prisma.Decimal | null;
    passed: boolean | null;
    durationSeconds: number | null;
  },
  meta: {
    topicId: string;
    test: {
      id: string;
      title: string;
      description: string | null;
      instructions: string | null;
      topicId: string;
      topicTitle: string;
      subjectId: string;
      subjectName: string;
      durationMinutes: number | null;
      passingScore: number | null;
    };
  },
  snapshot: SnapshotQuestion[],
  answers: { questionId: string; selectedAnswer: string | null }[],
  kind: AttemptKind
) {
  const durationMinutes = meta.test.durationMinutes;
  const expiresAt = durationMinutes
    ? new Date(attempt.startedAt.getTime() + durationMinutes * 60 * 1000)
    : null;
  const inProgress = attempt.status === AttemptStatus.IN_PROGRESS;
  const base = {
    id: attempt.id,
    studentId: attempt.studentId,
    kind: kind === 'mock' ? 'topic_mock' : 'practice_test',
    mode: kind === 'mock' ? 'topic_mock' : 'practice',
    attemptMode: attempt.mode.toLowerCase(),
    status: attempt.status.toLowerCase(),
    startedAt: attempt.startedAt,
    submittedAt: attempt.submittedAt,
    durationMinutes,
    expiresAt,
    practiceTestId: attempt.practiceTestId,
    topicMockId: attempt.topicMockId,
    topicId: meta.topicId,
    test: meta.test,
    totalQuestions: snapshot.length,
  };

  if (inProgress) {
    const answerMap = toAnswerMap(answers);
    return {
      ...base,
      scoredMarks: null,
      totalMarks: snapshot.reduce((sum, question) => sum + question.marks, 0),
      percent: null,
      passed: null,
      durationSeconds: null,
      questions: snapshot.map((question) => ({
        id: question.id,
        prompt: question.prompt,
        type: normalizeQuestionTypeForClient(question.type),
        options: question.options,
        difficulty: normalizeDifficultyForClient(question.difficulty),
        marks: question.marks,
        selectedAnswer: answerMap.get(question.id) ?? null,
      })),
    };
  }

  const review = buildAttemptReview(
    snapshot,
    answers,
    attempt.scoredMarks === null ? null : Number(attempt.scoredMarks),
    attempt.totalMarks === null ? null : Number(attempt.totalMarks)
  );
  return {
    ...base,
    scoredMarks: review.scoredMarks,
    totalMarks: review.totalMarks,
    percent: review.percent,
    passed: attempt.passed,
    durationSeconds: attempt.durationSeconds,
    questions: review.questions.map((question) => ({
      ...question,
      type: normalizeQuestionTypeForClient(question.type),
      difficulty: normalizeDifficultyForClient(question.difficulty),
    })),
  };
}

async function loadAttemptWithAccess(studentId: string, attemptId: string) {
  const attempt = await prisma.attempt.findFirst({
    where: { id: attemptId, studentId },
    include: {
      answers: { select: { questionId: true, selectedAnswer: true } },
      practiceTest: { include: { topic: { include: { subject: { select: { id: true, name: true } } } } } },
      topicMock: { include: { topic: { include: { subject: { select: { id: true, name: true } } } } } },
    },
  });
  if (!attempt) throw new HttpError(404, 'ATTEMPT_NOT_FOUND', 'Attempt not found.');
  return attempt;
}

function metaForAttempt(attempt: Awaited<ReturnType<typeof loadAttemptWithAccess>>) {
  if (attempt.practiceTest) {
    const { practiceTest } = attempt;
    return {
      topicId: practiceTest.topicId,
      test: {
        id: practiceTest.id,
        title: practiceTest.title,
        description: practiceTest.description,
        instructions: practiceTest.instructions,
        topicId: practiceTest.topic.id,
        topicTitle: practiceTest.topic.title,
        subjectId: practiceTest.topic.subject.id,
        subjectName: practiceTest.topic.subject.name,
        durationMinutes: practiceTest.durationMinutes,
        passingScore: null,
      },
    };
  }
  if (attempt.topicMock) {
    const { topicMock } = attempt;
    return {
      topicId: topicMock.topicId,
      test: {
        id: topicMock.id,
        title: topicMock.title,
        description: topicMock.description,
        instructions: topicMock.instructions,
        topicId: topicMock.topic.id,
        topicTitle: topicMock.topic.title,
        subjectId: topicMock.topic.subject.id,
        subjectName: topicMock.topic.subject.name,
        durationMinutes: topicMock.durationMinutes,
        passingScore: topicMock.passingScore,
      },
    };
  }
  throw new HttpError(400, 'INVALID_ATTEMPT', 'This attempt is not linked to a learning test.');
}

function serializeAttemptFromRecord(attempt: Awaited<ReturnType<typeof loadAttemptWithAccess>>) {
  const meta = metaForAttempt(attempt);
  const snapshot = parseSnapshot(attempt.attemptSnapshot);
  const kind: AttemptKind = attempt.topicMockId ? 'mock' : 'practice';
  return serializeAttemptPayload(
    attempt,
    meta,
    snapshot,
    attempt.answers.map((answer) => ({ questionId: answer.questionId, selectedAnswer: answer.selectedAnswer })),
    kind
  );
}

async function getContextForStudent(userId: string) {
  const classId = await getStudentClassId(userId);
  const context = await getAcademicContext();
  return { classId, context };
}

async function getTopicForStudent(studentId: string, topicId: string, allowLocked = false) {
  const classId = await getStudentClassId(studentId);
  const context = await getAcademicContext();
  const topic = await prisma.topic.findUnique({
    where: { id: topicId },
    include: {
      class: { select: { id: true, name: true } },
      subject: { select: { id: true, name: true, iconName: true, color: true, bg: true, shortDesc: true } },
      notes: {
        where: { isPublished: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      },
      practiceTests: {
        where: { isPublished: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        include: {
          _count: { select: { questions: { where: { isPublished: true } } } },
        },
      },
      mock: {
        include: {
          _count: { select: { questions: { where: { isPublished: true } } } },
        },
      },
    },
  });
  if (!topic || topic.classId !== classId) {
    throw new HttpError(404, 'TOPIC_NOT_FOUND', 'Topic not found.');
  }
  const availability = getTopicAvailability(topic, context.currentWeek);
  if (!allowLocked && !availability.available) {
    throw new HttpError(403, 'TOPIC_LOCKED', unavailableTopicMessage(topic, context.currentWeek), {
      status: availability.status,
      reason: availability.reason,
      releaseAt: availability.releaseAt,
      weekNumber: topic.weekNumber,
      currentWeek: context.currentWeek,
    });
  }
  return { topic, context, availability, classId };
}

const attemptSummarySelect = {
  id: true,
  practiceTestId: true,
  topicMockId: true,
  mode: true,
  status: true,
  scoredMarks: true,
  totalMarks: true,
  passed: true,
  startedAt: true,
  submittedAt: true,
  durationSeconds: true,
} satisfies Prisma.AttemptSelect;

function serializeAttemptSummary(attempt: any) {
  const scored = attempt.scoredMarks === null || attempt.scoredMarks === undefined ? null : Number(attempt.scoredMarks);
  const total = attempt.totalMarks === null || attempt.totalMarks === undefined ? null : Number(attempt.totalMarks);
  return {
    id: attempt.id,
    practiceTestId: attempt.practiceTestId ?? null,
    topicMockId: attempt.topicMockId ?? null,
    mode: String(attempt.mode).toLowerCase(),
    status: String(attempt.status).toLowerCase(),
    scoredMarks: scored,
    totalMarks: total,
    percent: scored !== null && total && total > 0 ? Math.round((scored / total) * 100) : null,
    passed: attempt.passed ?? null,
    startedAt: attempt.startedAt,
    submittedAt: attempt.submittedAt ?? null,
    durationSeconds: attempt.durationSeconds ?? null,
  };
}

type TopicLearningEntry = {
  topic: any;
  availability: ReturnType<typeof getTopicAvailability>;
  progress: TopicProgressSummary;
};

async function getSubjectLearningSummaries(studentId: string, classId: string) {
  const context = await getAcademicContext();
  const subjects = await prisma.subject.findMany({
    where: { topics: { some: { classId, isPublished: true } } },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  });
  const topics = await prisma.topic.findMany({
    where: { classId, isPublished: true },
    orderBy: [{ weekNumber: 'asc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
  });
  const progressByTopic = await getTopicProgressSummaries(studentId, topics);
  const topicsBySubject = new Map<string, TopicLearningEntry[]>();
  for (const topic of topics) {
    const progress = progressByTopic.get(topic.id)!;
    const list = topicsBySubject.get(topic.subjectId) ?? [];
    list.push({ topic, availability: getTopicAvailability(topic, context.currentWeek), progress });
    topicsBySubject.set(topic.subjectId, list);
  }
  const summaries = subjects.map((subject) => {
    const entries = topicsBySubject.get(subject.id) ?? [];
    const availableEntries = entries.filter((entry) => entry.availability.available);
    const completedCount = availableEntries.filter((entry) => entry.progress.isCompleted).length;
    const weeklyEntries = availableEntries.filter(
      (entry) => entry.topic.weekNumber === context.currentWeek || entry.topic.weekNumber === null
    );
    return {
      id: subject.id,
      name: subject.name,
      shortDesc: subject.shortDesc,
      color: subject.color,
      bg: subject.bg,
      iconName: subject.iconName,
      totalTopics: entries.length,
      availableTopics: availableEntries.length,
      lockedTopics: entries.length - availableEntries.length,
      completedTopics: completedCount,
      currentWeekTopics: weeklyEntries.length,
      currentWeekCompleted: weeklyEntries.filter((entry) => entry.progress.isCompleted).length,
      progressPercent: availableEntries.length > 0 ? Math.round((completedCount / availableEntries.length) * 100) : 0,
    };
  });
  return { subjects: summaries, topics, context, progressByTopic };
}

async function getPendingAndCompletedTests(studentId: string, classId: string) {
  const context = await getAcademicContext();
  const topics = await prisma.topic.findMany({
    where: { classId, isPublished: true },
    select: { id: true, title: true, weekNumber: true, releaseDate: true, isPublished: true, subjectId: true, subject: { select: { id: true, name: true } } },
    orderBy: [{ weekNumber: 'asc' }, { sortOrder: 'asc' }],
  });
  const availableTopicIds = topics
    .filter((topic) => getTopicAvailability(topic, context.currentWeek).available)
    .map((topic) => topic.id);
  const tests = await prisma.practiceTest.findMany({
    where: { isPublished: true, topicId: { in: availableTopicIds } },
    include: {
      topic: {
        select: { id: true, title: true, weekNumber: true, subjectId: true, subject: { select: { name: true } } },
      },
      _count: { select: { questions: { where: { isPublished: true } } } },
    },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  });
  const attempts = await prisma.attempt.findMany({
    where: {
      studentId,
      practiceTestId: { in: tests.map((test) => test.id) },
      status: { in: [AttemptStatus.SUBMITTED, AttemptStatus.GRADED] },
    },
    select: attemptSummarySelect,
    orderBy: { submittedAt: 'desc' },
  });
  const attemptsByTest = new Map<string, any[]>();
  for (const attempt of attempts) {
    if (!attempt.practiceTestId) continue;
    const list = attemptsByTest.get(attempt.practiceTestId) ?? [];
    list.push(attempt);
    attemptsByTest.set(attempt.practiceTestId, list);
  }
  const pendingTests = tests
    .filter((test) => !attemptsByTest.has(test.id))
    .map((test) => ({
      id: test.id,
      title: test.title,
      topicId: test.topicId,
      topicTitle: test.topic.title,
      subjectId: test.topic.subjectId,
      subjectName: test.topic.subject.name,
      weekNumber: test.topic.weekNumber,
      questionCount: test._count.questions,
      durationMinutes: test.durationMinutes,
      requiredForMock: test.requiredForMock,
    }));
  const downwardCompleted = tests
    .filter((test) => attemptsByTest.has(test.id))
    .map((test) => {
      const list = attemptsByTest.get(test.id) ?? [];
      const best = list.reduce((max, item) => {
        const summary = serializeAttemptSummary(item);
        return summary.percent !== null && summary.percent > max ? summary.percent : max;
      }, 0);
      return {
        id: test.id,
        title: test.title,
        topicId: test.topicId,
        topicTitle: test.topic.title,
        subjectId: test.topic.subjectId,
        subjectName: test.topic.subject.name,
        bestScore: best,
        attemptCount: list.length,
        lastAttempt: serializeAttemptSummary(list[0]),
      };
    });
  return { pendingTests, completedTests: downwardCompleted };
}

const learningHomeHandler = async (req: any, res: any, next: any) => {
  try {
    const studentId = req.authUser!.id;
    await ensureStudentLearningNotifications(req.authUser!);
    const classId = await getStudentClassId(studentId);
    const [profile, subjectLearning, { pendingTests, completedTests }] = await Promise.all([
      prisma.user.findUnique({
        where: { id: studentId },
        select: {
          id: true,
          fullName: true,
          email: true,
          studentProfile: { select: { class: { select: { id: true, name: true } } } },
        },
      }),
      getSubjectLearningSummaries(studentId, classId),
      getPendingAndCompletedTests(studentId, classId),
    ]);
    const { subjects, topics, context, progressByTopic } = subjectLearning;

    const topicEntries: TopicLearningEntry[] = topics.map((topic) => ({
      topic,
      availability: getTopicAvailability(topic, context.currentWeek),
      progress: progressByTopic.get(topic.id)!,
    }));
    const available = topicEntries.filter((entry) => entry.availability.available);
    const weekly = available.filter(
      (entry) => entry.topic.weekNumber === context.currentWeek || entry.topic.weekNumber === null
    );
    const locked = topicEntries.filter((entry) => !entry.availability.available);

    const [nextLiveSession, recentNotes, recentAttempts] = await Promise.all([
      prisma.classSession.findFirst({
        where: {
          classId,
          type: SessionType.ONLINE,
          status: SessionStatus.SCHEDULED,
          endsAt: { gte: new Date() },
        },
        include: { subject: true, teacher: { select: { id: true, fullName: true } } },
        orderBy: { startsAt: 'asc' },
      }),
      prisma.topicNote.findMany({
        where: { isPublished: true, topic: { isPublished: true, classId } },
        include: {
          topic: {
            select: {
              id: true,
              title: true,
              weekNumber: true,
              releaseDate: true,
              isPublished: true,
              classId: true,
              subjectId: true,
              subject: { select: { id: true, name: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 12,
      }),
      prisma.attempt.findMany({
        where: {
          studentId,
          status: { in: [AttemptStatus.SUBMITTED, AttemptStatus.GRADED] },
          OR: [{ practiceTestId: { not: null } }, { topicMockId: { not: null } }],
        },
        include: {
          practiceTest: { include: { topic: { include: { subject: { select: { id: true, name: true } } } } } },
          topicMock: { include: { topic: { include: { subject: { select: { id: true, name: true } } } } } },
        },
        orderBy: { submittedAt: 'desc' },
        take: 5,
      }),
    ]);

    // Only reveal notes from topics available to this student.
    const availableTopicIds = new Set(available.map((entry) => entry.topic.id));
    const notes = recentNotes
      .filter((note) => availableTopicIds.has(note.topicId) && getTopicAvailability(note.topic, context.currentWeek).available)
      .slice(0, 5)
      .map((note) => ({
        id: note.id,
        title: note.title,
        topicId: note.topicId,
        topicTitle: note.topic.title,
        subjectId: note.topic.subjectId,
        subjectName: note.topic.subject.name,
        createdAt: note.createdAt,
      }));

    const recentResults = recentAttempts
      .map((attempt) => {
        const parent = attempt.practiceTest ?? attempt.topicMock;
        const topic = attempt.practiceTest?.topic ?? attempt.topicMock?.topic;
        const scored = Number(attempt.scoredMarks ?? 0);
        const total = Number(attempt.totalMarks ?? 0);
        return {
          id: attempt.id,
          kind: attempt.practiceTestId ? 'practice_test' : 'topic_mock',
          title: parent?.title ?? 'Learning test',
          topicId: topic?.id ?? null,
          topicTitle: topic?.title ?? '',
          subjectName: topic?.subject.name ?? '',
          scoredMarks: scored,
          totalMarks: total,
          percent: total > 0 ? Math.round((scored / total) * 100) : 0,
          passed: attempt.passed,
          submittedAt: attempt.submittedAt,
        };
      })
      .filter((result) => result.topicId && availableTopicIds.has(result.topicId));

    const currentWeekTopicIds = new Set(weekly.map((entry) => entry.topic.id));
    const completedAvailable = available.filter((entry) => entry.progress.isCompleted).length;
    const weeklyCompleted = weekly.filter((entry) => entry.progress.isCompleted).length;

    res.status(200).json({
      student: {
        id: profile?.id ?? studentId,
        fullName: profile?.fullName ?? req.authUser!.fullName,
        email: profile?.email ?? req.authUser!.email,
        className: profile?.studentProfile?.class?.name ?? req.authUser!.className,
        classId,
      },
      academic: {
        session: context.session ? { id: context.session.id, name: context.session.name, startDate: context.session.startDate, endDate: context.session.endDate } : null,
        term: context.term
          ? { id: context.term.id, name: context.term.name, startDate: context.term.startDate, endDate: context.term.endDate, weekCount: context.term.weekCount }
          : null,
        currentWeek: context.currentWeek,
        totalWeeks: context.totalWeeks,
        weekStartsAt: context.weekStartsAt,
        weekEndsAt: context.weekEndsAt,
      },
      progress: {
        availableTopics: available.length,
        completedTopics: completedAvailable,
        pendingTopics: available.length - completedAvailable,
        overallPercent: available.length > 0 ? Math.round((completedAvailable / available.length) * 100) : 0,
        weeklyTopics: weekly.length,
        weeklyCompleted,
        weeklyPercent: weekly.length > 0 ? Math.round((weeklyCompleted / weekly.length) * 100) : 0,
        lockedTopics: locked.length,
      },
      subjects,
      weeklyTopics: weekly.map((entry) => ({
        id: entry.topic.id,
        title: entry.topic.title,
        description: entry.topic.description,
        subjectId: entry.topic.subjectId,
        subjectName: entry.topic.subject?.name ?? subjects.find((subject) => subject.id === entry.topic.subjectId)?.name ?? '',
        weekNumber: entry.topic.weekNumber,
        estimatedMinutes: entry.topic.estimatedMinutes,
        difficulty: entry.topic.difficulty,
        isCompleted: entry.progress.isCompleted,
        notesRead: entry.progress.notesRead,
        allRequiredTestsCompleted: entry.progress.allRequiredTestsCompleted,
        mockCompleted: entry.progress.mockCompleted,
        bestMockScore: entry.progress.bestMockScore,
        isCurrentWeek: currentWeekTopicIds.has(entry.topic.id),
      })),
      upcomingLiveClass: nextLiveSession ? sanitizeStudentSession(nextLiveSession) : null,
      recentNotes: notes,
      pendingTests: pendingTests.slice(0, 8),
      completedTests: completedTests.slice(0, 5),
      recentResults,
    });
  } catch (error) {
    next(error);
  }
};

router.get('/learning/home', learningHomeHandler);
router.get('/home', learningHomeHandler);

router.get('/subjects', async (req, res, next) => {
  try {
    const studentId = req.authUser!.id;
    const { classId, context } = await getContextForStudent(studentId);
    const { subjects } = await getSubjectLearningSummaries(studentId, classId);
    res.status(200).json({ subjects, currentWeek: context.currentWeek, totalWeeks: context.totalWeeks });
  } catch (error) {
    next(error);
  }
});

router.get('/subjects/:subjectId', async (req, res, next) => {
  try {
    const studentId = req.authUser!.id;
    const subjectId = String(req.params.subjectId);
    const { classId, context } = await getContextForStudent(studentId);
    const subject = await prisma.subject.findUnique({ where: { id: subjectId } });
    if (!subject) throw new HttpError(404, 'SUBJECT_NOT_FOUND', 'Subject not found.');

    const topics = await prisma.topic.findMany({
      where: { classId, subjectId, isPublished: true },
      orderBy: [{ weekNumber: 'asc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    if (topics.length === 0) {
      throw new HttpError(404, 'SUBJECT_NOT_FOUND', 'No published topics are available for this subject yet.');
    }

    const progressByTopic = await getTopicProgressSummaries(studentId, topics);
    const entries: {
      id: string;
      title: string;
      description: string | null;
      weekNumber: number | null;
      estimatedMinutes: number | null;
      difficulty: string;
      sortOrder: number;
      availability: ReturnType<typeof getTopicAvailability>;
      progress: TopicProgressSummary;
    }[] = topics.map((topic) => {
      const availability = getTopicAvailability(topic, context.currentWeek);
      return {
        id: topic.id,
        title: topic.title,
        description: availability.available ? topic.description : null,
        weekNumber: topic.weekNumber,
        estimatedMinutes: topic.estimatedMinutes,
        difficulty: topic.difficulty,
        sortOrder: topic.sortOrder,
        availability,
        progress: progressByTopic.get(topic.id)!,
      };
    });

    const weekMap = new Map<number, typeof entries>();
    for (const entry of entries) {
      const week = entry.weekNumber ?? 1;
      const list = weekMap.get(week) ?? [];
      list.push(entry);
      weekMap.set(week, list);
    }
    const weeks = [...weekMap.entries()]
      .sort(([a], [b]) => a - b)
      .map(([weekNumber, weekEntries]) => ({
        weekNumber,
        isCurrentWeek: weekNumber === context.currentWeek,
        isFutureWeek: weekNumber > context.currentWeek,
        topics: weekEntries.map((entry) => ({
          ...entry,
          isCompleted: entry.progress.isCompleted,
          progress: {
            notesRead: entry.progress.notesRead,
            allRequiredTestsCompleted: entry.progress.allRequiredTestsCompleted,
            mockCompleted: entry.progress.mockCompleted,
            bestMockScore: entry.progress.bestMockScore,
            isCompleted: entry.progress.isCompleted,
          },
        })),
      }));

    const available = entries.filter((entry) => entry.availability.available);
    const completed = available.filter((entry) => entry.progress.isCompleted).length;

    res.status(200).json({
      subject: {
        id: subject.id,
        name: subject.name,
        shortDesc: subject.shortDesc,
        color: subject.color,
        bg: subject.bg,
        iconName: subject.iconName,
      },
      currentWeek: context.currentWeek,
      totalWeeks: context.totalWeeks,
      weeks,
      progress: {
        totalTopics: entries.length,
        availableTopics: available.length,
        completedTopics: completed,
        progressPercent: available.length > 0 ? Math.round((completed / available.length) * 100) : 0,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/topics/:topicId', async (req, res, next) => {
  try {
    const studentId = req.authUser!.id;
    const { topic, context, availability } = await getTopicForStudent(studentId, String(req.params.topicId));
    const progress = await syncTopicProgress(studentId, topic.id, { persist: false });
    const testIds = topic.practiceTests.map((test) => test.id);
    const attempts = await prisma.attempt.findMany({
      where: {
        studentId,
        status: { in: [AttemptStatus.SUBMITTED, AttemptStatus.GRADED] },
        OR: [
          ...(testIds.length ? [{ practiceTestId: { in: testIds } }] : []),
          ...(topic.mock ? [{ topicMockId: topic.mock.id }] : []),
        ],
      },
      select: attemptSummarySelect,
      orderBy: { submittedAt: 'desc' },
    });

    const testAttempts = new Map<string, any[]>();
    const mockAttempts: any[] = [];
    for (const attempt of attempts) {
      const summary = serializeAttemptSummary(attempt);
      if (attempt.practiceTestId) {
        const list = testAttempts.get(attempt.practiceTestId) ?? [];
        list.push(summary);
        testAttempts.set(attempt.practiceTestId, list);
      } else if (attempt.topicMockId) {
        mockAttempts.push(summary);
      }
    }

    const bestFor = (list: any[]) =>
      list.reduce((best, entry) => (entry.percent !== null && entry.percent > (best?.percent ?? -1) ? entry : best), null as any);

    const practiceTests = topic.practiceTests.map((test) => {
      const list = testAttempts.get(test.id) ?? [];
      const best = bestFor(list);
      return {
        id: test.id,
        title: test.title,
        description: test.description,
        instructions: test.instructions,
        durationMinutes: test.durationMinutes,
        requiredForMock: test.requiredForMock,
        questionCount: test._count.questions,
        attemptCount: list.length,
        isCompleted: list.length > 0 && progress.completedRequiredTestIds.includes(test.id)
          ? true
          : list.length > 0,
        bestScore: best?.percent ?? null,
        bestAttemptId: best?.id ?? null,
        lastAttemptId: list[0]?.id ?? null,
        attempts: list.map((attempt) => ({
          id: attempt.id,
          scoredMarks: attempt.scoredMarks,
          totalMarks: attempt.totalMarks,
          percent: attempt.percent,
          status: attempt.status,
          submittedAt: attempt.submittedAt,
          passed: attempt.passed,
        })),
      };
    });

    const mockAttemptSummary = bestFor(mockAttempts);
    const mockLocked = !progress.allRequiredTestsCompleted;
    const mock = topic.mock
      ? {
          id: topic.mock.id,
          title: topic.mock.title,
          description: topic.mock.description,
          instructions: topic.mock.instructions,
          durationMinutes: topic.mock.durationMinutes,
          passingScore: topic.mock.passingScore,
          questionCount: topic.mock._count.questions,
          isPublished: topic.mock.isPublished,
          locked: mockLocked,
          unlocked: !mockLocked && topic.mock.isPublished,
          completed: progress.mockCompleted,
          bestScore: progress.bestMockScore,
          bestAttempt: mockAttemptSummary,
          attempts: mockAttempts,
        }
      : null;

    res.status(200).json({
      topic: {
        id: topic.id,
        classId: topic.classId,
        subjectId: topic.subjectId,
        title: topic.title,
        description: topic.description,
        difficulty: topic.difficulty,
        estimatedMinutes: topic.estimatedMinutes,
        learningObjective: topic.learningObjective,
        weekNumber: topic.weekNumber,
        releaseDate: topic.releaseDate,
        isPublished: topic.isPublished,
        className: topic.class.name,
        subject: topic.subject,
        availability,
      },
      notes: topic.notes.map((note) => ({
        id: note.id,
        title: note.title,
        content: note.content,
        examples: Array.isArray(note.examples) ? note.examples : [],
        importantPoints: Array.isArray(note.importantPoints) ? note.importantPoints : [],
        imageUrl: note.imageUrl,
        sortOrder: note.sortOrder,
        createdAt: note.createdAt,
      })),
      progress: {
        ...progress,
        mockLocked,
        remainingRequiredTests: progress.requiredTestIds.filter(
          (id) => !progress.completedRequiredTestIds.includes(id)
        ),
      },
      practiceTests,
      mock,
      currentWeek: context.currentWeek,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/topics/:topicId/notes/read', async (req, res, next) => {
  try {
    const studentId = req.authUser!.id;
    const { topic } = await getTopicForStudent(studentId, String(req.params.topicId));
    const existing = await prisma.topicProgress.findUnique({
      where: { studentId_topicId: { studentId, topicId: topic.id } },
    });
    const now = new Date();
    await prisma.topicProgress.upsert({
      where: { studentId_topicId: { studentId, topicId: topic.id } },
      create: { studentId, topicId: topic.id, notesReadAt: now },
      update: { notesReadAt: existing?.notesReadAt ?? now },
    });
    const progress = await syncTopicProgress(studentId, topic.id, { persist: true, now });
    res.status(200).json({ progress });
  } catch (error) {
    next(error);
  }
});

async function startAttempt(req: any, res: any, kind: AttemptKind) {
  const studentId = req.authUser!.id as string;
  const id = kind === 'practice' ? String(req.params.testId) : String(req.params.mockId);
  const body = startSchema.parse(req.body ?? {});
  const classId = await getStudentClassId(studentId);
  const context = await getAcademicContext();

  const test =
    kind === 'practice'
      ? await prisma.practiceTest.findUnique({
          where: { id },
          include: {
            topic: { include: { subject: { select: { id: true, name: true } } } },
            questions: { where: { isPublished: true }, orderBy: { createdAt: 'asc' } },
          },
        })
      : await prisma.topicMock.findUnique({
          where: { id },
          include: {
            topic: { include: { subject: { select: { id: true, name: true } } } },
            questions: { where: { isPublished: true }, orderBy: { createdAt: 'asc' } },
          },
        });

  if (!test) {
    throw new HttpError(404, kind === 'practice' ? 'PRACTICE_TEST_NOT_FOUND' : 'TOPIC_MOCK_NOT_FOUND', kind === 'practice' ? 'Practice test not found.' : 'Topic mock not found.');
  }
  if (test.topic.classId !== classId) {
    throw new HttpError(404, kind === 'practice' ? 'PRACTICE_TEST_NOT_FOUND' : 'TOPIC_MOCK_NOT_FOUND', 'Test not found.');
  }
  const topic = test.topic;
  const availability = getTopicAvailability(topic, context.currentWeek);
  if (!availability.available) {
    throw new HttpError(403, 'TOPIC_LOCKED', unavailableTopicMessage(topic, context.currentWeek));
  }
  if (!test.isPublished) {
    throw new HttpError(404, kind === 'practice' ? 'PRACTICE_TEST_NOT_FOUND' : 'TOPIC_MOCK_NOT_FOUND', 'This test is not available yet.');
  }
  if (test.questions.length === 0) {
    throw new HttpError(400, 'TEST_HAS_NO_QUESTIONS', 'This test does not have any published questions yet.');
  }

  if (body.idempotencyKey) {
    const existingByKey = await prisma.attempt.findUnique({
      where: { studentId_idempotencyKey: { studentId, idempotencyKey: body.idempotencyKey } },
      select: { id: true },
    });
    if (existingByKey) {
      const loaded = await loadAttemptWithAccess(studentId, existingByKey.id);
      res.status(200).json({ attempt: serializeAttemptFromRecord(loaded) });
      return;
    }
  }

  if (kind === 'mock') {
    const progress = await syncTopicProgress(studentId, topic.id, { persist: false });
    const completedAttempt = await prisma.attempt.findFirst({
      where: {
        studentId,
        topicMockId: test.id,
        status: { in: [AttemptStatus.SUBMITTED, AttemptStatus.GRADED] },
      },
      select: { id: true, scoredMarks: true, totalMarks: true, submittedAt: true },
    });
    if (progress.mockCompleted || completedAttempt) {
      throw new HttpError(409, 'MOCK_ALREADY_COMPLETED', 'You have already completed this topic mock. Each mock can be taken once.');
    }
    if (!progress.allRequiredTestsCompleted) {
      const remaining = await prisma.practiceTest.findMany({
        where: {
          id: { in: progress.requiredTestIds.filter((testId) => !progress.completedRequiredTestIds.includes(testId)) },
        },
        select: { id: true, title: true },
      });
      throw new HttpError(
        403,
        'MOCK_LOCKED',
        'Complete all required practice tests before starting the topic mock.',
        { remainingTests: remaining }
      );
    }
  }

  const existingInProgress = await prisma.attempt.findFirst({
    where: {
      studentId,
      ...(kind === 'practice' ? { practiceTestId: test.id } : { topicMockId: test.id }),
      status: AttemptStatus.IN_PROGRESS,
    },
    orderBy: { startedAt: 'desc' },
    select: { id: true },
  });
  if (existingInProgress) {
    const loaded = await loadAttemptWithAccess(studentId, existingInProgress.id);
    res.status(200).json({ attempt: serializeAttemptFromRecord(loaded) });
    return;
  }

  const questions = test.questions.map((question) => ({
    id: question.id,
    prompt: question.prompt,
    type: question.type,
    options: question.options,
    correctAnswer: question.correctAnswer,
    explanation: question.explanation,
    difficulty: question.difficulty,
  }));
  const snapshot = buildQuestionSnapshot(questions);
  const total = snapshot.reduce((sum, question) => sum + question.marks, 0);
  const created = await prisma.attempt.create({
    data: {
      studentId,
      ...(kind === 'practice' ? { practiceTestId: test.id } : { topicMockId: test.id }),
      mode: kind === 'practice' ? AttemptMode.PRACTICE : AttemptMode.TOPIC_MOCK,
      status: AttemptStatus.IN_PROGRESS,
      attemptSnapshot: snapshot as unknown as Prisma.InputJsonValue,
      totalMarks: total,
      idempotencyKey: body.idempotencyKey ?? null,
    },
  });
  const loaded = await loadAttemptWithAccess(studentId, created.id);
  res.status(201).json({ attempt: serializeAttemptFromRecord(loaded) });
}

router.post('/practice-tests/:testId/attempts', async (req, res, next) => {
  try {
    await startAttempt(req, res, 'practice');
  } catch (error) {
    next(error);
  }
});

router.post('/topic-mocks/:mockId/attempts', async (req, res, next) => {
  try {
    await startAttempt(req, res, 'mock');
  } catch (error) {
    next(error);
  }
});

async function assertAttemptForKind(attemptId: string, studentId: string, kind: AttemptKind) {
  const attempt = await prisma.attempt.findFirst({
    where: { id: attemptId, studentId },
    include: { answers: { select: { questionId: true, selectedAnswer: true } } },
  });
  if (!attempt) throw new HttpError(404, 'ATTEMPT_NOT_FOUND', 'Attempt not found.');
  if (kind === 'practice' && !attempt.practiceTestId) {
    throw new HttpError(404, 'ATTEMPT_NOT_FOUND', 'Practice attempt not found.');
  }
  if (kind === 'mock' && !attempt.topicMockId) {
    throw new HttpError(404, 'ATTEMPT_NOT_FOUND', 'Mock attempt not found.');
  }
  return attempt;
}

async function saveAnswer(req: any, res: any, kind: AttemptKind) {
  const studentId = req.authUser!.id as string;
  const attemptId = String(req.params.attemptId);
  const body = z
    .object({
      questionId: z.string().trim().min(1),
      selectedAnswer: selectedAnswerSchema,
    })
    .parse(req.body ?? {});
  const attempt = await assertAttemptForKind(attemptId, studentId, kind);
  if (attempt.status !== AttemptStatus.IN_PROGRESS) {
    throw new HttpError(409, 'ATTEMPT_ALREADY_SUBMITTED', 'This attempt has already been submitted.');
  }
  const snapshot = parseSnapshot(attempt.attemptSnapshot);
  if (!snapshot.some((question) => question.id === body.questionId)) {
    throw new HttpError(400, 'QUESTION_NOT_IN_ATTEMPT', 'This question is not part of the attempt.');
  }
  const selectedAnswer = toStoredAnswer(body.selectedAnswer);
  const saved = await prisma.answer.upsert({
    where: { attemptId_questionId: { attemptId: attempt.id, questionId: body.questionId } },
    create: {
      attemptId: attempt.id,
      questionId: body.questionId,
      selectedAnswer,
      answeredAt: new Date(),
    },
    update: { selectedAnswer, answeredAt: new Date() },
  });
  res.status(200).json({
    answer: {
      questionId: saved.questionId,
      selectedAnswer: saved.selectedAnswer,
      answeredAt: saved.answeredAt,
    },
  });
}

router.post('/practice-attempts/:attemptId/answers', async (req, res, next) => {
  try {
    await saveAnswer(req, res, 'practice');
  } catch (error) {
    next(error);
  }
});

router.post('/topic-mock-attempts/:attemptId/answers', async (req, res, next) => {
  try {
    await saveAnswer(req, res, 'mock');
  } catch (error) {
    next(error);
  }
});

async function submitAttempt(req: any, res: any, kind: AttemptKind) {
  const studentId = req.authUser!.id as string;
  const attemptId = String(req.params.attemptId);
  const body = submitSchema.parse(req.body ?? {});
  const attempt = await assertAttemptForKind(attemptId, studentId, kind);
  if (attempt.status !== AttemptStatus.IN_PROGRESS) {
    const loaded = await loadAttemptWithAccess(studentId, attempt.id);
    res.status(200).json({ attempt: serializeAttemptFromRecord(loaded) });
    return;
  }

  const snapshot = parseSnapshot(attempt.attemptSnapshot);
  const snapshotIds = new Set(snapshot.map((question) => question.id));
  if (body.answers) {
    for (const answer of body.answers) {
      if (!snapshotIds.has(answer.questionId)) {
        throw new HttpError(400, 'QUESTION_NOT_IN_ATTEMPT', 'An answer refers to a question outside this attempt.');
      }
    }
  }

  const incoming = new Map(
    (body.answers ?? []).map((answer) => [answer.questionId, toStoredAnswer(answer.selectedAnswer)])
  );
  const answersByQuestion = toAnswerMap(attempt.answers);
  for (const [questionId, selectedAnswer] of incoming.entries()) {
    answersByQuestion.set(questionId, selectedAnswer);
  }
  const graded = gradeSnapshot(snapshot, answersByQuestion);
  const now = new Date();
  let passingScore = 50;
  if (kind === 'mock' && attempt.topicMockId) {
    const mock = await prisma.topicMock.findUnique({
      where: { id: attempt.topicMockId },
      select: { passingScore: true },
    });
    if (mock) passingScore = mock.passingScore;
  }
  const passed = graded.percent >= passingScore;
  const durationSeconds = Math.max(0, Math.round((now.getTime() - attempt.startedAt.getTime()) / 1000));

  await prisma.$transaction([
    ...(body.answers ?? []).map((answer) =>
      prisma.answer.upsert({
        where: { attemptId_questionId: { attemptId: attempt.id, questionId: answer.questionId } },
        create: {
          attemptId: attempt.id,
          questionId: answer.questionId,
          selectedAnswer: toStoredAnswer(answer.selectedAnswer),
          answeredAt: now,
        },
        update: { selectedAnswer: toStoredAnswer(answer.selectedAnswer), answeredAt: now },
      })
    ),
    prisma.attempt.update({
      where: { id: attempt.id },
      data: {
        status: AttemptStatus.GRADED,
        submittedAt: now,
        scoredMarks: graded.scoredMarks,
        totalMarks: graded.totalMarks,
        passed,
        durationSeconds,
      },
    }),
  ]);

  const loaded = await loadAttemptWithAccess(studentId, attempt.id);
  const topicId = metaForAttempt(loaded).topicId;
  await syncTopicProgress(studentId, topicId, { persist: true, now });

  res.status(200).json({ attempt: serializeAttemptFromRecord(loaded) });
}

router.post('/practice-attempts/:attemptId/submit', async (req, res, next) => {
  try {
    await submitAttempt(req, res, 'practice');
  } catch (error) {
    next(error);
  }
});

router.post('/topic-mock-attempts/:attemptId/submit', async (req, res, next) => {
  try {
    await submitAttempt(req, res, 'mock');
  } catch (error) {
    next(error);
  }
});

router.get('/learning-results', async (req, res, next) => {
  try {
    const attempts = await prisma.attempt.findMany({
      where: {
        studentId: req.authUser!.id,
        status: { in: [AttemptStatus.SUBMITTED, AttemptStatus.GRADED] },
        OR: [{ practiceTestId: { not: null } }, { topicMockId: { not: null } }],
      },
      include: {
        practiceTest: {
          include: { topic: { include: { subject: { select: { id: true, name: true } } } } },
        },
        topicMock: {
          include: { topic: { include: { subject: { select: { id: true, name: true } } } } },
        },
      },
      orderBy: { submittedAt: 'desc' },
      take: 100,
    });

    const results = attempts
      .map((attempt) => {
        const parent = attempt.practiceTest ?? attempt.topicMock;
        const topic = attempt.practiceTest?.topic ?? attempt.topicMock?.topic;
        const scored = Number(attempt.scoredMarks ?? 0);
        const total = Number(attempt.totalMarks ?? 0);
        return {
          id: attempt.id,
          kind: attempt.practiceTestId ? 'practice_test' : 'topic_mock',
          title: parent?.title ?? 'Learning test',
          topicId: topic?.id ?? null,
          topicTitle: topic?.title ?? '',
          subjectId: topic?.subject.id ?? null,
          subjectName: topic?.subject.name ?? '',
          scoredMarks: scored,
          totalMarks: total,
          percent: total > 0 ? Math.round((scored / total) * 100) : 0,
          passed: attempt.passed,
          submittedAt: attempt.submittedAt,
          durationSeconds: attempt.durationSeconds,
        };
      })
      .filter((result) => result.topicId);

    res.status(200).json({
      results,
      summary: {
        totalAttempts: results.length,
        practiceTests: results.filter((result) => result.kind === 'practice_test').length,
        topicMocks: results.filter((result) => result.kind === 'topic_mock').length,
        averagePercent:
          results.length > 0
            ? Math.round(results.reduce((sum, result) => sum + result.percent, 0) / results.length)
            : 0,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/learning-attempts/:attemptId', async (req, res, next) => {
  try {
    const attempt = await loadAttemptWithAccess(req.authUser!.id, String(req.params.attemptId));
    if (!attempt.practiceTestId && !attempt.topicMockId) {
      throw new HttpError(404, 'ATTEMPT_NOT_FOUND', 'Learning attempt not found.');
    }
    res.status(200).json({ attempt: serializeAttemptFromRecord(attempt) });
  } catch (error) {
    next(error);
  }
});

router.get('/live-classes', async (req, res, next) => {
  try {
    const studentId = req.authUser!.id;
    await ensureStudentLearningNotifications(req.authUser!);
    const classId = await getStudentClassId(studentId);
    const now = new Date();
    const include = {
      subject: { select: { id: true, name: true, iconName: true, color: true, bg: true } },
      teacher: { select: { id: true, fullName: true } },
      topic: { select: { id: true, title: true, weekNumber: true } },
    } as const;

    const [upcomingSessions, historySessions] = await Promise.all([
      prisma.classSession.findMany({
        where: {
          classId,
          type: SessionType.ONLINE,
          status: SessionStatus.SCHEDULED,
          endsAt: { gte: now },
        },
        include,
        orderBy: { startsAt: 'asc' },
        take: 50,
      }),
      prisma.classSession.findMany({
        where: {
          classId,
          type: SessionType.ONLINE,
          OR: [{ status: { in: [SessionStatus.CANCELLED, SessionStatus.COMPLETED] } }, { endsAt: { lt: now } }],
        },
        include,
        orderBy: { startsAt: 'desc' },
        take: 25,
      }),
    ]);

    res.status(200).json({
      upcoming: upcomingSessions.map((session) => sanitizeStudentSession(session, now)),
      history: historySessions.map((session) => sanitizeStudentSession(session, now)),
    });
  } catch (error) {
    next(error);
  }
});

export default router;
