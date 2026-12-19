import {
  AttemptStatus,
  Difficulty,
  Prisma,
  QuestionType,
  SessionStatus,
  SessionType,
} from '@prisma/client';
import { prisma } from '../db/prisma.js';
import { HttpError } from '../middleware/errorHandler.js';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export type TopicAvailability = {
  available: boolean;
  status: 'available' | 'locked' | 'unpublished';
  reason: 'published' | 'unpublished' | 'scheduled_release' | 'future_week';
  releaseAt: string | null;
};

export function getTopicAvailability(
  topic: Pick<{ isPublished: boolean; releaseDate: Date | null; weekNumber: number | null }, 'isPublished' | 'releaseDate' | 'weekNumber'>,
  currentWeek: number,
  now = new Date()
): TopicAvailability {
  if (!topic.isPublished) {
    return { available: false, status: 'unpublished', reason: 'unpublished', releaseAt: null };
  }

  if (topic.releaseDate) {
    if (topic.releaseDate.getTime() > now.getTime()) {
      return {
        available: false,
        status: 'locked',
        reason: 'scheduled_release',
        releaseAt: topic.releaseDate.toISOString(),
      };
    }
    return { available: true, status: 'available', reason: 'published', releaseAt: topic.releaseDate.toISOString() };
  }

  if (topic.weekNumber !== null && topic.weekNumber > currentWeek) {
    return { available: false, status: 'locked', reason: 'future_week', releaseAt: null };
  }

  return { available: true, status: 'available', reason: 'published', releaseAt: null };
}

function startOfUtcDay(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export async function getAcademicContext(now = new Date()) {
  const term =
    (await prisma.academicTerm.findFirst({
      where: { isActive: true },
      include: { session: true },
      orderBy: { createdAt: 'asc' },
    })) ??
    (await prisma.academicTerm.findFirst({
      include: { session: true },
      orderBy: { createdAt: 'asc' },
    }));

  if (!term) {
    const today = startOfUtcDay(now);
    return {
      term: null,
      session: null,
      currentWeek: 1,
      totalWeeks: 12,
      weekStartsAt: today,
      weekEndsAt: new Date(today.getTime() + WEEK_MS - DAY_MS),
    };
  }

  const start = startOfUtcDay(term.startDate);
  const rawWeek = Math.floor((startOfUtcDay(now).getTime() - start.getTime()) / WEEK_MS) + 1;
  const currentWeek = Math.min(Math.max(rawWeek, 1), Math.max(term.weekCount, 1));
  const weekStartsAt = new Date(start.getTime() + (currentWeek - 1) * WEEK_MS);
  const weekEndsAt = new Date(weekStartsAt.getTime() + WEEK_MS - DAY_MS);

  return {
    term,
    session: term.session,
    currentWeek,
    totalWeeks: term.weekCount,
    weekStartsAt,
    weekEndsAt,
  };
}

export function normalizeQuestionType(value: unknown): QuestionType | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (normalized === 'MCQ') return QuestionType.MCQ;
  if (normalized === 'TRUE_FALSE' || normalized === 'TRUEFALSE') return QuestionType.TRUE_FALSE;
  if (normalized === 'FILL_BLANK' || normalized === 'FILLBLANK' || normalized === 'FILL_IN_THE_BLANK') {
    return QuestionType.FILL_BLANK;
  }
  return null;
}

export function normalizeDifficulty(value: unknown): Difficulty | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();
  if (normalized === 'beginner' || normalized === 'easy') return Difficulty.BEGINNER;
  if (normalized === 'intermediate' || normalized === 'medium') return Difficulty.INTERMEDIATE;
  if (normalized === 'challenge' || normalized === 'advanced' || normalized === 'hard') {
    return Difficulty.CHALLENGE;
  }
  return null;
}

export function normalizeAnswer(value: unknown) {
  if (value === null || value === undefined) return '';
  return String(value).trim().toLowerCase().replace(/\s+/g, ' ');
}

