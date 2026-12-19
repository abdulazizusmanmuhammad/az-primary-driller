import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CalendarDays, CheckCircle2, Lock } from 'lucide-react';
import { api } from '../../api/client';
import { LearningPageHeader } from '../../components/learning/LearningUI';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import ProgressBar from '../../components/ui/ProgressBar';
import StateDisplay from '../../components/ui/StateDisplay';
import SubjectIcon from '../../components/ui/SubjectIcon';
import { ROUTES } from '../../utils/routes';
import '../learning/LearningPages.css';

export default function StudentSubjectsOverviewPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['student', 'learning', 'subjects'],
    queryFn: () => api.get('/student/subjects'),
  });

  const subjects = data?.subjects ?? [];
  const totalAvailable = subjects.reduce((sum, subject) => sum + subject.availableTopics, 0);
  const totalCompleted = subjects.reduce((sum, subject) => sum + subject.completedTopics, 0);

  return (
    <div className="learning-page">
      <LearningPageHeader
        eyebrow="Weekly learning"
        title="My subjects"
        description="Every lesson is organised by week. Available topics are ready now; future topics unlock as the term moves forward."
        actions={
          <Button to={ROUTES.STUDENT_DASHBOARD} variant="outline">
            Back to dashboard
          </Button>
        }
      />

      {isLoading && <StateDisplay type="loading" title="Loading your subjects…" />}
      {!isLoading && error && (
        <Alert variant="error" title="Could not load subjects">
          {error.message || 'Please try again.'}
        </Alert>
      )}

      {!isLoading && !error && (
        <>
          <div className="learning-stat-grid">
            <Card className="learning-stat">
              <span className="learning-stat__label">
                <BookOpen size={16} aria-hidden="true" />
                Subjects
              </span>
              <span className="learning-stat__value">{subjects.length}</span>
              <span className="learning-stat__hint">Across your class</span>
            </Card>
            <Card className="learning-stat">
              <span className="learning-stat__label">
                <CheckCircle2 size={16} aria-hidden="true" />
                Completed topics
              </span>
              <span className="learning-stat__value">
                {totalCompleted}/{totalAvailable}
              </span>
              <span className="learning-stat__hint">Available topics finished</span>
            </Card>
            <Card className="learning-stat">
              <span className="learning-stat__label">
                <CalendarDays size={16} aria-hidden="true" />
                Current week
              </span>
              <span className="learning-stat__value">{data?.currentWeek ?? 1}</span>
              <span className="learning-stat__hint">of {data?.totalWeeks ?? 12} weeks</span>
            </Card>
            <Card className="learning-stat">
              <span className="learning-stat__label">
                <Lock size={16} aria-hidden="true" />
                Locked topics
              </span>
              <span className="learning-stat__value">
                {subjects.reduce((sum, subject) => sum + subject.lockedTopics, 0)}
              </span>
              <span className="learning-stat__hint">Unlock in future weeks</span>
            </Card>
          </div>

          {subjects.length === 0 ? (
            <div className="learning-empty">
              <strong>No subjects are available yet.</strong>
              Your teacher will publish topics for your class soon.
            </div>
          ) : (
            <div className="learning-subject-grid">
              {subjects.map((subject) => (
                <Card key={subject.id} className="learning-subject-card" interactive>
                  <div className="learning-subject-card__top">
                    <span
                      className="learning-subject-card__icon"
                      style={{
                        backgroundColor: subject.bg || 'var(--color-primary-soft)',
                        color: subject.color || 'var(--color-primary)',
                      }}
                    >
                      <SubjectIcon iconName={subject.iconName} size={22} />
                    </span>
                    <Badge variant={subject.progressPercent >= 100 ? 'secondary' : 'neutral'}>
                      {subject.progressPercent}% complete
                    </Badge>
                  </div>

                  <div>
                    <h3>{subject.name}</h3>
                    <p>{subject.shortDesc}</p>
                  </div>

                  <ProgressBar
                    value={subject.progressPercent}
                    label="Subject progress"
                  />

                  <div className="learning-meta">
                    <span className="learning-pill">
                      <BookOpen size={12} aria-hidden="true" />
                      {subject.availableTopics} available
                    </span>
                    <span className="learning-pill learning-pill--primary">
                      <CheckCircle2 size={12} aria-hidden="true" />
                      {subject.completedTopics} done
                    </span>
                    {subject.lockedTopics > 0 && (
                      <span className="learning-pill learning-pill--muted">
                        <Lock size={12} aria-hidden="true" />
                        {subject.lockedTopics} locked
                      </span>
                    )}
                  </div>

                  <div className="learning-subject-card__foot">
                    <span>
                      This week: {subject.currentWeekCompleted}/{subject.currentWeekTopics}
                    </span>
                    <Link to={`${ROUTES.STUDENT_SUBJECTS}/${subject.id}`}>
                      <Button variant="primary" size="sm">
                        Open subject
                        <ArrowRight size={14} aria-hidden="true" />
                      </Button>
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
