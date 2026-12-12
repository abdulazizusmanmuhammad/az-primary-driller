import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  RotateCcw,
  Star,
  Trophy,
  XCircle,
} from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import StateDisplay from '../../components/ui/StateDisplay';
import { useQuestions } from '../../hooks/useQuestions';
import { useStudentAttempts } from '../../hooks/useStudentAttempts';
import {
  ATTEMPT_MODE_LABELS,
  buildRetakePath,
  formatClock,
  formatDateTime,
} from '../../utils/quiz';
import { ROUTES } from '../../utils/routes';
import '../public/PublicPages.css';
import './StudentPages.css';
import './QuizPages.css';

export default function StudentResultsPage() {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const { getAttemptById, getAttemptAnswers } = useStudentAttempts();
  const { getQuestionById } = useQuestions();

  const attempt = attemptId ? getAttemptById(attemptId) : null;

  if (!attempt) {
    return (
      <StateDisplay
        type="error"
        title="Attempt Not Found"
        message="We could not find that attempt. It may have been cleared from this device."
        actionLabel="Back to History"
        onAction={() => navigate(ROUTES.STUDENT_HISTORY)}
      />
    );
  }

  const savedAnswers = getAttemptAnswers(attempt.id);
  const answerByQuestion = savedAnswers.reduce((map, answer) => {
    map[answer.questionId] = answer;
    return map;
  }, {});

  const questionIds =
    attempt.questionIds?.length > 0
      ? attempt.questionIds
      : savedAnswers.map((answer) => answer.questionId);

  const results = questionIds
    .map((questionId) => {
      const question = getQuestionById(questionId);
      if (!question) return null;
      const answer = answerByQuestion[questionId];
      return {
        question,
        selectedAnswer: answer?.selectedAnswer || '',
        isCorrect: Boolean(answer?.isCorrect),
      };
    })
    .filter(Boolean);

  const totalQuestions = attempt.totalQuestions || questionIds.length;
  const correctCount = attempt.correctCount ?? results.filter((item) => item.isCorrect).length;
  const incorrectCount = Math.max(0, totalQuestions - correctCount);
  const scorePercent = attempt.scorePercent ?? 0;
  const isExam = attempt.mode === 'exam';
  const passed = isExam ? Boolean(attempt.passed) : null;
  const retakePath = buildRetakePath(attempt, ROUTES);

  return (
    <div className="quiz-shell">
      <div className="quiz-topbar">
        <Button to={ROUTES.STUDENT_HISTORY} variant="outline" size="sm">
          <ArrowLeft size={15} aria-hidden="true" />
          Back to History
        </Button>
        <Badge variant="neutral">
          {ATTEMPT_MODE_LABELS[attempt.mode] || 'Learning Attempt'}
        </Badge>
      </div>

      <Card variant="playful">
        <div style={{ textAlign: 'center' }}>
          <Badge variant={passed === false ? 'danger' : 'accent'}>
            {isExam ? (passed ? 'Examination Passed' : 'Examination Not Passed') : 'Attempt Complete'}
          </Badge>
          <h1 style={{ marginTop: 'var(--space-3)', marginBottom: 'var(--space-1)' }}>
            {scorePercent}%
          </h1>
          <p className="text-secondary" style={{ marginBottom: 'var(--space-4)' }}>
            {attempt.examTitle || attempt.topicTitle || 'Learning Practice'}
            {attempt.subjectName ? ` · ${attempt.subjectName}` : ''}
          </p>

          <div className="quiz-summary-grid" style={{ maxWidth: 680, marginInline: 'auto' }}>
            <div>
              <div className="stat-tile__value">{correctCount}</div>
              <span className="stat-tile__label">Correct</span>
            </div>
            <div>
              <div className="stat-tile__value">{incorrectCount}</div>
              <span className="stat-tile__label">Incorrect</span>
            </div>
            <div>
              <div className="stat-tile__value">{totalQuestions}</div>
              <span className="stat-tile__label">Total Questions</span>
            </div>
            <div>
              <div className="stat-tile__value">
                <Star size={22} aria-hidden="true" /> {attempt.starsEarned || 0}
              </div>
              <span className="stat-tile__label">Stars Earned</span>
            </div>
          </div>

          <div
            className="quiz-meta"
            style={{ justifyContent: 'center', marginTop: 'var(--space-4)' }}
          >
            {isExam && (
              <span className="quiz-meta__item">
                <Trophy size={15} aria-hidden="true" />
                Passing marks: {attempt.passingMarks ?? 0}
              </span>
            )}
            <span className="quiz-meta__item">
              <Clock size={15} aria-hidden="true" />
              {formatClock(attempt.durationSeconds || 0)}
            </span>
            <span className="quiz-meta__item">{formatDateTime(attempt.completedAt)}</span>
          </div>

          <div
            className="quiz-actions"
            style={{ justifyContent: 'center', marginTop: 'var(--space-5)' }}
          >
            <Button to={retakePath} variant="primary">
              <RotateCcw size={16} aria-hidden="true" />
              Try Again
            </Button>
            <Button to={ROUTES.STUDENT_HISTORY} variant="outline">
              View History
            </Button>
            <Button to={ROUTES.STUDENT_CLASSES} variant="ghost">
              Learning Hub
            </Button>
          </div>
        </div>
      </Card>

      <section aria-labelledby="results-review-heading">
        <h2 id="results-review-heading" style={{ marginBottom: 'var(--space-3)' }}>
          Question Review
        </h2>

        {results.length === 0 ? (
          <StateDisplay
            type="empty"
            title="No review data available"
            message="The questions for this attempt are no longer available, but your score has been saved."
          />
        ) : (
          <div className="quiz-review-list">
            {results.map(({ question, selectedAnswer, isCorrect }, resultIndex) => (
              <div key={question.id} className="quiz-review-item">
                <div className="quiz-review-item__head">
                  <div>
                    <Badge variant="neutral">Question {resultIndex + 1}</Badge>
                    <p className="quiz-question" style={{ fontSize: 'var(--text-base)', marginBottom: 0 }}>
                      {question.question}
                    </p>
                  </div>
                  <Badge variant={isCorrect ? 'secondary' : 'danger'}>
                    {isCorrect ? (
                      <>
                        <CheckCircle2 size={12} aria-hidden="true" />
                        Correct
                      </>
                    ) : (
                      <>
                        <XCircle size={12} aria-hidden="true" />
                        Incorrect
                      </>
                    )}
                  </Badge>
                </div>

                <div className="quiz-review-item__answers">
                  <span>
                    <strong>Your answer:</strong>{' '}
                    {selectedAnswer || <em>Not answered</em>}
                  </span>
                  {!isCorrect && (
                    <span>
                      <strong>Correct answer:</strong> {question.correctAnswer}
                    </span>
                  )}
                  {question.explanation && (
                    <span className="text-secondary">{question.explanation}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