export function checkAnswer(type: QuestionType | string, correctAnswer: unknown, selectedAnswer: unknown) {
  const typeValue = String(type).toUpperCase();
  if (selectedAnswer === null || selectedAnswer === undefined || String(selectedAnswer).trim() === '') {
    return false;
  }
  if (typeValue === QuestionType.TRUE_FALSE) {
    const normalizeBool = (input: unknown) => {
      const value = String(input).trim().toLowerCase();
      if (value === 'true' || value === 'yes' || value === '1') return 'true';
      if (value === 'false' || value === 'no' || value === '0') return 'false';
      return value;
    };
    return normalizeBool(correctAnswer) === normalizeBool(selectedAnswer);
  }
  return normalizeAnswer(correctAnswer) === normalizeAnswer(selectedAnswer);
}

export type QuestionForSnapshot = {
  id: string;
  prompt: string;
  type: QuestionType | string;
  options: Prisma.JsonValue;
  correctAnswer: string;
  explanation: string | null;
  difficulty: string;
};

export type SnapshotQuestion = {
  id: string;
  prompt: string;
  type: string;
  options: string[];
  correctAnswer: string;
  explanation: string | null;
  difficulty: string;
  marks: number;
};

export function asOptions(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((option) => String(option));
}

export function buildQuestionSnapshot(questions: QuestionForSnapshot[]): SnapshotQuestion[] {
  return questions.map((question) => ({
    id: question.id,
    prompt: question.prompt,
    type: String(question.type).toUpperCase(),
    options: asOptions(question.options),
    correctAnswer: question.correctAnswer,
    explanation: question.explanation ?? null,
    difficulty: question.difficulty,
    marks: 1,
  }));
}

export function parseSnapshot(value: Prisma.JsonValue | unknown): SnapshotQuestion[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    const raw = (item ?? {}) as Record<string, unknown>;
    return {
      id: String(raw.id ?? ''),
      prompt: String(raw.prompt ?? ''),
      type: String(raw.type ?? 'MCQ').toUpperCase(),
      options: asOptions(raw.options),
      correctAnswer: String(raw.correctAnswer ?? ''),
      explanation: raw.explanation === null || raw.explanation === undefined ? null : String(raw.explanation),
      difficulty: String(raw.difficulty ?? 'BEGINNER'),
      marks: Number(raw.marks ?? 1) || 1,
    };
  });
}

export function sanitizeSnapshotQuestions(snapshot: SnapshotQuestion[], answers?: Map<string, string | null>) {
  return snapshot.map((question) => {
    const selectedAnswer = answers?.get(question.id) ?? null;
    return {
      id: question.id,
      prompt: question.prompt,
      type: question.type,
      options: question.options,
      difficulty: question.difficulty,
      marks: question.marks,
      ...(answers
        ? {
            selectedAnswer,
            isCorrect: checkAnswer(question.type, question.correctAnswer, selectedAnswer),
          }
        : {}),
    };
  });
}

export function sanitizeQuestion(question: {
  id: string;
  prompt: string;
  type: QuestionType | string;
  options: Prisma.JsonValue;
  difficulty: Difficulty | string;
  isPublished?: boolean;
  explanation?: string | null;
  correctAnswer?: string;
}) {
  return {
    id: question.id,
    prompt: question.prompt,
    type: String(question.type).toUpperCase(),
    options: asOptions(question.options),
    difficulty: String(question.difficulty).toUpperCase(),
    ...(question.isPublished === undefined ? {} : { isPublished: question.isPublished }),
    ...(question.explanation === undefined ? {} : { explanation: question.explanation }),
  };
}

export type GradeResult = {
  answers: {
    questionId: string;
    selectedAnswer: string | null;
    isCorrect: boolean;
    marksAwarded: number;
  }[];
  scoredMarks: number;
  totalMarks: number;
  percent: number;
};

export function gradeSnapshot(snapshot: SnapshotQuestion[], answersByQuestion: Map<string, string | null>): GradeResult {
  const graded = snapshot.map((question) => {
    const selectedAnswer = answersByQuestion.get(question.id) ?? null;
    const isCorrect = checkAnswer(question.type, question.correctAnswer, selectedAnswer);
    return {
      questionId: question.id,
      selectedAnswer,
      isCorrect,
      marksAwarded: isCorrect ? question.marks : 0,
    };
  });
  const scoredMarks = graded.reduce((sum, answer) => sum + answer.marksAwarded, 0);
  const totalMarks = snapshot.reduce((sum, question) => sum + question.marks, 0);
  return {
    answers: graded,
    scoredMarks,
    totalMarks,
    percent: totalMarks > 0 ? Math.round((scoredMarks / totalMarks) * 100) : 0,
  };
}

