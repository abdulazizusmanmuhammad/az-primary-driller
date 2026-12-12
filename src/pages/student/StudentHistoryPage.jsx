import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Clock,
  History,
  Star,
  Target,
  Trophy,
} from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import StateDisplay from '../../components/ui/StateDisplay';
import { useAuth } from '../../hooks/useAuth';
import { useStudentAttempts } from '../../hooks/useStudentAttempts';
import {
  ATTEMPT_MODE_LABELS,
  formatClock,
  formatDateTime,
} from '../../utils/quiz';
import { ROUTES } from '../../utils/routes';
import '../public/PublicPages.css';
import './StudentPages.css';
import './QuizPages.css';

const FILTERS = [
  { id: 'all', label: 'All Attempts' },
  { id: 'practice', label: 'Practice' },
  { id: 'challenge', label: 'Challenges' },
  { id: 'exam', label: 'Exams' },
];

const MODE_BADGES = {
  practice: 'primary',
  challenge: 'accent',
  exam: 'secondary',
};

export default function StudentHistoryPage() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { attempts } = useStudentAttempts(currentUser?.id);
  const [filter, setFilter] = useState('all');

  const sortedAttempts = [...attempts].sort(
    (a, b) => new Date(b.completedAt || 0) - new Date(a.completedAt || 0)
  );

  const filteredAttempts =
    filter === 'all' ? sortedAttempts : sortedAttempts.filter((attempt) => attempt.mode === filter);

  const totalAttempts = sortedAttempts.length;
  const averageScore = totalAttempts
    ? Math.round(
        sortedAttempts.reduce((sum, attempt) => sum + (attempt.scorePercent || 0), 0) /
          totalAttempts
      )
    : 0;
  const totalStars = sortedAttempts.reduce(
    (sum, attempt) => sum + (attempt.starsEarned || 0),
    0
  );
  const bestScore = totalAttempts
    ? Math.max(...sortedAttempts.map((attempt) => attempt.scorePercent || 0))
    : 0;

  return (
    <div className="student-stack">
      <div>
        <Badge variant="primary">
          <History size={14} aria-hidden="true" />
          Learning History
        </Badge>
        <h1 style={{ marginTop: 'var(--space-2)', marginBottom: 4 }}>My Attempts &amp; Scores</h1>
        <p className="text-secondary" style={{ marginBottom: 0, fontSize: 'var(--text-sm)' }}>
          Review every practice session, topic challenge, and mock examination you have completed.
        </p>
      </div>

      <div className="gamification-grid">
        <Card variant="playful" className="stat-tile">
          <div className="stat-tile__top">
            <span className="stat-tile__label">Total Attempts</span>
            <span className="stat-tile__icon" style={{ backgroundColor: '#EFF6FF', color: '#2563EB' }}>
              <BarChart3 size={22} aria-hidden="true" />
            </span>
          </div>
          <div className="stat-tile__value">{totalAttempts}</div>
        </Card>

        <Card variant="playful" className="stat-tile">
          <div className="stat-tile__top">
            <span className="stat-tile__label">Average Score</span>
            <span className="stat-tile__icon" style={{ backgroundColor: '#ECFDF5', color: '#10B981' }}>
              <Target size={22} aria-hidden="true" />
            </span>
          </div>
          <div className="stat-tile__value">{averageScore}%</div>
        </Card>

        <Card variant="playful" className="stat-tile">
          <div className="stat-tile__top">
            <span className="stat-tile__label">Best Score</span>
            <span className="stat-tile__icon" style={{ backgroundColor: '#FEFCE8', color: '#D97706' }}>
              <Trophy size={22} aria-hidden="true" />
            </span>
          </div>
          <div className="stat-tile__value">{bestScore}%</div>
        </Card>

        <Card variant="playful" className="stat-tile">
          <div className="stat-tile__top">
            <span className="stat-tile__label">Stars Earned</span>
            <span className="stat-tile__icon" style={{ backgroundColor: '#FFF7ED', color: '#EA580C' }}>
              <Star size={22} aria-hidden="true" />
            </span>
          </div>
          <div className="stat-tile__value">{totalStars}</div>
        </Card>
      </div>

      <div className="filter-pills" role="tablist" aria-label="Filter attempts by mode">
        {FILTERS.map((option) => (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={filter === option.id}
            className={`filter-pill ${filter === option.id ? 'filter-pill--active' : ''}`.trim()}
            onClick={() => setFilter(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>

      {filteredAttempts.length === 0 ? (
        <StateDisplay
          type="empty"
          title={totalAttempts === 0 ? 'No attempts yet' : 'Nothing in this filter'}
          message={
            totalAttempts === 0
              ? 'Complete a practice session, topic challenge, or mock examination to see it here.'
              : 'Try a different filter or start a new learning session.'
          }
          actionLabel="Start Learning"
          onAction={() => navigate(ROUTES.STUDENT_CLASSES)}
        />
      ) : (
        <div className="activity-list">
          {filteredAttempts.map((attempt) => {
            const resultsPath = ROUTES.STUDENT_RESULTS.replace(':attemptId', attempt.id);
            const isExam = attempt.mode === 'exam';
            return (
              <Card key={attempt.id}>
                <div className="activity-item" style={{ marginBottom: 'var(--space-3)' }}>
                  <div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', alignItems: 'center' }}>
                      <Badge variant={MODE_BADGES[attempt.mode] || 'neutral'}>
                        {ATTEMPT_MODE_LABELS[attempt.mode] || 'Attempt'}
                      </Badge>
                      {isExam && (
                        <Badge variant={attempt.passed ? 'secondary' : 'danger'}>
                          {attempt.passed ? 'Passed' : 'Not Passed'}
                        </Badge>
                      )}
                    </div>
                    <div style={{ fontWeight: 700, marginTop: 'var(--space-1)' }}>
                      {attempt.examTitle || attempt.topicTitle || 'Learning Practice'}
                    </div>
                    <div className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
                      {attempt.subjectName || attempt.subjectId || 'Subject'} ·{' '}
                      {formatDateTime(attempt.completedAt)}
                      {attempt.durationSeconds ? ` · ${formatClock(attempt.durationSeconds)}` : ''}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    <Badge variant="primary">
                      {attempt.correctCount ?? 0} / {attempt.totalQuestions ?? 0}
                    </Badge>
                    <Badge variant="accent">{attempt.scorePercent ?? 0}%</Badge>
                    <Badge variant="neutral">+{attempt.starsEarned ?? 0} ⭐</Badge>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <Button to={resultsPath} variant="outline" size="sm">
                    View Answers
                    <ArrowRight size={14} aria-hidden="true" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <Button to={ROUTES.STUDENT_CLASSES} variant="primary">
          <Clock size={16} aria-hidden="true" />
          Start a New Session
        </Button>
      </div>
    </div>
  );
}
