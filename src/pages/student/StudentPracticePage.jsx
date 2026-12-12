import { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  Star,
  XCircle,
} from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import CurriculumBreadcrumb from '../../components/ui/CurriculumBreadcrumb';
import StateDisplay from '../../components/ui/StateDisplay';
import { applyAttemptToProgress } from '../../data/studentProgress';
import { useAuth } from '../../hooks/useAuth';
import { useCurriculum } from '../../hooks/useCurriculum';
import { useQuestions } from '../../hooks/useQuestions';
import { useStudentAttempts } from '../../hooks/useStudentAttempts';
import { useStudentProgress } from '../../hooks/useStudentProgress';
import { evaluateAnswers, starsForScore } from '../../utils/quiz';
import { ROUTES } from '../../utils/routes';
import '../public/PublicPages.css';
import './StudentPages.css';
import './QuizPages.css';

function makeAttemptId() {
  return `attempt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function StudentPracticePage() {
  const { classId, subjectId, topicId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { classes, subjects, topics } = useCurriculum();
  const { getPublishedQuestionsByTopic } = useQuestions();
  const { saveAttempt, saveAnswer } = useStudentAttempts(currentUser?.id);
  const { saveStudentUpdate } = useStudentProgress(currentUser?.id);

  const [index, setIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [checked, setChecked] = useState(false);
  const [answerMap, setAnswerMap] = useState({});
  const [summary, setSummary] = useState(null);
  const [attemptId, setAttemptId] = useState(makeAttemptId);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const savedRef = useRef(false);

  const activeClass = classes.find((cls) => cls.id === classId);
  const activeSubject = subjects.find((subj) => subj.id === subjectId);
  const activeTopic = topics.find((topic) => topic.id === topicId);
  const topicQuestions = topicId ? getPublishedQuestionsByTopic(topicId) : [];
  const currentQuestion = topicQuestions[index];

  function resetPractice() {
    savedRef.current = false;
    setAttemptId(makeAttemptId());
    setStartedAt(Date.now());
    setIndex(0);
    setSelectedAnswer('');
    setChecked(false);
    setAnswerMap({});
    setSummary(null);
  }

  function persistPractice(finalAnswers) {
    if (savedRef.current || !currentUser?.id) return;
    savedRef.current = true;

    const { results, correctCount, totalQuestions, scorePercent } = evaluateAnswers(
      topicQuestions,
      finalAnswers
    );

    results.forEach(({ question, selectedAnswer: chosen, isCorrect }) => {
      saveAnswer({
        attemptId,
        questionId: question.id,
        selectedAnswer: chosen,
        isCorrect,
      });
    });

    const completedAt = new Date().toISOString();
    const starsEarned = starsForScore(scorePercent);
    const attempt = {
      id: attemptId,
      studentId: currentUser.id,
      mode: 'practice',
      classId,
      subjectId,
      topicId,
      className: activeClass?.name || '',
      subjectName: activeSubject?.name || '',
      topicTitle: activeTopic?.title || '',
      questionIds: topicQuestions.map((question) => question.id),
      totalQuestions,
      correctCount,
      scorePercent,
      starsEarned,
      startedAt: new Date(startedAt).toISOString(),
      completedAt,
      durationSeconds: Math.max(1, Math.round((new Date(completedAt).getTime() - startedAt) / 1000)),
    };

    saveAttempt(attempt);
    saveStudentUpdate((current) => applyAttemptToProgress(current, attempt));
    setSummary({ correctCount, totalQuestions, scorePercent, starsEarned });
  }

  function handleCheck() {
    if (!selectedAnswer || !currentQuestion) return;
    const isCorrect = selectedAnswer === currentQuestion.correctAnswer;
    setAnswerMap((prev) => ({
      ...prev,
      [currentQuestion.id]: { selectedAnswer, isCorrect },
    }));
    setChecked(true);
  }

  function handleAdvance() {
    if (index < topicQuestions.length - 1) {
      setIndex((prev) => prev + 1);
      setSelectedAnswer('');
      setChecked(false);
    } else {
      persistPractice(answerMap);
    }
  }

  if (!activeClass || !activeSubject || !activeTopic) {
    return (
      <StateDisplay
        type="error"
        title="Topic Not Found"
        message="We could not find that class, subject, or topic. Please choose a topic from the learning hub."
        actionLabel="Browse Classes"
        onAction={() => navigate(ROUTES.STUDENT_CLASSES)}
      />
    );
  }

  if (summary) {
    return (
      <div className="quiz-shell">
        <CurriculumBreadcrumb
          items={[
            { label: 'Learning Hub', to: ROUTES.STUDENT_DASHBOARD },
            { label: activeClass.name, to: `${ROUTES.STUDENT_SUBJECTS}/${activeClass.id}` },
            {
              label: activeSubject.name,
              to: `${ROUTES.STUDENT_TOPICS}/${activeClass.id}/${activeSubject.id}`,
            },
            { label: 'Practice Results' },
          ]}
        />

        <Card variant="playful">
          <div style={{ textAlign: 'center' }}>
            <Badge variant="accent">
              <Sparkles size={14} aria-hidden="true" />
              Practice Complete
            </Badge>
            <h1 style={{ marginTop: 'var(--space-3)', marginBottom: 'var(--space-2)' }}>
              {summary.scorePercent}% — {activeTopic.title}
            </h1>
            <p className="text-secondary" style={{ marginBottom: 'var(--space-4)' }}>
              You answered {summary.correctCount} of {summary.totalQuestions} questions correctly.
            </p>

            <div className="quiz-summary-grid" style={{ maxWidth: 560, marginInline: 'auto' }}>
              <div>
                <div className="stat-tile__value">{summary.correctCount}</div>
                <span className="stat-tile__label">Correct</span>
              </div>
              <div>
                <div className="stat-tile__value">{summary.totalQuestions - summary.correctCount}</div>
                <span className="stat-tile__label">To Review</span>
              </div>
              <div>
                <div className="stat-tile__value">{summary.scorePercent}%</div>
                <span className="stat-tile__label">Score</span>
              </div>
              <div>
                <div className="stat-tile__value">
                  <Star size={22} aria-hidden="true" /> {summary.starsEarned}
                </div>
                <span className="stat-tile__label">Stars Earned</span>
              </div>
            </div>

            <div className="quiz-actions" style={{ justifyContent: 'center', marginTop: 'var(--space-5)' }}>
              <Button onClick={resetPractice} variant="primary">
                <RotateCcw size={16} aria-hidden="true" />
                Practice Again
              </Button>
              <Button to={`${ROUTES.STUDENT_TOPICS}/${activeClass.id}/${activeSubject.id}`} variant="outline">
                Back to Topics
              </Button>
              <Button to={ROUTES.STUDENT_HISTORY} variant="ghost">
                View History
              </Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <StateDisplay
        type="empty"
        title="No Practice Questions Yet"
        message={`There are no published practice questions for ${activeTopic.title} yet. Please try another topic.`}
        actionLabel="Choose Another Topic"
        onAction={() => navigate(`${ROUTES.STUDENT_TOPICS}/${activeClass.id}/${activeSubject.id}`)}
      />
    );
  }

  const options = (currentQuestion.options || []).filter((option) => option?.trim?.() !== '');
  const answeredCount = Object.keys(answerMap).length;

  return (
    <div className="quiz-shell">
      <CurriculumBreadcrumb
        items={[
          { label: 'Learning Hub', to: ROUTES.STUDENT_DASHBOARD },
          { label: activeClass.name, to: `${ROUTES.STUDENT_SUBJECTS}/${activeClass.id}` },
          {
            label: activeSubject.name,
            to: `${ROUTES.STUDENT_TOPICS}/${activeClass.id}/${activeSubject.id}`,
          },
          { label: 'Practice Mode' },
        ]}
      />

      <div className="quiz-topbar">
        <div>
          <Badge variant="primary">Practice Mode</Badge>
          <h1 style={{ marginTop: 'var(--space-2)', marginBottom: 4 }}>{activeTopic.title}</h1>
          <p className="text-secondary" style={{ marginBottom: 0, fontSize: 'var(--text-sm)' }}>
            Question {index + 1} of {topicQuestions.length} · {activeSubject.name}
          </p>
        </div>
        <Button to={`${ROUTES.STUDENT_TOPICS}/${activeClass.id}/${activeSubject.id}`} variant="outline" size="sm">
          <ArrowLeft size={15} aria-hidden="true" />
          Exit Practice
        </Button>
      </div>

      <Card>
        <div className="quiz-options" style={{ marginBottom: 0 }}>
          <p className="quiz-question">{currentQuestion.question}</p>

          {options.map((option, optionIndex) => {
            let modifier = '';
            if (checked) {
              if (option === currentQuestion.correctAnswer) modifier = 'quiz-option--correct';
              else if (option === selectedAnswer) modifier = 'quiz-option--wrong';
            } else if (option === selectedAnswer) {
              modifier = 'quiz-option--selected';
            }

            return (
              <button
                key={option}
                type="button"
                className={`quiz-option ${modifier}`.trim()}
                onClick={() => setSelectedAnswer(option)}
                disabled={checked}
              >
                <Badge variant="neutral">{String.fromCharCode(65 + optionIndex)}</Badge>
                <span>{option}</span>
                {checked && option === currentQuestion.correctAnswer && (
                  <span className="quiz-option__tag">Correct</span>
                )}
              </button>
            );
          })}
        </div>

        {checked && (
          <div className="quiz-explanation" aria-live="polite">
            <div className="quiz-explanation__verdict">
              {selectedAnswer === currentQuestion.correctAnswer ? (
                <>
                  <CheckCircle2 size={18} color="var(--color-secondary)" aria-hidden="true" />
                  <span style={{ color: 'var(--color-secondary)' }}>Correct — well done!</span>
                </>
              ) : (
                <>
                  <XCircle size={18} color="#DC2626" aria-hidden="true" />
                  <span style={{ color: '#DC2626' }}>Not quite — keep learning!</span>
                </>
              )}
            </div>
            <p style={{ marginBottom: 4 }}>
              <strong>Correct answer:</strong> {currentQuestion.correctAnswer}
            </p>
            {currentQuestion.explanation && (
              <p className="text-secondary" style={{ marginBottom: 0, fontSize: 'var(--text-sm)' }}>
                {currentQuestion.explanation}
              </p>
            )}
          </div>
        )}

        <div className="quiz-actions" style={{ marginTop: 'var(--space-4)' }}>
          <span className="quiz-meta__item">
            {answeredCount} answered · {topicQuestions.length - answeredCount} remaining
          </span>
          {!checked ? (
            <Button onClick={handleCheck} disabled={!selectedAnswer}>
              Check Answer
            </Button>
          ) : (
            <Button onClick={handleAdvance} variant="accent">
              {index < topicQuestions.length - 1 ? 'Next Question' : 'Finish Practice'}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
