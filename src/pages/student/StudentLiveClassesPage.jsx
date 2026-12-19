import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  ExternalLink,
  Radio,
  Video,
} from 'lucide-react';
import { api } from '../../api/client';
import {
  formatCountdown,
  formatLearningDateTime,
  formatLearningTime,
} from '../../components/learning/LearningUtils';
import { LearningPageHeader } from '../../components/learning/LearningUI';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import StateDisplay from '../../components/ui/StateDisplay';
import SubjectIcon from '../../components/ui/SubjectIcon';
import { ROUTES } from '../../utils/routes';
import '../learning/LearningPages.css';

const STATUS_VARIANTS = {
  live_now: 'danger',
  starting_soon: 'warning',
  upcoming: 'info',
  completed: 'neutral',
  cancelled: 'neutral',
};

function statusLabel(status) {
  if (status === 'live_now') return 'Live now';
  if (status === 'starting_soon') return 'Starting soon';
  if (status === 'completed') return 'Completed';
  if (status === 'cancelled') return 'Cancelled';
  return 'Upcoming';
}

function LiveClassCard({ session, history = false }) {
  const joinable = session.joinAvailable && session.meetingUrl;
  return (
    <Card className={`live-card ${history ? 'live-card--history' : ''}`.trim()}>
      <div className="live-card__top">
        <div>
          <div className="learning-meta">
            <Badge variant={STATUS_VARIANTS[session.liveStatus] || 'neutral'}>
              {session.liveStatus === 'live_now' && <Radio size={12} aria-hidden="true" />}
              {statusLabel(session.liveStatus)}
            </Badge>
            <span className="learning-pill">
              <Video size={12} aria-hidden="true" />
              Online class
            </span>
          </div>
          <h2>{session.title}</h2>
          <div className="live-card__meta">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <SubjectIcon
                iconName={session.subject?.iconName}
                size={15}
                color={session.subject?.color || 'currentColor'}
              />
              {session.subject?.name}
            </span>
            <span>·</span>
            <span>{session.teacher?.fullName}</span>
            {session.topic?.title ? (
              <>
                <span>·</span>
                <span>{session.topic.title}</span>
              </>
            ) : null}
          </div>
        </div>
        {!history && session.liveStatus === 'upcoming' && (
          <span className="live-card__countdown">{formatCountdown(session.startsAt)}</span>
        )}
      </div>

      <div className="live-card__meta">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
          <CalendarDays size={14} aria-hidden="true" />
          {formatLearningDateTime(session.startsAt)}
        </span>
        <span>·</span>
        <span>
          {formatLearningTime(session.startsAt)} – {formatLearningTime(session.endsAt)}
        </span>
        <span>·</span>
        <span>
          <Clock3 size={14} aria-hidden="true" /> Join window opens 15 minutes before
        </span>
      </div>

      <div className="learning-actions">
        {joinable ? (
          <Button
            href={session.meetingUrl}
            target="_blank"
            rel="noreferrer"
            variant={session.liveStatus === 'live_now' ? 'primary' : 'outline'}
          >
            <ExternalLink size={15} aria-hidden="true" />
            {session.liveStatus === 'live_now' ? 'Join live class' : 'Join class'}
          </Button>
        ) : session.liveStatus === 'cancelled' ? (
          <span className="learning-pill learning-pill--muted">This class was cancelled</span>
        ) : session.liveStatus === 'completed' ? (
          <span className="learning-pill learning-pill--muted">Class has ended</span>
        ) : (
          <p className="live-join-note">
            The meeting link appears 15 minutes before the class starts.
          </p>
        )}
      </div>
    </Card>
  );
}

export default function StudentLiveClassesPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['student', 'learning', 'live-classes'],
    queryFn: () => api.get('/student/live-classes'),
    refetchInterval: 60_000,
  });

  const upcoming = data?.upcoming ?? [];
  const history = data?.history ?? [];

  return (
    <div className="learning-page">
      <LearningPageHeader
        eyebrow="Live learning"
        title="My live classes"
        description="Join your teacher's online classes from here. Meeting links become available 15 minutes before each class starts."
        actions={
          <Button to={ROUTES.STUDENT_DASHBOARD} variant="outline">
            <ArrowLeft size={16} aria-hidden="true" />
            Dashboard
          </Button>
        }
      />

      {isLoading && <StateDisplay type="loading" title="Loading live classes…" />}
      {!isLoading && error && (
        <Alert variant="error" title="Could not load live classes">
          {error.message || 'Please try again.'}
        </Alert>
      )}

      {!isLoading && !error && (
        <>
          <section aria-labelledby="upcoming-live-heading">
            <div className="learning-section-head">
              <div>
                <h2 id="upcoming-live-heading">
                  <Radio size={20} aria-hidden="true" />
                  Upcoming and live
                </h2>
                <p>Classes stay visible here until they finish.</p>
              </div>
              <Badge variant="info">{upcoming.length} scheduled</Badge>
            </div>
            {upcoming.length === 0 ? (
              <div className="learning-empty">
                <strong>No upcoming live classes.</strong>
                When your teacher schedules an online class, it will appear here with its join time.
              </div>
            ) : (
              <div className="learning-live-list">
                {upcoming.map((session) => (
                  <LiveClassCard key={session.id} session={session} />
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="past-live-heading">
            <div className="learning-section-head">
              <div>
                <h2 id="past-live-heading">
                  <Clock3 size={20} aria-hidden="true" />
                  Class history
                </h2>
                <p>Completed and cancelled online classes.</p>
              </div>
            </div>
            {history.length === 0 ? (
              <div className="learning-empty">
                <strong>No past live classes yet.</strong>
                Your class history will appear here after the first online lesson.
              </div>
            ) : (
              <div className="learning-live-list">
                {history.map((session) => (
                  <LiveClassCard key={session.id} session={session} history />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
