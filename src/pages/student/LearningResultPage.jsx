import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  RotateCcw,
  Target,
  Trophy,
  XCircle,
} from 'lucide-react';
import { api } from '../../api/client';
import {
  formatDuration,
  formatLearningDateTime,
} from '../../components/learning/LearningUtils';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import StateDisplay from '../../components/ui/StateDisplay';
import '../learning/LearningPages.css';

export default function LearningResultPage() {
  const { attemptId } = useParams();
  const { data, isLoading, error } = useQuery({
    queryKey: ['student', 'learning', 'result', attemptId],
    queryFn: () => api.get(`/student/learning-attempts/${attemptId}`),
    enabled: Boolean(attemptId),
  });

  if (isLoading) {
    return <StateDisplay type="loading" title="Loading your result…" />;
  }

  if (error) {
    return (
      <div className="learning-page">
        <Alert variant="error" title="Could not load this result">
          {error.message || 'Please return to your topic and try again.'}
        </Alert>
        <Button to="/student" variant="outline">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to dashboard
        </Button>
      </div>
    );
  }

  const attempt = data.attempt;
  const questions = attempt.questions ?? [];
  const correctCount = questions.filter((question) => question.isCorrect).length;
  const isMock = attempt.kind === 'topic_mock';
  const passed = Boolean(attempt.passed);
  const resultCopy = passed
    ? isMock
      ? 'You passed the topic mock. Excellent work!'
      : 'Great practice — you are building strong skills.'
    : isMock
      ? 'The mock is complete. Review the explanations, then ask your teacher for support on the tricky questions.'
      : 'Good effort. Review the explanations and try the practice test again when you are ready.';

  if (attempt.status === 'in_progress') {
    const resumeKind = isMock ? 'mock' : 'practice';
    const testId = isMock ? attempt.topicMockId : attempt.practiceTestId;
    return (
      <div className="learning-page">
        <Alert variant="info" title="This test is still in progress">
          Continue where you left off, or submit your answers when you are ready.
        </Alert>
        <div className="learning-actions">
          <Button
            to={`/student/learning-tests/${resumeKind}/${testId}`}
            variant="primary"
          >
            Continue test
            <ArrowRight size={16} aria-hidden="true" />
          </Button>
          <Button to={`/student/topics/${attempt.topicId}`} variant="outline">
            <ArrowLeft size={16} aria-hidden="true" />
            Back to topic
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="learning-page">
      <section className={`result-hero ${passed ? '' : 'result-hero--retry'}`.trim()}>
        <span className="learning-pill">
          {isMock ? 'Topic mock result' : 'Practice test result'}
        </span>
        <div className="result-score">
          {attempt.percent}
          <small>%</small>
        </div>
        <h1>{passed ? 'Well done!' : 'Keep going!'}</h1>
        <p>{resultCopy}</p>
        <div className="result-facts">
          <span className="learning-pill">
            <Trophy size={13} aria-hidden="true" />
            {attempt.scoredMarks}/{attempt.totalMarks} marks
          </span>
          <span className="learning-pill">
            <CheckCircle2 size={13} aria-hidden="true" />
            {correctCount}/{questions.length} correct
          </span>
          <span className="learning-pill">
            <Clock3 size={13} aria-hidden="true" />
            {formatDuration(attempt.durationSeconds)}
          </span>
        </div>
      </section>

      <Card>
        <div className="learning-section-head">
          <div>
            <h2>{attempt.test.title}</h2>
            <p>
              {attempt.test.subjectName} · {attempt.test.topicTitle} ·{' '}
              {formatLearningDateTime(attempt.submittedAt)}
            </p>
          </div>
          <Badge variant={passed ? 'secondary' : 'warning'}>
            {passed ? 'Passed' : isMock ? 'Not passed' : 'Completed'}
          </Badge>
        </div>
        <div className="learning-actions">
          <Button to={`/student/topics/${attempt.topicId}`} variant="primary">
            <ArrowLeft size={16} aria-hidden="true" />
            Back to topic
          </Button>
          <Button to="/student" variant="outline">
            Dashboard
          </Button>
          {!isMock && attempt.practiceTestId && (
            <Link
              to={`/student/learning-tests/practice/${attempt.practiceTestId}`}
              className="ui-btn ui-btn--outline ui-btn--md"
            >
              <RotateCcw size={15} aria-hidden="true" />
              Try again
            </Link>
          )}
        </div>
      </Card>

      <section aria-labelledby="review-heading">
        <div className="learning-section-head">
          <div>
            <h2 id="review-heading">
              <Target size={20} aria-hidden="true" />
              Question review
            </h2>
            <p>Every question now shows the correct answer and explanation.</p>
          </div>
        </div>

        <div className="learning-stack">
          {questions.map((question, index) => (
            <Card
              key={question.id}
              className={`review-card ${
                question.isCorrect ? 'review-card--correct' : 'review-card--incorrect'
              }`}
            >
              <div className="learning-section-head" style={{ marginBottom: 0 }}>
                <Badge variant={question.isCorrect ? 'secondary' : 'danger'}>
                  {question.isCorrect ? (
                    <CheckCircle2 size={13} aria-hidden="true" />
                  ) : (
                    <XCircle size={13} aria-hidden="true" />
                  )}
                  Question {index + 1}
                </Badge>
                <span className="learning-pill">{question.marksAwarded ?? 0} mark</span>
              </div>
              <h3>{question.prompt}</h3>
              <div className="review-answer">
                <span>Your answer</span>
                <strong>{question.selectedAnswer || 'No answer given'}</strong>
              </div>
              <div className="review-answer">
                <span>Correct answer</span>
                <strong>{question.correctAnswer}</strong>
              </div>
              {question.explanation && (
                <p className="review-explanation">{question.explanation}</p>
              )}
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