export function buildAttemptReview(
  snapshot: SnapshotQuestion[],
  answers: { questionId: string; selectedAnswer: string | null }[],
  scoredMarks: number | null,
  totalMarks: number | null
) {
  const answerMap = new Map(answers.map((answer) => [answer.questionId, answer.selectedAnswer]));
  return {
    scoredMarks: scoredMarks ?? 0,
    totalMarks: totalMarks ?? snapshot.reduce((sum, question) => sum + question.marks, 0),
    percent:
      totalMarks && totalMarks > 0 ? Math.round(((scoredMarks ?? 0) / totalMarks) * 100) : 0,
    questions: snapshot.map((question) => {
      const selectedAnswer = answerMap.get(question.id) ?? null;
      return {
        id: question.id,
        prompt: question.prompt,
        type: question.type,
        options: question.options,
        difficulty: question.difficulty,
        marks: question.marks,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation,
        selectedAnswer,
        isCorrect: checkAnswer(question.type, question.correctAnswer, selectedAnswer),
        marksAwarded: checkAnswer(question.type, question.correctAnswer, selectedAnswer) ? question.marks : 0,
      };
    }),
  };
}

export type TopicProgressSummary = {
  topicId: string;
  notesReadAt: Date | null;
  testsCompletedAt: Date | null;
  mockUnlockedAt: Date | null;
  mockCompletedAt: Date | null;
  completedAt: Date | null;
  bestMockScore: number | null;
  requiredTestIds: string[];
  completedRequiredTestIds: string[];
  allRequiredTestsCompleted: boolean;
  mockIsPublished: boolean;
  mockCompleted: boolean;
  notesRead: boolean;
  isCompleted: boolean;
};

type ProgressSyncRow = {
  notesReadAt: Date | null;
  testsCompletedAt: Date | null;
  mockUnlockedAt: Date | null;
  mockCompletedAt: Date | null;
  completedAt: Date | null;
  bestMockScore: number | null;
};

