import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarDays,
  ExternalLink,
  Radio,
  Users,
  Video,
  XCircle,
} from 'lucide-react';
import { api } from '../../api/client';
import { formatLearningDateTime } from '../../components/learning/LearningUtils';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import StateDisplay from '../../components/ui/StateDisplay';
import '../learning/LearningPages.css';

const STATUS_VARIANTS = {
  live_now: 'danger',
  starting_soon: 'warning',
  upcoming: 'info',
  completed: 'neutral',
  cancelled: 'neutral',
};

export default function AdminLiveMonitor({ classes, subjects }) {
  const queryClient = useQueryClient();
  const [classId, setClassId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  const selectedClass = classes.find((item) => item.id === classId);
  const subjectOptions =
    selectedClass?.subjects?.length > 0 ? selectedClass.subjects : subjects;

  const params = new URLSearchParams();
  if (classId) params.set('classId', classId);
  if (subjectId) params.set('subjectId', subjectId);
  if (status) params.set('status', status);
  const queryString = params.toString();

  const sessionsQuery = useQuery({
    queryKey: ['admin', 'learning', 'live-classes', classId, subjectId, status],
    queryFn: () =>
      api.get(`/admin/live-classes${queryString ? `?${queryString}` : ''}`),
    refetchInterval: 60_000,
  });

  const cancelMutation = useMutation({
    mutationFn: (id) => api.post(`/admin/live-classes/${id}/cancel`),
    onSuccess: () => {
      setError('');
      queryClient.invalidateQueries({ queryKey: ['admin', 'learning'] });
    },
    onError: (mutationError) => setError(mutationError.message),
  });

  const sessions = sessionsQuery.data?.sessions ?? [];

  return (
    <div className="learning-stack">
      <Card>
        <div className="learning-section-head">
          <div>
            <h2>
              <Radio size={20} aria-hidden="true" />
              Live class monitoring
            </h2>
            <p>Review every online class, join links, and cancel unsafe or obsolete sessions.</p>
          </div>
          <Badge variant="info">{sessions.length} sessions</Badge>
        </div>
        <div className="learning-form">
          <div className="learning-form-grid learning-form-grid--three">
            <label>
              <span>Class</span>
              <select
                value={classId}
                onChange={(event) => {
                  setClassId(event.target.value);
                  setSubjectId('');
                }}
              >
                <option value="">All classes</option>
                {classes.map((classGroup) => (
                  <option key={classGroup.id} value={classGroup.id}>
                    {classGroup.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Subject</span>
              <select
                value={subjectId}
                onChange={(event) => setSubjectId(event.target.value)}
                disabled={!classId && !subjectOptions.length}
              >
                <option value="">All subjects</option>
                {subjectOptions.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Status</span>
              <select value={status} onChange={(event) => setStatus(event.target.value)}>
                <option value="">All statuses</option>
                <option value="scheduled">Scheduled</option>
                <option value="cancelled">Cancelled</option>
                <option value="completed">Completed</option>
              </select>
            </label>
          </div>
        </div>
      </Card>

      {error && (
        <Alert variant="error" title="Could not cancel the live class">
          {error}
        </Alert>
      )}

      {sessionsQuery.isLoading ? (
        <StateDisplay type="loading" title="Loading live classes…" />
      ) : sessionsQuery.error ? (
        <Alert variant="error" title="Could not load live classes">
          {sessionsQuery.error.message}
        </Alert>
      ) : sessions.length === 0 ? (
        <div className="learning-empty">
          <strong>No live classes match these filters.</strong>
          Teachers create online classes from their schedule page.
        </div>
      ) : (
        <div className="learning-live-list">
          {sessions.map((session) => {
            const canCancel =
              session.liveStatus !== 'completed' && session.status !== 'cancelled';
            return (
              <Card key={session.id} className="live-card">
                <div className="live-card__top">
                  <div>
                    <div className="learning-meta">
                      <Badge variant={STATUS_VARIANTS[session.liveStatus] || 'neutral'}>
                        {String(session.liveStatus).replaceAll('_', ' ')}
                      </Badge>
                      <Badge variant={session.status === 'cancelled' ? 'danger' : 'neutral'}>
                        {session.status}
                      </Badge>
                      {session.meetingPlatform && (
                        <span className="learning-pill">
                          {String(session.meetingPlatform).replaceAll('_', ' ')}
                        </span>
                      )}
                    </div>
                    <h2>{session.title}</h2>
                    <div className="live-card__meta">
                      <span>{session.class?.name}</span>
                      <span>·</span>
                      <span>{session.subject?.name}</span>
                      <span>·</span>
                      <span>{session.teacher?.fullName}</span>
                    </div>
                  </div>
                  <div className="learning-form-actions">
                    {session.meetingUrl && (
                      <Button
                        href={session.meetingUrl}
                        target="_blank"
                        rel="noreferrer"
                        variant="outline"
                        size="sm"
                      >
                        <ExternalLink size={14} aria-hidden="true" />
                        Open link
                      </Button>
                    )}
                    {canCancel && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (window.confirm(`Cancel "${session.title}"?`)) {
                            cancelMutation.mutate(session.id);
                          }
                        }}
                        disabled={cancelMutation.isPending}
                      >
                        <XCircle size={14} aria-hidden="true" />
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>
                <div className="live-card__meta">
                  <span>
                    <CalendarDays size={14} aria-hidden="true" />{' '}
                    {formatLearningDateTime(session.startsAt)} –{' '}
                    {formatLearningDateTime(session.endsAt)}
                  </span>
                  <span>·</span>
                  <span>
                    <Video size={14} aria-hidden="true" /> Online
                  </span>
                  <span>·</span>
                  <span>
                    <Users size={14} aria-hidden="true" /> {session._count?.attendance ?? 0}{' '}
                    attendance records
                  </span>
                </div>
                {session.topic?.title && (
                  <span className="learning-pill">Topic: {session.topic.title}</span>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
