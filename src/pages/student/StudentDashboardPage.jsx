import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  ExternalLink,
  Flame,
  Lock,
  PlayCircle,
  Sparkles,
  StickyNote,
  Target,
  Trophy,
  Video,
} from 'lucide-react';
import { api } from '../../api/client';
import StudentWelcomeIllustration from '../../components/illustrations/StudentWelcomeIllustration';
import {
  formatCountdown,
  formatLearningDate,
  formatLearningDateTime,
} from '../../components/learning/LearningUtils';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import ProgressBar from '../../components/ui/ProgressBar';
import StateDisplay from '../../components/ui/StateDisplay';
import SubjectIcon from '../../components/ui/SubjectIcon';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/routes';
import '../learning/LearningPages.css';
import '../notes/NotesPages.css';
import './StudentPages.css';

function formatNoteDate(value) {
  if (!value) return '';
  return new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'short' }).format(
    new Date(value)
  );
}

export default function StudentDashboardPage() {
  const { currentUser } = useAuth();
  const learningQuery = useQuery({
    queryKey: ['student', 'learning', 'home'],
    queryFn: () => api.get('/student/learning/home'),
    staleTime: 20_000,
  });
  const notesQuery = useQuery({
    queryKey: ['student', 'notes', 'summary'],
    queryFn: () => api.get('/student/notes?pageSize=3'),
  });

  const home = learningQuery.data;
  const firstName = home?.student?.fullName?.split(' ')[0] || currentUser?.name?.split(' ')[0] || 'Scholar';
  const recentNotes = notesQuery.data?.notes ?? [];
  const unreadNotes = notesQuery.data?.unreadCount ?? 0;
  const weeklyTopics = home?.weeklyTopics ?? [];
  const pendingTests = home?.pendingTests ?? [];
  const subjects = home?.subjects ?? [];
  const liveClass = home?.upcomingLiveClass;
  const progress = home?.progress;

  if (learningQuery.isLoading) {
    return <StateDisplay type="loading" title="Loading your learning week…" />;
  }

  if (learningQuery.error) {
    return (
      <Alert variant="error" title="Could not load your learning dashboard">
        {learningQuery.error.message || 'Please try again.'}
      </Alert>
    );
  }

  return (
    <div className="student-stack">
      <section className="student-hero" aria-labelledby="student-welcome-heading">
        <div>
          <Badge variant="accent">
            <Sparkles size={14} aria-hidden="true" />
            {home?.student?.className || currentUser?.className || 'Primary'} · Week{' '}
            {home?.academic?.currentWeek ?? 1} of {home?.academic?.totalWeeks ?? 12}
          </Badge>
          <h1 id="student-welcome-heading" className="student-hero__title">
            {firstName}, your weekly learning adventure is ready!
          </h1>
          <p className="student-hero__text">
            {progress?.pendingTopics
              ? `${progress.pendingTopics} ${progress.pendingTopics === 1 ? 'topic is' : 'topics are'} waiting for you this term. Read the notes, complete your practice tests, then unlock the topic mock.`
              : 'You have completed every available topic. Keep your streak alive by reviewing a topic or checking your upcoming live class.'}
          </p>
          <div className="student-hero__actions">
            <Button to={ROUTES.STUDENT_SUBJECTS} variant="primary" size="lg">
              <BookOpen size={18} aria-hidden="true" />
              Start learning
            </Button>
            <Button to={ROUTES.STUDENT_LIVE_CLASSES} variant="accent" size="lg">
              <Video size={18} aria-hidden="true" />
              Live classes
            </Button>
            {pendingTests[0] && (
              <Button
                to={`/student/learning-tests/practice/${pendingTests[0].id}`}
                variant="primary"
                size="lg"
                className="student-hero__secondary"
              >
                <ClipboardList size={18} aria-hidden="true" />
                Next test
              </Button>
            )}
          </div>
        </div>
        <div className="student-hero__visual">
          <StudentWelcomeIllustration />
        </div>
      </section>

      <section aria-labelledby="student-notes-heading">
        <Card className="notes-summary-card">
          <div className="notes-summary-head">
            <h2 id="student-notes-heading">
              <StickyNote size={20} aria-hidden="true" />
              My Notes
              {unreadNotes > 0 && <Badge variant="warning">{unreadNotes} new</Badge>}
            </h2>
            <Button to={ROUTES.STUDENT_NOTES} variant="outline" size="sm">
              View all notes
              <ArrowRight size={14} aria-hidden="true" />
            </Button>
          </div>

          {notesQuery.isLoading ? (
            <p className="notes-muted" style={{ margin: 0 }}>
              Loading your notes…
            </p>
          ) : notesQuery.error ? (
            <p className="notes-muted" style={{ margin: 0 }}>
              Notes could not be loaded right now.
            </p>
          ) : recentNotes.length === 0 ? (
            <p className="notes-muted" style={{ margin: 0 }}>
              No notes from your teachers yet. Check back soon!
            </p>
          ) : (
            <ul className="notes-summary-list">
              {recentNotes.map((note) => (
                <li key={note.id}>
                  <Link to={`${ROUTES.STUDENT_NOTES}/${note.id}`} className="notes-summary-item">
                    <span
                      className={`notes-summary-dot ${
                        note.isRead ? '' : 'notes-summary-dot--unread'
                      }`.trim()}
                      aria-hidden="true"
                    />
                    <span className="notes-summary-item__body">
                      <span className="notes-summary-item__title">{note.title}</span>
                      <span className="notes-summary-item__meta">
                        {note.subjectName} · {note.teacherName} · {formatNoteDate(note.publishedAt)}
                      </span>
                    </span>
                    {!note.isRead && <Badge variant="warning">New</Badge>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      <section aria-label="Your weekly progress">
        <div className="learning-stat-grid">
          <Card className="learning-stat">
            <span className="learning-stat__label">
              <Target size={16} aria-hidden="true" />
              This week
            </span>
            <span className="learning-stat__value">
              {progress?.weeklyCompleted ?? 0}/{progress?.weeklyTopics ?? 0}
            </span>
            <span className="learning-stat__hint">Topics completed this week</span>
            <ProgressBar value={progress?.weeklyPercent ?? 0} label="Weekly progress" />
          </Card>
          <Card className="learning-stat">
            <span className="learning-stat__label">
              <Trophy size={16} aria-hidden="true" />
              Overall
            </span>
            <span className="learning-stat__value">{progress?.overallPercent ?? 0}%</span>
            <span className="learning-stat__hint">
              {progress?.completedTopics ?? 0} of {progress?.availableTopics ?? 0} available topics
            </span>
            <ProgressBar value={progress?.overallPercent ?? 0} label="Term progress" />
          </Card>
          <Card className="learning-stat">
            <span className="learning-stat__label">
              <ClipboardList size={16} aria-hidden="true" />
              Tests waiting
            </span>
            <span className="learning-stat__value">{pendingTests.length}</span>
            <span className="learning-stat__hint">
              {home?.completedTests?.length ?? 0} practice tests completed
            </span>
            <Button to={ROUTES.STUDENT_HISTORY} variant="outline" size="sm">
              View results
            </Button>
          </Card>
          <Card className="learning-stat">
            <span className="learning-stat__label">
              <Lock size={16} aria-hidden="true" />
              Coming soon
            </span>
            <span className="learning-stat__value">{progress?.lockedTopics ?? 0}</span>
            <span className="learning-stat__hint">Topics unlock week by week</span>
            <Link to={ROUTES.STUDENT_SUBJECTS} className="learning-pill learning-pill--primary">
              Explore subjects
              <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </Card>
        </div>
      </section>

      <div className="learning-grid learning-grid--two">
        <section aria-labelledby="weekly-learning-heading">
          <Card>
            <div className="learning-section-head">
              <div>
                <h2 id="weekly-learning-heading">
                  <Flame size={20} aria-hidden="true" />
                  This week&apos;s topics
                </h2>
                <p>
                  {home?.academic?.term?.name} · {formatLearningDate(home?.academic?.weekStartsAt)} –{' '}
                  {formatLearningDate(home?.academic?.weekEndsAt)}
                </p>
              </div>
              <Button to={ROUTES.STUDENT_SUBJECTS} variant="outline" size="sm">
                All subjects
                <ArrowRight size={14} aria-hidden="true" />
              </Button>
            </div>

            {weeklyTopics.length === 0 ? (
              <div className="learning-empty">
                <strong>No topics released this week yet.</strong>
                Your next set of lessons will appear here when your teacher publishes them.
              </div>
            ) : (
              <div className="learning-topic-list">
                {weeklyTopics.map((topic) => {
                  const subject = subjects.find((item) => item.id === topic.subjectId);
                  return (
                    <Link
                      key={topic.id}
                      to={`/student/topics/${topic.id}`}
                      className="learning-topic-row"
                    >
                      <span
                        className="learning-topic-row__icon"
                        style={
                          subject?.bg
                            ? { backgroundColor: subject.bg, color: subject.color || '#1d4ed8' }
                            : undefined
                        }
                      >
                        <SubjectIcon iconName={subject?.iconName} size={20} />
                      </span>
                      <span className="learning-topic-row__body">
                        <span className="learning-topic-row__title">{topic.title}</span>
                        <span className="learning-topic-row__meta">
                          <span>{topic.subjectName}</span>
                          <span>·</span>
                          <span>{topic.estimatedMinutes ? `${topic.estimatedMinutes} min` : 'Self-paced'}</span>
                        </span>
                        <span className="learning-meta" style={{ marginTop: '0.35rem' }}>
                          <span className="learning-pill">
                            <StickyNote size={12} aria-hidden="true" />
                            {topic.notesRead ? 'Notes read' : 'Notes to read'}
                          </span>
                          <span
                            className={`learning-pill ${
                              topic.allRequiredTestsCompleted ? 'learning-pill--success' : ''
                            }`}
                          >
                            <ClipboardList size={12} aria-hidden="true" />
                            {topic.allRequiredTestsCompleted ? 'Tests done' : 'Tests pending'}
                          </span>
                          {topic.mockCompleted && (
                            <span className="learning-pill learning-pill--success">
                              <CheckCircle2 size={12} aria-hidden="true" />
                              Mock done
                            </span>
                          )}
                        </span>
                      </span>
                      <span className="learning-topic-row__action">
                        {topic.isCompleted ? (
                          <Badge variant="secondary">Completed</Badge>
                        ) : (
                          <Button variant="primary" size="sm">
                            {topic.notesRead ? 'Continue' : 'Start'}
                            <ArrowRight size={14} aria-hidden="true" />
                          </Button>
                        )}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </Card>
        </section>

        <div className="learning-stack">
          <Card>
            <div className="learning-section-head">
              <h2>
                <ClipboardList size={19} aria-hidden="true" />
                Practice waiting
              </h2>
            </div>
            {pendingTests.length === 0 ? (
              <div className="learning-empty">
                <strong>All caught up.</strong>
                Every released practice test has been attempted.
              </div>
            ) : (
              <div className="learning-topic-list">
                {pendingTests.slice(0, 4).map((test) => (
                  <Link
                    key={test.id}
                    to={`/student/learning-tests/practice/${test.id}`}
                    className="learning-topic-row"
                  >
                    <span className="learning-topic-row__icon">
                      <PlayCircle size={20} aria-hidden="true" />
                    </span>
                    <span className="learning-topic-row__body">
                      <span className="learning-topic-row__title">{test.title}</span>
                      <span className="learning-topic-row__meta">
                        <span>{test.subjectName}</span>
                        <span>·</span>
                        <span>{test.questionCount} questions</span>
                        {test.durationMinutes ? (
                          <>
                            <span>·</span>
                            <span>{test.durationMinutes} min</span>
                          </>
                        ) : null}
                      </span>
                    </span>
                    <ArrowRight size={17} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <div className="learning-section-head">
              <h2>
                <Video size={19} aria-hidden="true" />
                Next live class
              </h2>
              <Link to={ROUTES.STUDENT_LIVE_CLASSES} className="learning-pill learning-pill--primary">
                All classes
              </Link>
            </div>
            {liveClass ? (
              <div className="learning-stack">
                <div>
                  <Badge variant="info">{liveClass.status?.replaceAll('_', ' ') || 'Scheduled'}</Badge>
                  <h3 style={{ margin: '0.5rem 0 0.2rem' }}>{liveClass.title}</h3>
                  <p className="text-secondary" style={{ margin: 0 }}>
                    {liveClass.subject?.name} · {formatLearningDateTime(liveClass.startsAt)}
                  </p>
                </div>
                <span className="learning-pill">
                  <Clock3 size={13} aria-hidden="true" />
                  {formatCountdown(liveClass.startsAt)}
                </span>
                {liveClass.joinAvailable && liveClass.meetingUrl ? (
                  <Button
                    href={liveClass.meetingUrl}
                    target="_blank"
                    rel="noreferrer"
                    variant="primary"
                  >
                    <ExternalLink size={15} aria-hidden="true" />
                    Join class
                  </Button>
                ) : (
                  <p className="live-join-note">
                    The join button appears 15 minutes before the class starts.
                  </p>
                )}
              </div>
            ) : (
              <div className="learning-empty">
                <strong>No live class scheduled.</strong>
                Your teacher will add a meeting link when the next class is ready.
              </div>
            )}
          </Card>
        </div>
      </div>

      <section aria-labelledby="dashboard-subjects-heading">
        <div className="learning-section-head">
          <div>
            <h2 id="dashboard-subjects-heading">
              <BookOpen size={20} aria-hidden="true" />
              Your subjects
            </h2>
            <p>Open a subject to see every topic and week.</p>
          </div>
        </div>
        <div className="learning-subject-grid">
          {subjects.map((subject) => (
            <Card key={subject.id} className="learning-subject-card" interactive>
              <div className="learning-subject-card__top">
                <span
                  className="learning-subject-card__icon"
                  style={{ backgroundColor: subject.bg || 'var(--color-primary-soft)', color: subject.color || 'var(--color-primary)' }}
                >
                  <SubjectIcon iconName={subject.iconName} size={22} />
                </span>
                <Badge variant={subject.progressPercent >= 100 ? 'secondary' : 'neutral'}>
                  {subject.progressPercent}%
                </Badge>
              </div>
              <div>
                <h3>{subject.name}</h3>
                <p>{subject.shortDesc}</p>
              </div>
              <ProgressBar value={subject.progressPercent} />
              <div className="learning-subject-card__foot">
                <span>
                  {subject.completedTopics}/{subject.availableTopics} available complete
                </span>
                <Link
                  to={`${ROUTES.STUDENT_SUBJECTS}/${subject.id}`}
                  aria-label={`Open ${subject.name}`}
                  className="ui-btn ui-btn--outline ui-btn--sm"
                >
                  Open
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section aria-labelledby="dashboard-results-heading">
        <Card>
          <div className="learning-section-head">
            <div>
              <h2 id="dashboard-results-heading">
                <Trophy size={20} aria-hidden="true" />
                Recent test results
              </h2>
              <p>Your latest submitted practice tests and topic mocks.</p>
            </div>
            <Button to={ROUTES.STUDENT_HISTORY} variant="outline" size="sm">
              Full history
            </Button>
          </div>
          {home?.recentResults?.length ? (
            <div className="learning-result-list">
              {home.recentResults.map((result) => (
                <Link
                  key={result.id}
                  to={`/student/learning-results/${result.id}`}
                  className="learning-topic-row"
                >
                  <span className="learning-topic-row__icon">
                    <Trophy size={20} aria-hidden="true" />
                  </span>
                  <span className="learning-topic-row__body">
                    <span className="learning-topic-row__title">{result.title}</span>
                    <span className="learning-topic-row__meta">
                      <span>{result.subjectName}</span>
                      <span>·</span>
                      <span>{result.topicTitle}</span>
                      <span>·</span>
                      <span>{formatLearningDate(result.submittedAt)}</span>
                    </span>
                  </span>
                  <Badge variant={result.percent >= 50 ? 'secondary' : 'warning'}>
                    {result.percent}%
                  </Badge>
                </Link>
              ))}
            </div>
          ) : (
            <div className="learning-empty">
              <strong>No results yet.</strong>
              Complete a practice test to see your score here.
            </div>
          )}
        </Card>
      </section>

      <section aria-label="Weekly learning calendar">
        <Card>
          <div className="learning-section-head">
            <div>
              <h2>
                <CalendarDays size={20} aria-hidden="true" />
                Week at a glance
              </h2>
              <p>
                {formatLearningDate(home?.academic?.weekStartsAt)} to{' '}
                {formatLearningDate(home?.academic?.weekEndsAt)}
              </p>
            </div>
          </div>
          <div className="learning-meta">
            <span className="learning-pill learning-pill--primary">
              <BookOpen size={13} aria-hidden="true" />
              {weeklyTopics.length} topics released
            </span>
            <span className="learning-pill">
              <CheckCircle2 size={13} aria-hidden="true" />
              {progress?.weeklyCompleted ?? 0} completed
            </span>
            <span className="learning-pill">
              <ClipboardList size={13} aria-hidden="true" />
              {pendingTests.length} tests pending
            </span>
            <span className="learning-pill">
              <Lock size={13} aria-hidden="true" />
              {progress?.lockedTopics ?? 0} locked
            </span>
          </div>
        </Card>
      </section>
    </div>
  );
}
