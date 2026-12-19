import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FlaskConical,
  Lock,
  Sparkles,
} from 'lucide-react';
import { api } from '../../api/client';
import { difficultyLabel, formatLearningDate } from '../../components/learning/LearningUtils';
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

function lockLabel(availability, currentWeek) {
  if (!availability || availability.available) return '';
  if (availability.reason === 'future_week') {
    return `Unlocks in a future week (now week ${currentWeek})`;
  }
  if (availability.reason === 'scheduled_release' && availability.releaseAt) {
    return `Unlocks ${formatLearningDate(availability.releaseAt)}`;
  }
  return 'Not available yet';
}

export default function StudentSubjectDetailPage() {
  const { subjectId } = useParams();
  const { data, isLoading, error } = useQuery({
    queryKey: ['student', 'learning', 'subject', subjectId],
    queryFn: () => api.get(`/student/subjects/${subjectId}`),
    enabled: Boolean(subjectId),
  });

  if (isLoading) {
    return <StateDisplay type="loading" title="Loading subject topics…" />;
  }

  if (error) {
    return (
      <div className="learning-page">
        <Alert variant="error" title="Could not load this subject">
          {error.message || 'Please go back and choose another subject.'}
        </Alert>
        <Button to={ROUTES.STUDENT_SUBJECTS} variant="outline">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to subjects
        </Button>
      </div>
    );
  }

  const subject = data.subject;
  const weeks = data.weeks ?? [];

  return (
    <div className="learning-page">
      <LearningPageHeader
        eyebrow="Subject learning"
        title={subject.name}
        description={subject.shortDesc}
        actions={
          <Button to={ROUTES.STUDENT_SUBJECTS} variant="outline">
            <ArrowLeft size={16} aria-hidden="true" />
            All subjects
          </Button>
        }
      />

      <Card>
        <div className="learning-section-head">
          <div className="learning-meta">
            <span
              className="learning-subject-card__icon"
              style={{
                backgroundColor: subject.bg || 'var(--color-primary-soft)',
                color: subject.color || 'var(--color-primary)',
              }}
            >
              <SubjectIcon iconName={subject.iconName} size={22} />
            </span>
            <div>
              <h2 style={{ margin: 0 }}>{subject.name}</h2>
              <p>
                Week {data.currentWeek} of {data.totalWeeks} · {data.progress.availableTopics} topics
                available
              </p>
            </div>
          </div>
          <Badge variant={data.progress.progressPercent >= 100 ? 'secondary' : 'primary'}>
            {data.progress.completedTopics}/{data.progress.availableTopics} completed
          </Badge>
        </div>
        <ProgressBar value={data.progress.progressPercent} label="Subject progress" size="lg" />
      </Card>

      {weeks.length === 0 ? (
        <div className="learning-empty">
          <strong>No published topics yet.</strong>
          Topics for {subject.name} will appear here when your teacher publishes them.
        </div>
      ) : (
        <div className="learning-stack">
          {weeks.map((week) => {
            const allLocked = week.topics.every((topic) => !topic.availability?.available);
            return (
              <section
                key={week.weekNumber}
                className={`week-group ${allLocked ? 'week-group--locked' : ''}`.trim()}
                aria-labelledby={`subject-week-${week.weekNumber}`}
              >
                <div className="week-group__head">
                  <div>
                    <h2 id={`subject-week-${week.weekNumber}`}>
                      <BookOpen size={17} aria-hidden="true" /> Week {week.weekNumber}
                    </h2>
                    <p style={{ margin: '0.2rem 0 0' }}>
                      {week.topics.length} {week.topics.length === 1 ? 'topic' : 'topics'}
                    </p>
                  </div>
                  <div className="learning-meta">
                    {week.isCurrentWeek && (
                      <span className="learning-pill learning-pill--primary">
                        <Sparkles size={12} aria-hidden="true" />
                        Current week
                      </span>
                    )}
                    {week.isFutureWeek && (
                      <span className="learning-pill learning-pill--muted">
                        <Lock size={12} aria-hidden="true" />
                        Future week
                      </span>
                    )}
                  </div>
                </div>
                <div className="week-group__body">
                  {week.topics.map((topic) => {
                    const available = Boolean(topic.availability?.available);
                    const row = (
                      <div
                        className={`learning-topic-row ${
                          available ? '' : 'learning-topic-row--locked'
                        }`.trim()}
                      >
                        <span className="learning-topic-row__icon">
                          {available ? (
                            <BookOpen size={20} aria-hidden="true" />
                          ) : (
                            <Lock size={19} aria-hidden="true" />
                          )}
                        </span>
                        <span className="learning-topic-row__body">
                          <span className="learning-topic-row__title">{topic.title}</span>
                          {available && topic.description ? (
                            <span className="learning-topic-row__meta">{topic.description}</span>
                          ) : null}
                          <span className="learning-topic-row__meta">
                            <span>{difficultyLabel(topic.difficulty)}</span>
                            {topic.estimatedMinutes ? (
                              <>
                                <span>·</span>
                                <span>
                                  <Clock3 size={11} aria-hidden="true" /> {topic.estimatedMinutes} min
                                </span>
                              </>
                            ) : null}
                            {available ? (
                              <>
                                <span>·</span>
                                <span>
                                  {topic.isCompleted ? (
                                    <>
                                      <CheckCircle2 size={11} aria-hidden="true" /> Completed
                                    </>
                                  ) : (
                                    <>
                                      <FlaskConical size={11} aria-hidden="true" /> Ready to learn
                                    </>
                                  )}
                                </span>
                              </>
                            ) : (
                              <>
                                <span>·</span>
                                <span>{lockLabel(topic.availability, data.currentWeek)}</span>
                              </>
                            )}
                          </span>
                        </span>
                        <span className="learning-topic-row__action">
                          {available ? (
                            <span
                              className={`ui-btn ${
                                topic.isCompleted ? 'ui-btn--outline' : 'ui-btn--primary'
                              } ui-btn--sm`}
                            >
                              {topic.isCompleted ? 'Review' : topic.progress?.notesRead ? 'Continue' : 'Open'}
                              <ArrowRight size={14} aria-hidden="true" />
                            </span>
                          ) : (
                            <Badge variant="neutral">Locked</Badge>
                          )}
                        </span>
                      </div>
                    );

                    return available ? (
                      <Link
                        key={topic.id}
                        to={`${ROUTES.STUDENT_TOPICS}/${topic.id}`}
                        style={{ display: 'block', textDecoration: 'none', color: 'inherit' }}
                      >
                        {row}
                      </Link>
                    ) : (
                      <div key={topic.id}>{row}</div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <Card>
        <div className="learning-section-head">
          <h2>
            <CalendarDays size={19} aria-hidden="true" />
            How weekly learning works
          </h2>
        </div>
        <div className="learning-meta">
          <span className="learning-pill learning-pill--primary">1. Read the topic notes</span>
          <span className="learning-pill">2. Complete required practice tests</span>
          <span className="learning-pill">3. Unlock the topic mock</span>
          <span className="learning-pill learning-pill--success">4. Finish the topic</span>
        </div>
      </Card>
    </div>
  );
}
