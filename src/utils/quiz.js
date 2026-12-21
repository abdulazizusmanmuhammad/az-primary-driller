/**
 * Shared helpers for the student learning engine (practice, challenge, exams).
 */

export const ATTEMPT_MODE_LABELS = {
  practice: 'Practice Mode',
  challenge: 'Topic Challenge',
  exam: 'Mock Examination',
  topic_mock: 'Topic Mock',
};

export function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds || 0));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function starsForScore(scorePercent) {
  return Math.round((Math.max(0, Math.min(100, scorePercent)) / 100) * 5);
}

/**
 * Evaluates a question set against a map of answers keyed by question id.
 * `answerMap[questionId]` may be a string or `{ selectedAnswer }`.
 */
export function evaluateAnswers(questions, answerMap = {}) {
  let correctCount = 0;
  const results = questions.map((question) => {
    const raw = answerMap[question.id];
    const selectedAnswer =
      typeof raw === 'string' ? raw : raw?.selectedAnswer ?? '';
    const isCorrect = Boolean(selectedAnswer) && selectedAnswer === question.correctAnswer;
    if (isCorrect) correctCount += 1;
    return { question, selectedAnswer, isCorrect };
  });

  const totalQuestions = questions.length;
  const scorePercent = totalQuestions
    ? Math.round((correctCount / totalQuestions) * 100)
    : 0;

  return { results, correctCount, totalQuestions, scorePercent };
}

/**
 * Builds a retake link for an attempt, falling back to the learning hub.
 */
export function buildRetakePath(attempt, routes) {
  if (!attempt) return routes.STUDENT_CLASSES;
  if (attempt.mode === 'exam' && attempt.examId) {
    return routes.STUDENT_EXAM.replace(':examId', attempt.examId);
  }
  if (attempt.classId && attempt.subjectId && attempt.topicId) {
    const template = attempt.mode === 'challenge' ? routes.STUDENT_CHALLENGE : routes.STUDENT_PRACTICE;
    return template
      .replace(':classId', attempt.classId)
      .replace(':subjectId', attempt.subjectId)
      .replace(':topicId', attempt.topicId);
  }
  return routes.STUDENT_CLASSES;
}
