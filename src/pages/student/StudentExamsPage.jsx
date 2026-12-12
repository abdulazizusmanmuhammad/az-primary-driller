import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FileCheck2,
  HelpCircle,
  RotateCcw,
  Target,
} from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import StateDisplay from '../../components/ui/StateDisplay';
import SubjectIcon from '../../components/ui/SubjectIcon';
import { PRIMARY_CLASSES, SUBJECT_CATALOG } from '../../data/curriculumPreview';
import { useAuth } from '../../hooks/useAuth';
import { useExaminations } from '../../hooks/useExaminations';
import { useStudentAttempts } from '../../hooks/useStudentAttempts';
import { formatDateTime } from '../../utils/quiz';
import { ROUTES } from '../../utils/routes';
import '../public/PublicPages.css';
import './StudentPages.css';

const FILTERS = [
  { id: 'all', label: 'All Exams' },
  { id: 'todo', label: 'To Do' },
  { id: 'done', label: 'Completed' },
];

export default function StudentExamsPage() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { examinations } = useExaminations();
  const { attempts } = useStudentAttempts(currentUser?.id);
  const [filter, setFilter] = useState('all');

  const activeClass =
    PRIMARY_CLASSES.find((cls) => cls.id === currentUser?.classId) || PRIMARY_CLASSES[0];

  const examAttempts = useMemo(
    () => attempts.filter((attempt) => attempt.mode === 'exam' && attempt.examId),
    [attempts]
  );

  const latestAttemptByExam = useMemo(() => {
    const map = {};
    for (const attempt of examAttempts) {
      const existing = map[attempt.examId];
      if (!existing || new Date(attempt.completedAt) > new Date(existing.completedAt)) {
        map[attempt.examId] = attempt;
      }
    }
    return map;
  }, [examAttempts]);

  const classExams = useMemo(
    () =>
      examinations
        .filter((exam) => exam.isPublished && exam.classId === activeClass.id)
        .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0)),
    [examinations, activeClass.id]
  );

  const rows = classExams.map((exam) => {
    const lastAttempt = latestAttemptByExam[exam.id] || null;
    const subject = SUBJECT_CATALOG.find((item) => item.id === exam.subjectId);
    return { exam, lastAttempt, subject, completed: Boolean(lastAttempt) };
  });

  const visibleRows = rows.filter((row) => {
    if (filter === 'todo') return !row.completed;
    if (filter === 'done') return row.completed;
    return true;
  });

  const todoCount = rows.filter((row) => !row.completed).length;
  const doneCount = rows.length - todoCount;

  function renderEmpty() {
    if (examinations.length === 0) {
      return (
        <StateDisplay
          type="empty"
          title="No examinations have been created yet"
          message="Your teachers and administrators have not created any mock examinations. Keep learning with practice topics — new exams will appear here when they are published."
          actionLabel="Start Learning"
          onAction={() => navigate(ROUTES.STUDENT_CLASSES)}
        />
      );
    }

    if (classExams.length === 0) {
      return (
        <StateDisplay
          type="empty"
          title={`No ${activeClass.name} exams available yet`}
          message={`Exams for other classes are hidden for fairness. When an exam is published for ${activeClass.name}, it will appear here ready to start.`}
          actionLabel="Browse Learning Topics"
          onAction={() => navigate(`${ROUTES.STUDENT_SUBJECTS}/${activeClass.id}`)}
        />
      );
    }

    return (
      <StateDisplay
        type="empty"
        title={filter === 'done' ? 'No completed exams yet' : 'All caught up!'}
        message={
          filter === 'done'
            ? 'Finish an exam and your score will appear here.'
            : 'You have completed every available exam. New exams will appear here.'
        }
        actionLabel="Show All Exams"
        onAction={() => setFilter('all')}
      />
    );
  }

  return (
    <div className="student-stack">
      <Card variant="playful" className="curriculum-header-card">
        <Badge variant="primary">
          <FileCheck2 size={14} aria-hidden="true" />
          My Exams
        </Badge>
        <h1 style={{ marginTop: 'var(--space-2)', marginBottom: 4 }}>
          {activeClass.name} Mock Examinations
        </h1>
        <p className="text-secondary" style={{ marginBottom: 0 }}>
          Pick an exam below, read the instructions, then start when you are ready. Only exams
          published for {activeClass.name} appear here.
        </p>
      </Card>

      <div className="exam-help-strip">
        <HelpCircle size={20} aria-hidden="true" />
        <div>
          <strong>How exams work:</strong> The timer starts when you press Start. You can move
          between questions and change answers. When time runs out, your exam is submitted
          automatically.
        </div>
      </div>

      {rows.length > 0 && (
        <div className="exam-toolbar">
          <div className="filter-pills" role="tablist" aria-label="Filter examinations" style={{ marginBottom: 0 }}>
            {FILTERS.map((option) => {
              const count = option.id === 'todo' ? todoCount : option.id === 'done' ? doneCount : rows.length;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === option.id}
                  className={`filter-pill ${filter === option.id ? 'filter-pill--active' : ''}`.trim()}
                  onClick={() => setFilter(option.id)}
                >
                  {option.label} ({count})
                </button>
              );
            })}
          </div>
          <span className="text-secondary" style={{ fontSize: 'var(--text-sm)' }}>
            {todoCount} to do · {doneCount} completed
          </span>
        </div>
      )}

      {visibleRows.length === 0 ? (
        renderEmpty()
      ) : (
        <div className="student-subjects-grid">
          {visibleRows.map(({ exam, lastAttempt, subject, completed }) => (
            <Card key={exam.id} variant="elevated" className="student-subject-card exam-card">
              <div className="student-subject-card__head">
                <div
                  className="student-subject-card__icon"
                  style={{
                    backgroundColor: subject?.bg || 'var(--color-primary-soft)',
                    color: subject?.color || 'var(--color-primary)',
                  }}
                >
                  <SubjectIcon
                    iconName={subject?.iconName || 'BookOpen'}
                    size={24}
                    color={subject?.color || 'var(--color-primary)'}
                  />
                </div>
                <Badge variant={completed ? 'secondary' : 'accent'}>
                  {completed ? (
                    <>
                      <CheckCircle2 size={12} aria-hidden="true" />
                      Completed
                    </>
                  ) : (
                    'Ready to start'
                  )}
                </Badge>
              </div>

              <div>
                <h2 style={{ fontSize: 'var(--text-lg)', marginBottom: 4 }}>{exam.title}</h2>
                <p className="text-secondary" style={{ fontSize: 'var(--text-xs)', marginBottom: 0 }}>
                  {subject?.name || exam.subjectId} · {exam.questionCount || 0} questions ·{' '}
                  {exam.durationMinutes} minutes
                </p>
              </div>

              <div className="exam-facts">
                <span>
                  <Clock size={14} aria-hidden="true" /> {exam.durationMinutes} mins
                </span>
                <span>
                  <Target size={14} aria-hidden="true" /> Pass mark {exam.passingMarks}
                </span>
                <span>
                  <BookOpen size={14} aria-hidden="true" /> {exam.questionCount || 0} questions
                </span>
              </div>

              {completed ? (
                <div className="exam-result-line">
                  <div>
                    <Badge variant={lastAttempt.passed ? 'secondary' : 'warning'}>
                      {lastAttempt.passed ? 'Passed' : 'Keep practising'}
                    </Badge>
                    <strong style={{ marginLeft: 8 }}>{lastAttempt.scorePercent}%</strong>
                    <span className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
                      {' '}
                      · {formatDateTime(lastAttempt.completedAt)}
                    </span>
                  </div>
                  <div className="exam-card__actions">
                    <Button
                      to={ROUTES.STUDENT_RESULTS.replace(':attemptId', lastAttempt.id)}
                      variant="primary"
                      size="sm"
                    >
                      View Result
                    </Button>
                    <Button
                      to={ROUTES.STUDENT_EXAM.replace(':examId', exam.id)}
                      variant="outline"
                      size="sm"
                    >
                      <RotateCcw size={14} aria-hidden="true" />
                      Try Again
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="class-card__footer">
                  <Button
                    to={ROUTES.STUDENT_EXAM.replace(':examId', exam.id)}
                    variant="primary"
                    size="lg"
                    fullWidth
                  >
                    <FileCheck2 size={18} aria-hidden="true" />
                    Start Exam
                    <ArrowRight size={16} aria-hidden="true" />
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <Card>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-4)', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ fontSize: 'var(--text-lg)', marginBottom: 4 }}>Finished an exam?</h2>
            <p className="text-secondary" style={{ marginBottom: 0, fontSize: 'var(--text-sm)' }}>
              You can revisit every score and answer in My Results.
            </p>
          </div>
          <Button to={ROUTES.STUDENT_HISTORY} variant="outline" size="sm">
            Go to My Results
            <ArrowRight size={15} aria-hidden="true" />
          </Button>
        </div>
      </Card>

      <p className="text-secondary" style={{ fontSize: 'var(--text-xs)', margin: 0 }}>
        Need help? Ask your teacher or parent, or visit the{' '}
        <Link to={ROUTES.CONTACT} style={{ fontWeight: 700, color: 'var(--color-primary)' }}>
          help page
        </Link>
        .
      </p>
    </div>
  );
}