export async function syncTopicProgress(
  studentId: string,
  topicId: string,
  options: { persist?: boolean; now?: Date } = {}
): Promise<TopicProgressSummary> {
  const { persist = true, now = new Date() } = options;

  const [topic, existing] = await Promise.all([
    prisma.topic.findUnique({
      where: { id: topicId },
      include: {
        practiceTests: { where: { isPublished: true }, select: { id: true, requiredForMock: true } },
        mock: { select: { id: true, isPublished: true } },
      },
    }),
    prisma.topicProgress.findUnique({
      where: { studentId_topicId: { studentId, topicId } },
    }),
  ]);

  if (!topic) {
    throw new HttpError(404, 'TOPIC_NOT_FOUND', 'Topic not found.');
  }

  const requiredTestIds = topic.practiceTests
    .filter((test) => test.requiredForMock)
    .map((test) => test.id);
  const allTestIds = topic.practiceTests.map((test) => test.id);
  const mockIsPublished = Boolean(topic.mock?.isPublished);

  const [testAttempts, mockAttempts] = await Promise.all([
    allTestIds.length > 0
      ? prisma.attempt.findMany({
          where: {
            studentId,
            practiceTestId: { in: allTestIds },
            status: { in: [AttemptStatus.SUBMITTED, AttemptStatus.GRADED] },
          },
          select: { practiceTestId: true },
          distinct: ['practiceTestId'],
        })
      : Promise.resolve([]),
    topic.mock
      ? prisma.attempt.findMany({
          where: {
            studentId,
            topicMockId: topic.mock.id,
            status: { in: [AttemptStatus.SUBMITTED, AttemptStatus.GRADED] },
          },
          select: { scoredMarks: true, totalMarks: true, submittedAt: true },
          orderBy: { submittedAt: 'asc' },
        })
      : Promise.resolve([]),
  ]);

  const completedTestIds = new Set(
    testAttempts.map((attempt) => attempt.practiceTestId).filter((id): id is string => Boolean(id))
  );
  const completedRequiredTestIds = requiredTestIds.filter((id) => completedTestIds.has(id));
  const allRequiredTestsCompleted = requiredTestIds.every((id) => completedTestIds.has(id));
  const testsCompletedAt =
    requiredTestIds.length > 0 && allRequiredTestsCompleted
      ? (existing?.testsCompletedAt ?? now)
      : null;

  const firstMockAttempt = mockAttempts[0];
  const mockCompleted = mockAttempts.length > 0;
  const mockCompletedAt = mockCompleted
    ? (existing?.mockCompletedAt ?? firstMockAttempt?.submittedAt ?? now)
    : null;

  const attemptPercentages = mockAttempts
    .map((attempt) => {
      const total = Number(attempt.totalMarks ?? 0);
      if (total <= 0) return 0;
      return Math.round((Number(attempt.scoredMarks ?? 0) / total) * 100);
    })
    .filter((value) => Number.isFinite(value));
  const bestMockScore =
    mockCompleted && attemptPercentages.length > 0 ? Math.max(...attemptPercentages) : existing?.bestMockScore ?? null;

  const notesReadAt = existing?.notesReadAt ?? null;
  const mockUnlockedAt =
    mockIsPublished && allRequiredTestsCompleted ? (existing?.mockUnlockedAt ?? now) : null;
  const completedAt =
    notesReadAt && allRequiredTestsCompleted ? (existing?.completedAt ?? now) : null;

  const next: ProgressSyncRow = {
    notesReadAt,
    testsCompletedAt,
    mockUnlockedAt,
    mockCompletedAt,
    completedAt,
    bestMockScore,
  };

  if (persist) {
    await prisma.topicProgress.upsert({
      where: { studentId_topicId: { studentId, topicId } },
      create: { studentId, topicId, ...next },
      update: next,
    });
  }

  return {
    topicId,
    ...next,
    requiredTestIds,
    completedRequiredTestIds,
    allRequiredTestsCompleted,
    mockIsPublished,
    mockCompleted,
    notesRead: Boolean(notesReadAt),
    isCompleted: Boolean(completedAt),
  };
}

