import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Clock,
  FileCheck2,
  Send,
} from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import StateDisplay from '../../components/ui/StateDisplay';
import { applyAttemptToProgress } from '../../data/studentProgress';
import { useAuth } from '../../hooks/useAuth';
import { useCurriculum } from '../../hooks/useCurriculum';
import { useExaminations } from '../../hooks/useExaminations';
import { useQuestions } from '../../hooks/useQuestions';
import { useStudentAttempts } from '../../hooks/useStudentAttempts';
import { useStudentProgress } from '../../hooks/useStudentProgress';
import {
  evaluateAnswers,
  formatClock,
  starsForScore,
} from '../../utils/quiz';
import { ROUTES } from '../../utils/routes';
import '../public/PublicPages.css';
import './StudentPages.css';
import './QuizPages.css';

function makeAttemptId() {
  return `attempt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function StudentExamPage() {
  const { examId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { classes, subjects } = useCurriculum();
  const { getExaminationById, getQuestionsForExamination } = useExaminations();
  const { getQuestionById } = useQuestions();
  const { saveAttempt, saveAnswer, attempts } = useStudentAttempts(currentUser?.id);
  const { saveStudentUpdate } = useStudentProgress(currentUser?.id);

  const [phase, setPhase] = useState('intro');
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [index, setIndex] = useState(0);
  const [answerMap, setAnswerMap] = useState({});
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittedRef = useRef(false);
  const finishRef = useRef(() => {});
  const startedAtRef = useRef(0);
  const [attemptId] = useState(makeAttemptId);

  const exam = getExaminationById(examId);
  const questionIds = examId ? getQuestionsForExamination(examId) : [];
  const examQuestions = questionIds.map((id) => getQuestionById(id)).filter(Boolean);
  const activeClass = classes.find((cls) => cls.id === exam?.classId);
  const activeSubject = subjects.find((subj) => subj.id === exam?.subjectId);
  const currentQuestion = examQuestions[index];
  const priorExamAttempts = attempts.filter(
    (attempt) => attempt.mode === 'exam' && attempt.examId === examId
  );
  const bestPriorScore = priorExamAttempts.length
    ? Math.max(...priorExamAttempts.map((attempt) => attempt.scorePercent || 0))
    : null;

  function startExam() {
    startedAtRef.current = Date.now();
    setRemainingSeconds((exam?.durationMinutes || 30) * 60);
    setIndex(0);
    setAnswerMap({});
    setPhase('taking');
  }

  function finishExam() {
    if (submittedRef.current || !currentUser?.id || !exam) return;
    submittedRef.current = true;
    setSubmitting(true);

    const { results, correctCount, totalQuestions, scorePercent } = evaluateAnswers(
      examQuestions,
      answerMap
    );

    results.forEach(({ question, selectedAnswer, isCorrect }) => {
      saveAnswer({
        attemptId,
        questionId: question.id,
        selectedAnswer,
        isCorrect,
      });
    });

    const completedAt = new Date().toISOString();
    const starsEarned = starsForScore(scorePercent);
    const passingMarks = Number(exam.passingMarks) || 0;
    const attempt = {
      id: attemptId,
      studentId: currentUser.id,
      mode: 'exam',
      examId: exam.id,
      examTitle: exam.title,
      classId: exam.classId,
      subjectId: exam.subjectId,
      topicId: null,
      className: activeClass?.name || '',
      subjectName: activeSubject?.name || '',
      topicTitle: exam.title,
      questionIds: examQuestions.map((question) => question.id),
      totalQuestions,
      correctCount,
      scorePercent,
      starsEarned,
      passingMarks,
      passed: correctCount >= passingMarks,
      startedAt: new Date(startedAtRef.current).toISOString(),
      completedAt,
      durationSeconds: Math.max(
        1,
        Math.round((new Date(completedAt).getTime() - startedAtRef.current) / 1000)
      ),
    };

    saveAttempt(attempt);
    saveStudentUpdate((current) => applyAttemptToProgress(current, attempt));
    navigate(`/student/results/${attempt.id}`);
  }

  useEffect(() => {
    finishRef.current = finishExam;
  });

  useEffect(() => {
    if (phase !== 'taking') return undefined;
    const timer = setInterval(() => {
      setRemainingSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (phase === 'taking' && remainingSeconds === 0) {
      finishRef.current();
    }
  }, [phase, remainingSeconds]);

  if (!exam || !exam.isPublished) {
    return (
      <StateDisplay
        type="error"
        title="Examination Unavailable"
        message="This examination was not found or has not been published yet. Please check back later."
        actionLabel="Back to My Exams"
        onAction={() => navigate(ROUTES.STUDENT_EXAMS)}
      />
    );
  }

  if (currentUser?.classId && exam.classId !== currentUser.classId) {
    return (
      <StateDisplay
        type="error"
        title="This Exam Is for Another Class"
        message={`This examination is for ${activeClass?.name || 'a different class'} and is not available for your class. You will only see exams published for your own class.`}
        actionLabel="Back to My Exams"
        onAction={() => navigate(ROUTES.STUDENT_EXAMS)}
      />
    );
  }

  if (examQuestions.length === 0) {
    return (
      <StateDisplay
        type="empty"
        title="No Questions in This Examination"
        message="This examination has no questions yet. Please check back later or try a practice topic."
        actionLabel="Back to My Exams"
        onAction={() => navigate(ROUTES.STUDENT_EXAMS)}
      />
    );
  }

  if (phase === 'intro') {
    return (
      <div className="quiz-shell">
        <div>
          <Button to={ROUTES.STUDENT_EXAMS} variant="outline" size="sm">
            <ArrowLeft size={15} aria-hidden="true" />
            Back to My Exams
          </Button>
        </div>

        <Card variant="playful">
          <Badge variant="primary">
            <FileCheck2 size={14} aria-hidden="true" />
            Mock Examination
          </Badge>
          <h1 style={{ marginTop: 'var(--space-3)', marginBottom: 'var(--space-2)' }}>{exam.title}</h1>
          <p className="text-secondary" style={{ marginBottom: 'var(--space-4)' }}>
            {activeClass?.name || exam.classId} · {activeSubject?.name || exam.subjectId}
          </p>

          <div className="quiz-summary-grid" style={{ marginBottom: 'var(--space-5)' }}>
            <div>
              <div className="stat-tile__value">{examQuestions.length}</div>
              <span className="stat-tile__label">Questions</span>
            </div>
            <div>
              <div className="stat-tile__value">{exam.durationMinutes}</div>
              <span className="stat-tile__label">Minutes</span>
            </div>
            <div>
              <div className="stat-tile__value">{exam.passingMarks}</div>
              <span className="stat-tile__label">Passing Marks</span>
            </div>
            <div>
              <div className="stat-tile__value">{exam.totalMarks || examQuestions.length}</div>
              <span className="stat-tile__label">Total Marks</span>
            </div>
          </div>

          <Alert variant="warning" title="Before you begin">
            The timer starts as soon as you click “Start Examination”. Your answers are submitted
            automatically when the time runs out, and questions are hidden from students after the
            attempt ends.
          </Alert>

          {bestPriorScore !== null && (
            <div style={{ marginTop: 'var(--space-4)' }}>
              <Alert variant="info" title="You have taken this exam before">
                Your best score so far is {bestPriorScore}%. You can try again to improve it. Your
                previous results stay in My Results.
              </Alert>
            </div>
          )}

          <div className="quiz-actions" style={{ marginTop: 'var(--space-4)' }}>
            <Button onClick={startExam} variant="primary" size="lg">
              <Clock size={18} aria-hidden="true" />
              Start Examination
            </Button>
            <Button to={ROUTES.STUDENT_EXAMS} variant="outline" size="lg">
              Cancel
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const options = (currentQuestion?.options || []).filter((option) => option?.trim?.() !== '');
  const selectedAnswer = answerMap[currentQuestion?.id] || '';
  const answeredCount = Object.keys(answerMap).filter((key) => answerMap[key]).length;
  const isLast = index === examQuestions.length - 1;
  const isTimeLow = remainingSeconds <= 60;

  return (
    <div className="quiz-shell">
      <div className="quiz-topbar">
        <div>
          <Badge variant="primary">Mock Examination</Badge>
          <h1 style={{ marginTop: 'var(--space-2)', marginBottom: 4 }}>{exam.title}</h1>
          <p className="text-secondary" style={{ marginBottom: 0, fontSize: 'var(--text-sm)' }}>
            Question {index + 1} of {examQuestions.length} · {answeredCount} answered
          </p>
        </div>
        <div
          className={`quiz-timer ${isTimeLow ? 'quiz-timer--warning' : ''}`.trim()}
          role="timer"
          aria-label={`Time remaining: ${formatClock(remainingSeconds)}`}
        >
          <Clock size={18} aria-hidden="true" />
          {formatClock(remainingSeconds)}
        </div>
      </div>

      <Card>
        {isTimeLow && (
          <div style={{ marginBottom: 'var(--space-4)' }}>
            <Alert variant="warning" title="Time is almost up">
              Less than a minute remaining. Your examination will submit automatically at 00:00.
            </Alert>
          </div>
        )}

        <p className="quiz-question">{currentQuestion?.question}</p>

        <div
          className="quiz-options"
          role="radiogroup"
          aria-label={`Answer options for question ${index + 1}`}
        >
          {options.map((option, optionIndex) => {
            const isSelected = selectedAnswer === option;
            return (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={isSelected}
                className={`quiz-option ${isSelected ? 'quiz-option--selected' : ''}`.trim()}
                onClick={() =>
                  setAnswerMap((prev) => ({ ...prev, [currentQuestion.id]: option }))
                }
              >
                <Badge variant="neutral">{String.fromCharCode(65 + optionIndex)}</Badge>
                <span>{option}</span>
              </button>
            );
          })}
        </div>

        <div className="quiz-palette" style={{ marginTop: 'var(--space-4)' }} aria-label="Question navigator">
          {examQuestions.map((question, questionIndex) => (
            <button
              key={question.id}
              type="button"
              className={`quiz-palette__btn ${
                answerMap[question.id] ? 'quiz-palette__btn--answered' : ''
              } ${questionIndex === index ? 'quiz-palette__btn--current' : ''}`.trim()}
              onClick={() => setIndex(questionIndex)}
              aria-label={`Go to question ${questionIndex + 1}`}
            >
              {questionIndex + 1}
            </button>
          ))}
        </div>

        <div className="quiz-actions" style={{ marginTop: 'var(--space-4)' }}>
          <Button
            variant="outline"
            onClick={() => setIndex((prev) => Math.max(0, prev - 1))}
            disabled={index === 0}
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Previous
          </Button>

          <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
            {!isLast && (
              <Button onClick={() => setIndex((prev) => Math.min(examQuestions.length - 1, prev + 1))}>
                Next
                <ArrowRight size={15} aria-hidden="true" />
              </Button>
            )}
            <Button variant="accent" onClick={() => setShowConfirm(true)} disabled={submitting}>
              <Send size={15} aria-hidden="true" />
              Submit Examination
            </Button>
          </div>
        </div>
      </Card>

      {showConfirm && (
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-2)' }}>
            <AlertTriangle size={20} color="#D97706" aria-hidden="true" />
            <h2 style={{ marginBottom: 0, fontSize: 'var(--text-lg)' }}>Submit your examination?</h2>
          </div>
          <p className="text-secondary" style={{ fontSize: 'var(--text-sm)' }}>
            You have answered {answeredCount} of {examQuestions.length} questions.
            {answeredCount < examQuestions.length
              ? ' Unanswered questions will be marked as incorrect.'
              : ''}
          </p>
          <div className="quiz-actions">
            <Button variant="outline" onClick={() => setShowConfirm(false)}>
              <BedDouble size={15} aria-hidden="true" />
              Keep Working
            </Button>
            <Button variant="accent" onClick={finishExam} disabled={submitting}>
              <Send size={15} aria-hidden="true" />
              {submitting ? 'Submitting…' : 'Yes, Submit Now'}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
