import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock3,
  FileText,
  Flag,
  Send,
  Trophy,
} from 'lucide-react';
import { api } from '../../api/client';
import { LearningPageHeader } from '../../components/learning/LearningUI';
import { optionKey } from '../../components/learning/LearningUtils';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import '../learning/LearningPages.css';

function createIdempotencyKey() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `learning-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function isAnswered(value) {
  return value !== undefined && value !== null && String(value).trim() !== '';
}

export default function LearningTestPage() {
  const { kind: rawKind, testId } = useParams();
  const kind = rawKind === 'mock' ? 'mock' : 'practice';
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [attempt, setAttempt] = useState(null);
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [startError, setStartError] = useState(null);
  const [saveError, setSaveError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [isStarting, setIsStarting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [clock, setClock] = useState(0);

  const idempotencyRef = useRef(createIdempotencyKey());
  const submittedRef = useRef(false);
  const submitRef = useRef(null);

  const stateInfo = location.state ?? {};
  const startPath =
    kind === 'mock'
      ? `/student/topic-mocks/${testId}/attempts`
      : `/student/practice-tests/${testId}/attempts`;
  const attemptBase =
    kind === 'mock'
      ? `/student/topic-mock-attempts/${attempt?.id}`
      : `/student/practice-attempts/${attempt?.id}`;
  const backLink = stateInfo.topicId
    ? `/student/topics/${stateInfo.topicId}`
    : '/student/subjects';

  const questions = attempt?.questions ?? [];
  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.filter((question) => isAnswered(answers[question.id])).length;
  const remainingSeconds = attempt?.expiresAt
    ? Math.max(0, Math.floor((new Date(attempt.expiresAt).getTime() - clock) / 1000))
    : null;

  useEffect(() => {
    if (!attempt) return undefined;
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [attempt]);

  useEffect(() => {
    if (!attempt || attempt.status !== 'in_progress') return undefined;

    function handleBeforeUnload(event) {
      event.preventDefault();
      event.returnValue = '';
    }

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [attempt]);

  async function handleStart() {
    setStartError(null);
    setIsStarting(true);
    try {
      const response = await api.post(startPath, {
        idempotencyKey: idempotencyRef.current,
      });
      const nextAttempt = response.attempt;
      if (nextAttempt.status !== 'in_progress') {
        navigate(`/student/learning-results/${nextAttempt.id}`, { replace: true });
        return;
      }
      setAttempt(nextAttempt);
      setAnswers(
        Object.fromEntries(
          (nextAttempt.questions ?? []).map((question) => [
            question.id,
            question.selectedAnswer ?? '',
          ])
        )
      );
      setCurrentIndex(0);
      queryClient.invalidateQueries({ queryKey: ['student', 'learning'] });
    } catch (error) {
      setStartError(error);
    } finally {
      setIsStarting(false);
    }
  }

  async function saveAnswer(questionId, value) {
    setAnswers((current) => ({ ...current, [questionId]: value }));
    if (!attempt) return;
    try {
      await api.post(`${attemptBase}/answers`, {
        questionId,
        selectedAnswer: value,
      });
      setSaveError('');
    } catch (error) {
      setSaveError(error.message || 'Your answer could not be saved. It will be sent when you submit.');
    }
  }

  async function handleSubmit(autoSubmit = false) {
    if (!attempt || isSubmitting || submittedRef.current) return;

    const unanswered = questions.filter((question) => !isAnswered(answers[question.id]));
    if (
      !autoSubmit &&
      unanswered.length > 0 &&
      !window.confirm(
        `You have ${unanswered.length} unanswered ${
          unanswered.length === 1 ? 'question' : 'questions'
        }. Submit anyway?`
      )
    ) {
      return;
    }

    submittedRef.current = true;
    setIsSubmitting(true);
    setSubmitError('');
    try {
      const response = await api.post(`${attemptBase}/submit`, {
        answers: questions.map((question) => ({
          questionId: question.id,
          selectedAnswer: isAnswered(answers[question.id]) ? answers[question.id] : null,
        })),
      });
      queryClient.invalidateQueries({ queryKey: ['student', 'learning'] });
      navigate(`/student/learning-results/${response.attempt.id}`, { replace: true });
    } catch (error) {
      submittedRef.current = false;
      setSubmitError(error.message || 'Could not submit your test. Please try again.');
      setIsSubmitting(false);
    }
  }

  // Keep the ref pointing at the latest handleSubmit so the timer effect can call it.
  useEffect(() => {
    submitRef.current = handleSubmit;
  }, [handleSubmit]);

  useEffect(() => {
    if (remainingSeconds !== null && remainingSeconds <= 0 && attempt?.status === 'in_progress') {
      submitRef.current?.(true);
    }
  }, [remainingSeconds, attempt?.status]);

  if (!attempt) {
    return (
      <div className="test-shell">
        <LearningPageHeader
          eyebrow={kind === 'mock' ? 'Topic mock' : 'Practice test'}
          title={stateInfo.title || (kind === 'mock' ? 'Topic mock' : 'Practice test')}
          description={
            stateInfo.topicTitle
              ? `${stateInfo.topicTitle} · ${kind === 'mock' ? 'One attempt only' : 'You can retake this practice test'}`
              : 'Read every question carefully and submit when you are ready.'
          }
          actions={
            <Button to={backLink} variant="outline">
              <ArrowLeft size={16} aria-hidden="true" />
              Back to topic
            </Button>
          }
        />

        {startError && (
          <Alert
            variant={startError.code === 'MOCK_LOCKED' ? 'warning' : 'error'}
            title={
              startError.code === 'MOCK_LOCKED'
                ? 'Your topic mock is still locked'
                : startError.code === 'MOCK_ALREADY_COMPLETED'
                  ? 'You already completed this mock'
                  : 'Could not start this test'
            }
          >
            {startError.message}
            {startError.details?.remainingTests?.length ? (
              <ul className="topic-note-list">
                {startError.details.remainingTests.map((test) => (
                  <li key={test.id}>{test.title}</li>
                ))}
              </ul>
            ) : null}
          </Alert>
        )}

        <Card className="test-intro">
          <span className="test-intro__icon">
            {kind === 'mock' ? <Trophy size={30} aria-hidden="true" /> : <ClipboardList size={30} />}
          </span>
          <h1>{kind === 'mock' ? 'Ready for your topic mock?' : 'Ready to practise?'}</h1>
          <p>
            {kind === 'mock'
              ? 'This mock can only be taken once. Your answers are saved as you work, and the result is graded immediately after you submit.'
              : 'Your answers are saved as you go. Practice tests can be taken more than once, so you can learn from every attempt.'}
          </p>
          <div className="test-intro__facts">
            <span className="learning-pill learning-pill--primary">
              <ClipboardList size={13} aria-hidden="true" />
              Questions are revealed after it starts
            </span>
            <span className="learning-pill">
              <Clock3 size={13} aria-hidden="true" />
              The timer follows the test settings
            </span>
            <span className="learning-pill">
              <Flag size={13} aria-hidden="true" />
              Submit when you have finished
            </span>
          </div>
          <Button variant="primary" size="lg" onClick={handleStart} disabled={isStarting}>
            {isStarting ? 'Preparing your test…' : 'Start now'}
            <ArrowRight size={17} aria-hidden="true" />
          </Button>
          {kind === 'mock' && (
            <p className="test-warning">
              Remember: the mock closes as soon as you submit. Review the notes and required tests
              before starting.
            </p>
          )}
        </Card>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="test-shell">
        <Alert variant="error" title="This test has no questions">
          Please go back to the topic and let your teacher know.
        </Alert>
        <Button to={backLink} variant="outline">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to topic
        </Button>
      </div>
    );
  }

  const timerDanger = remainingSeconds !== null && remainingSeconds <= 60;
  const questionType = String(currentQuestion.type || '').toLowerCase();
  const options =
    questionType === 'true_false' && !currentQuestion.options?.length
      ? ['True', 'False']
      : currentQuestion.options ?? [];

  return (
    <div className="test-shell">
      <div className="test-topbar">
        <div>
          <strong>{attempt.test?.title || stateInfo.title || 'Learning test'}</strong>
          <div className="test-topbar__meta">
            <span>{attempt.test?.topicTitle || stateInfo.topicTitle}</span>
            <span>·</span>
            <span>
              Question {currentIndex + 1} of {questions.length}
            </span>
            <span>·</span>
            <span>{answeredCount} answered</span>
          </div>
        </div>
        <div className="test-topbar__meta">
          {remainingSeconds !== null ? (
            <span className={`test-timer ${timerDanger ? 'test-timer--danger' : ''}`.trim()}>
              <Clock3 size={14} aria-hidden="true" />
              {Math.floor(remainingSeconds / 60)}:
              {String(remainingSeconds % 60).padStart(2, '0')}
            </span>
          ) : (
            <span className="learning-pill">
              <Clock3 size={12} aria-hidden="true" />
              Untimed
            </span>
          )}
          <Button
            variant="primary"
            size="sm"
            onClick={() => handleSubmit(false)}
            disabled={isSubmitting}
          >
            <Send size={14} aria-hidden="true" />
            {isSubmitting ? 'Submitting…' : 'Submit'}
          </Button>
        </div>
      </div>

      {saveError && <Alert variant="warning" title="Answer not saved">{saveError}</Alert>}
      {submitError && <Alert variant="error" title="Submission failed">{submitError}</Alert>}
      {remainingSeconds === 0 && (
        <Alert variant="warning" title="Time is up">
          Your test is being submitted automatically.
        </Alert>
      )}

      <Card className="test-question-card">
        <div className="test-question-card__head">
          <span>
            Question {currentIndex + 1} · {questionType.replaceAll('_', ' ')}
          </span>
          <span>{currentQuestion.marks ?? 1} mark</span>
        </div>
        <h2>{currentQuestion.prompt}</h2>

        {questionType === 'fill_blank' ? (
          <div className="test-fill">
            <label htmlFor={`answer-${currentQuestion.id}`}>Type your answer</label>
            <input
              id={`answer-${currentQuestion.id}`}
              type="text"
              value={answers[currentQuestion.id] ?? ''}
              onChange={(event) =>
                setAnswers((current) => ({
                  ...current,
                  [currentQuestion.id]: event.target.value,
                }))
              }
              onBlur={(event) => saveAnswer(currentQuestion.id, event.target.value)}
              placeholder="Your answer"
              autoComplete="off"
            />
          </div>
        ) : (
          <div className="test-options" role="group" aria-label="Answer options">
            {options.map((option, index) => {
              const selected = answers[currentQuestion.id] === option;
              return (
                <button
                  key={`${currentQuestion.id}-${option}`}
                  type="button"
                  className={`test-option ${selected ? 'test-option--selected' : ''}`.trim()}
                  aria-pressed={selected}
                  onClick={() => saveAnswer(currentQuestion.id, option)}
                >
                  <span className="test-option__key">{optionKey(index)}</span>
                  <span>{option}</span>
                  {selected && (
                    <CheckCircle2
                      size={18}
                      aria-hidden="true"
                      style={{ marginLeft: 'auto', color: 'var(--color-primary)' }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </Card>

      <Card>
        <div className="test-nav">
          <div className="test-nav__group">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentIndex((value) => Math.max(0, value - 1))}
              disabled={currentIndex === 0}
            >
              <ArrowLeft size={14} aria-hidden="true" />
              Previous
            </Button>
            {currentIndex < questions.length - 1 ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() =>
                  setCurrentIndex((value) => Math.min(questions.length - 1, value + 1))
                }
              >
                Next
                <ArrowRight size={14} aria-hidden="true" />
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleSubmit(false)}
                disabled={isSubmitting}
              >
                <Send size={14} aria-hidden="true" />
                Finish and submit
              </Button>
            )}
          </div>
          <div className="test-dots" aria-label="Question navigation">
            {questions.map((question, index) => (
              <button
                key={question.id}
                type="button"
                className={`test-dot ${
                  index === currentIndex
                    ? 'test-dot--current'
                    : isAnswered(answers[question.id])
                      ? 'test-dot--answered'
                      : ''
                }`.trim()}
                aria-label={`Go to question ${index + 1}${
                  isAnswered(answers[question.id]) ? ', answered' : ''
                }`}
                aria-current={index === currentIndex ? 'true' : undefined}
                onClick={() => setCurrentIndex(index)}
              >
                {index + 1}
              </button>
            ))}
          </div>
        </div>
      </Card>

      <p className="test-warning">
        <FileText size={13} aria-hidden="true" /> Answers save automatically. If your connection
        drops, your selected answers are also sent again when you submit.
      </p>

      <div>
        <Link to={backLink} style={{ fontSize: 'var(--text-sm)' }}>
          <ArrowLeft size={14} aria-hidden="true" /> Leave this page and return to the topic
        </Link>
      </div>
    </div>
  );
}