export async function getTopicProgressSummaries(
  studentId: string,
  topics: { id: string }[],
  options: { now?: Date } = {}
): Promise<Map<string, TopicProgressSummary>> {
  const { now = new Date() } = options;
  const result = new Map<string, TopicProgressSummary>();
  if (topics.length === 0) return result;
  const topicIds = topics.map((topic) => topic.id);

  const [existingRows, tests, mocks, attempts] = await Promise.all([
    prisma.topicProgress.findMany({ where: { studentId, topicId: { in: topicIds } } }),
    prisma.practiceTest.findMany({
      where: { topicId: { in: topicIds }, isPublished: true },
      select: { id: true, topicId: true, requiredForMock: true },
    }),
    prisma.topicMock.findMany({
      where: { topicId: { in: topicIds }, isPublished: true },
      select: { id: true, topicId: true },
    }),
    prisma.attempt.findMany({
      where: {
        studentId,
        status: { in: [AttemptStatus.SUBMITTED, AttemptStatus.GRADED] },
        OR: [
          { practiceTest: { topicId: { in: topicIds } } },
          { topicMock: { topicId: { in: topicIds } } },
        ],
      },
      select: {
        practiceTestId: true,
        topicMockId: true,
        scoredMarks: true,
        totalMarks: true,
        submittedAt: true,
      },
    }),
  ]);

  const existingByTopic = new Map(existingRows.map((row) => [row.topicId, row]));
  const testsByTopic = new Map<string, { id: string; requiredForMock: boolean }[]>();
  for (const test of tests) {
    const list = testsByTopic.get(test.topicId) ?? [];
    list.push({ id: test.id, requiredForMock: test.requiredForMock });
    testsByTopic.set(test.topicId, list);
  }
  const mockByTopic = new Map(mocks.map((mock) => [mock.topicId, mock]));
  const mockTopicById = new Map(mocks.map((mock) => [mock.id, mock.topicId]));
  const testTopicById = new Map(tests.map((test) => [test.id, test.topicId]));

  const completedTestIdsByTopic = new Map<string, Set<string>>();
  const mockAttemptsByTopic = new Map<string, typeof attempts>();
  for (const attempt of attempts) {
    if (attempt.practiceTestId) {
      const topicId = testTopicById.get(attempt.practiceTestId);
      if (topicId) {
        const set = completedTestIdsByTopic.get(topicId) ?? new Set<string>();
        set.add(attempt.practiceTestId);
        completedTestIdsByTopic.set(topicId, set);
      }
    } else if (attempt.topicMockId) {
      const topicId = mockTopicById.get(attempt.topicMockId);
      if (topicId) {
        const list = mockAttemptsByTopic.get(topicId) ?? [];
        list.push(attempt);
        mockAttemptsByTopic.set(topicId, list);
      }
    }
  }

  for (const topic of topics) {
    const existing = existingByTopic.get(topic.id);
    const topicTests = testsByTopic.get(topic.id) ?? [];
    const requiredTestIds = topicTests.filter((test) => test.requiredForMock).map((test) => test.id);
    const completedSet = completedTestIdsByTopic.get(topic.id) ?? new Set<string>();
    const completedRequiredTestIds = requiredTestIds.filter((id) => completedSet.has(id));
    const allRequiredTestsCompleted = requiredTestIds.every((id) => completedSet.has(id));
    const testsCompletedAt =
      requiredTestIds.length > 0 && allRequiredTestsCompleted
        ? (existing?.testsCompletedAt ?? now)
        : null;
    const mockAttempts = mockAttemptsByTopic.get(topic.id) ?? [];
    const mockCompleted = mockAttempts.length > 0;
    const mockCompletedAt = mockCompleted
      ? (existing?.mockCompletedAt ?? mockAttempts[0]?.submittedAt ?? now)
      : null;
    const percentages = mockAttempts
      .map((attempt) => {
        const total = Number(attempt.totalMarks ?? 0);
        if (total <= 0) return 0;
        return Math.round((Number(attempt.scoredMarks ?? 0) / total) * 100);
      })
      .filter((value) => Number.isFinite(value));
    const bestMockScore =
      mockCompleted && percentages.length > 0
        ? Math.max(...percentages)
        : existing?.bestMockScore ?? null;
    const notesReadAt = existing?.notesReadAt ?? null;
    const mockIsPublished = mockByTopic.has(topic.id);
    const mockUnlockedAt =
      mockIsPublished && allRequiredTestsCompleted ? (existing?.mockUnlockedAt ?? now) : null;
    const completedAt =
      notesReadAt && allRequiredTestsCompleted ? (existing?.completedAt ?? now) : null;

    result.set(topic.id, {
      topicId: topic.id,
      notesReadAt,
      testsCompletedAt,
      mockUnlockedAt,
      mockCompletedAt,
      completedAt,
      bestMockScore,
      requiredTestIds,
      completedRequiredTestIds,
      allRequiredTestsCompleted,
      mockIsPublished,
      mockCompleted,
      notesRead: Boolean(notesReadAt),
      isCompleted: Boolean(completedAt),
    });
  }

  return result;
}

export function unavailableTopicMessage(topic: { isPublished: boolean; releaseDate: Date | null; weekNumber: number | null }, currentWeek: number, now = new Date()) {
  const availability = getTopicAvailability(topic, currentWeek, now);
  if (availability.reason === 'unpublished') return 'This topic has not been published yet.';
  if (availability.reason === 'future_week') {
    return `This topic unlocks in Week ${topic.weekNumber ?? currentWeek}.`;
  }
  if (availability.reason === 'scheduled_release' && topic.releaseDate) {
    return `This topic unlocks on ${topic.releaseDate.toISOString()}.`;
  }
  return 'This topic is not available yet.';
}

export function serializeDate(value: Date | string | null | undefined) {
  return value ? new Date(value).toISOString() : null;
}

export {
  AttemptStatus,
  SessionStatus,
  SessionType,
};
