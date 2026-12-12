import { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Send, Target } from 'lucide-react';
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

export default function StudentChallengePage() {
  const { classId, subjectId, topicId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { classes, subjects, topics } = useCurriculum();
  const { getPublishedQuestionsByTopic } = useQuestions();
  const { saveAttempt, saveAnswer } = useStudentAttempts(currentUser?.id);
  const { saveStudentUpdate } = useStudentProgress(currentUser?.id);

  const [index, setIndex] = useState(0);
  const [answerMap, setAnswerMap] = useState({});
  const [attemptId] = useState(makeAttemptId);
  const [startedAt] = useState(() => Date.now());
  const submittedRef = useRef(false);

  const activeClass = classes.find((cls) => cls.id === classId);
  const activeSubject = subjects.find((subj) => subj.id === subjectId);
  const activeTopic = topics.find((topic) => topic.id === topicId);
  const topicQuestions = topicId ? getPublishedQuestionsByTopic(topicId) : [];
  const currentQuestion = topicQuestions[index];

  function handleSelect(option) {
    if (!currentQuestion) return;
    setAnswerMap((prev) => ({ ...prev, [currentQuestion.id]: option }));
  }

  function handleSubmit() {
    if (submittedRef.current || !currentUser?.id) return;
    submittedRef.current = true;

    const { results, correctCount, totalQuestions, scorePercent } = evaluateAnswers(
      topicQuestions,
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
    const attempt = {
      id: attemptId,
      studentId: currentUser.id,
      mode: 'challenge',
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
    navigate(`/student/results/${attempt.id}`);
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

  if (!currentQuestion) {
    return (
      <StateDisplay
        type="empty"
        title="No Challenge Questions Yet"
        message={`There are no published challenge questions for ${activeTopic.title} yet. Please try another topic.`}
        actionLabel="Choose Another Topic"
        onAction={() => navigate(`${ROUTES.STUDENT_TOPICS}/${activeClass.id}/${activeSubject.id}`)}
      />
    );
  }

  const options = (currentQuestion.options || []).filter((option) => option?.trim?.() !== '');
  const answeredCount = Object.keys(answerMap).filter((key) => answerMap[key]).length;
  const selectedAnswer = answerMap[currentQuestion.id] || '';
  const isLast = index === topicQuestions.length - 1;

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
          { label: 'Topic Challenge' },
        ]}
      />

      <div className="quiz-topbar">
        <div>
          <Badge variant="accent">
            <Target size={14} aria-hidden="true" />
            Topic Challenge
          </Badge>
          <h1 style={{ marginTop: 'var(--space-2)', marginBottom: 4 }}>{activeTopic.title}</h1>
          <p className="text-secondary" style={{ marginBottom: 0, fontSize: 'var(--text-sm)' }}>
            Answers are revealed at the end. You can revisit questions before submitting.
          </p>
        </div>
        <Button to={`${ROUTES.STUDENT_TOPICS}/${activeClass.id}/${activeSubject.id}`} variant="outline" size="sm">
          <ArrowLeft size={15} aria-hidden="true" />
          Exit Challenge
        </Button>
      </div>

      <Card>
        <div className="quiz-topbar" style={{ marginBottom: 'var(--space-4)' }}>
          <span className="quiz-meta__item">
            Question {index + 1} of {topicQuestions.length}
          </span>
          <span className="quiz-meta__item">
            {answeredCount} of {topicQuestions.length} answered
          </span>
        </div>

        <p className="quiz-question">{currentQuestion.question}</p>

        <div className="quiz-options">
          {options.map((option, optionIndex) => (
            <button
              key={option}
              type="button"
              className={`quiz-option ${selectedAnswer === option ? 'quiz-option--selected' : ''}`.trim()}
              onClick={() => handleSelect(option)}
            >
              <Badge variant="neutral">{String.fromCharCode(65 + optionIndex)}</Badge>
              <span>{option}</span>
            </button>
          ))}
        </div>

        <div className="quiz-palette" style={{ marginTop: 'var(--space-4)' }} aria-label="Question navigator">
          {topicQuestions.map((question, questionIndex) => (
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

          {isLast ? (
            <Button variant="accent" onClick={handleSubmit}>
              <Send size={15} aria-hidden="true" />
              Submit Challenge
            </Button>
          ) : (
            <Button onClick={() => setIndex((prev) => Math.min(topicQuestions.length - 1, prev + 1))}>
              Next
              <ArrowRight size={15} aria-hidden="true" />
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
