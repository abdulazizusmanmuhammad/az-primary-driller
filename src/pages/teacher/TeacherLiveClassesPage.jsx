import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ExternalLink,
  Pencil,
  Plus,
  Trash2,
  Video,
  XCircle,
} from 'lucide-react';
import { api } from '../../api/client';
import {
  PageHeader,
  QueryState,
  StatusBadge,
  formatDateTime,
  toDateTimeInput,
  toIsoOrNull,
} from '../../components/teacher/TeacherUI';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { ROUTES } from '../../utils/routes';
import '../learning/LearningPages.css';
import './TeacherPages.css';

const EMPTY_FORM = {
  id: null,
  classId: '',
  subjectId: '',
  topicId: '',
  title: '',
  description: '',
  meetingPlatform: 'google_meet',
  meetingUrl: '',
  startsAt: '',
  endsAt: '',
  status: 'scheduled',
};

export default function TeacherLiveClassesPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');

  const sessionsQuery = useQuery({
    queryKey: ['teacher', 'sessions', 'online'],
    queryFn: () => api.get('/teacher/sessions?type=online'),
    refetchInterval: 60_000,
  });

  const classesQuery = useQuery({
    queryKey: ['teacher', 'classes'],
    queryFn: () => api.get('/teacher/classes'),
  });

  const classes = classesQuery.data?.classes ?? [];
  const sessions = sessionsQuery.data?.sessions ?? [];
  const activeForm = form ?? EMPTY_FORM;
  const selectedClass = classes.find((item) => item.id === activeForm.classId);
  const subjectOptions = selectedClass?.subjects ?? [];

  const topicsQuery = useQuery({
    queryKey: ['teacher', 'learning', 'topics', activeForm.classId, activeForm.subjectId],
    queryFn: () =>
      api.get(
        `/teacher/learning/topics?classId=${activeForm.classId}&subjectId=${activeForm.subjectId}`
      ),
    enabled: Boolean(form && activeForm.classId && activeForm.subjectId),
  });

  const topics = topicsQuery.data?.topics ?? [];

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      form?.id
        ? api.patch(`/teacher/sessions/${form.id}`, payload)
        : api.post('/teacher/sessions', payload),
    onSuccess: () => {
      setForm(null);
      setError('');
      queryClient.invalidateQueries({ queryKey: ['teacher'] });
    },
    onError: (mutationError) => setError(mutationError.message),
  });

  const cancelMutation = useMutation({
    mutationFn: (id) => api.patch(`/teacher/sessions/${id}`, { status: 'cancelled' }),
    onSuccess: () => {
      setError('');
      queryClient.invalidateQueries({ queryKey: ['teacher'] });
    },
    onError: (mutationError) => setError(mutationError.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/teacher/sessions/${id}`),
    onSuccess: () => {
      setError('');
      queryClient.invalidateQueries({ queryKey: ['teacher'] });
    },
    onError: (mutationError) => setError(mutationError.message),
  });

  function update(field, value) {
    setForm((current) => {
      const base = current ?? EMPTY_FORM;
      return {
        ...base,
        [field]: value,
        ...(field === 'classId' ? { subjectId: '', topicId: '' } : {}),
        ...(field === 'subjectId' ? { topicId: '' } : {}),
      };
    });
  }

  function startCreate() {
    setError('');
    setForm({ ...EMPTY_FORM });
  }

  function startEdit(session) {
    setError('');
    setForm({
      id: session.id,
      classId: session.classId,
      subjectId: session.subjectId,
      topicId: session.topicId ?? '',
      title: session.title,
      description: session.description ?? '',
      meetingPlatform: session.meetingPlatform ?? 'google_meet',
      meetingUrl: session.meetingUrl ?? '',
      startsAt: toDateTimeInput(session.startsAt),
      endsAt: toDateTimeInput(session.endsAt),
      status: session.status,
    });
  }

  function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!form) return;
    saveMutation.mutate({
      classId: form.classId,
      subjectId: form.subjectId,
      topicId: form.topicId || null,
      type: 'online',
      status: form.status,
      title: form.title,
      description: form.description || null,
      meetingPlatform: form.meetingPlatform,
      meetingUrl: form.meetingUrl || null,
      startsAt: toIsoOrNull(new Date(form.startsAt)),
      endsAt: toIsoOrNull(new Date(form.endsAt)),
    });
  }

  return (
    <div className="teacher-page">
      <PageHeader
        eyebrow="Online classes"
        title="Live class management"
        description="Create and reschedule online classes, add validated Google Meet, Zoom, or Teams links, and keep students notified automatically."
        actions={
          <Button variant="primary" onClick={startCreate}>
            <Plus size={16} aria-hidden="true" />
            New live class
          </Button>
        }
      />

      {error && (
        <div className="teacher-alert">
          <Alert variant="error" title="Live class change failed">
            {error}
          </Alert>
        </div>
      )}

      {form && (
        <Card className="teacher-form-card">
          <div className="learning-section-head">
            <div>
              <h2>{form.id ? 'Edit live class' : 'Schedule a live class'}</h2>
              <p>Meeting links must match the selected platform.</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => setForm(null)}>
              Close
            </Button>
          </div>
          <form className="learning-form" onSubmit={handleSubmit}>
            <div className="learning-form-grid">
              <label>
                <span>Class</span>
                <select
                  required
                  value={form.classId}
                  onChange={(event) => update('classId', event.target.value)}
                >
                  <option value="">Select class</option>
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
                  required
                  value={form.subjectId}
                  onChange={(event) => update('subjectId', event.target.value)}
                  disabled={!form.classId}
                >
                  <option value="">Select subject</option>
                  {subjectOptions.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="learning-form-grid">
              <label>
                <span>Topic (optional)</span>
                <select
                  value={form.topicId}
                  onChange={(event) => update('topicId', event.target.value)}
                  disabled={!form.subjectId}
                >
                  <option value="">No specific topic</option>
                  {topics.map((topic) => (
                    <option key={topic.id} value={topic.id}>
                      Week {topic.weekNumber ?? '—'} · {topic.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Status</span>
                <select
                  value={form.status}
                  onChange={(event) => update('status', event.target.value)}
                >
                  <option value="scheduled">Scheduled</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="completed">Completed</option>
                </select>
              </label>
            </div>

            <label>
              <span>Class title</span>
              <input
                required
                value={form.title}
                onChange={(event) => update('title', event.target.value)}
                placeholder="e.g. Fractions live revision"
              />
            </label>

            <div className="learning-form-grid">
              <label>
                <span>Starts</span>
                <input
                  required
                  type="datetime-local"
                  value={form.startsAt}
                  onChange={(event) => update('startsAt', event.target.value)}
                />
              </label>
              <label>
                <span>Ends</span>
                <input
                  required
                  type="datetime-local"
                  value={form.endsAt}
                  onChange={(event) => update('endsAt', event.target.value)}
                />
              </label>
            </div>

            <div className="learning-form-grid">
              <label>
                <span>Meeting platform</span>
                <select
                  value={form.meetingPlatform}
                  onChange={(event) => update('meetingPlatform', event.target.value)}
                >
                  <option value="google_meet">Google Meet</option>
                  <option value="zoom">Zoom</option>
                  <option value="microsoft_teams">Microsoft Teams</option>
                  <option value="other">Other HTTPS link</option>
                </select>
              </label>
              <label>
                <span>Meeting link</span>
                <input
                  required
                  type="url"
                  value={form.meetingUrl}
                  onChange={(event) => update('meetingUrl', event.target.value)}
                  placeholder={
                    form.meetingPlatform === 'google_meet'
                      ? 'https://meet.google.com/...'
                      : form.meetingPlatform === 'zoom'
                        ? 'https://....zoom.us/...'
                        : form.meetingPlatform === 'microsoft_teams'
                          ? 'https://teams.microsoft.com/...'
                          : 'https://...'
                  }
                />
              </label>
            </div>

            <label>
              <span>Description</span>
              <textarea
                rows={2}
                value={form.description}
                onChange={(event) => update('description', event.target.value)}
              />
            </label>

            <div className="learning-form-actions">
              <Button type="submit" variant="primary" disabled={saveMutation.isPending}>
                {saveMutation.isPending
                  ? 'Saving…'
                  : form.id
                    ? 'Save changes'
                    : 'Schedule live class'}
              </Button>
              <Button variant="outline" onClick={() => setForm(null)} disabled={saveMutation.isPending}>
                Cancel
              </Button>
              <span className="learning-pill">
                Students see the join link 15 minutes before the start.
              </span>
            </div>
          </form>
        </Card>
      )}

      <QueryState
        isLoading={sessionsQuery.isLoading}
        error={sessionsQuery.error}
        isEmpty={sessions.length === 0}
        emptyTitle="No online classes"
        emptyMessage="Create a live class with a Google Meet, Zoom, or Microsoft Teams link."
      >
        <div className="learning-live-list">
          {sessions.map((session) => {
            const canCancel =
              session.status === 'scheduled' && session.liveStatus !== 'completed';
            return (
              <Card key={session.id} className="live-card">
                <div className="live-card__top">
                  <div>
                    <div className="learning-meta">
                      <StatusBadge status={session.status} />
                      <span className="learning-pill learning-pill--primary">
                        {String(session.liveStatus ?? 'upcoming').replaceAll('_', ' ')}
                      </span>
                      {session.meetingPlatform && (
                        <span className="learning-pill">
                          {String(session.meetingPlatform).replaceAll('_', ' ')}
                        </span>
                      )}
                    </div>
                    <h2>{session.title}</h2>
                    <div className="live-card__meta">
                      <span>
                        {session.class?.name} · {session.subject?.name}
                      </span>
                      {session.topic?.title ? (
                        <>
                          <span>·</span>
                          <span>{session.topic.title}</span>
                        </>
                      ) : null}
                    </div>
                    <div className="live-card__meta">
                      <span>{formatDateTime(session.startsAt)}</span>
                      <span>–</span>
                      <span>{formatDateTime(session.endsAt)}</span>
                    </div>
                  </div>
                  <div className="learning-form-actions">
                    {session.meetingUrl && (
                      <Button
                        href={session.meetingUrl}
                        variant="primary"
                        size="sm"
                        target="_blank"
                        rel="noreferrer"
                      >
                        <ExternalLink size={14} aria-hidden="true" />
                        Open meeting
                      </Button>
                    )}
                    <Button variant="outline" size="sm" onClick={() => startEdit(session)}>
                      <Pencil size={14} aria-hidden="true" />
                      Edit
                    </Button>
                    {canCancel && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (window.confirm(`Cancel "${session.title}"?`)) {
                            cancelMutation.mutate(session.id);
                          }
                        }}
                      >
                        <XCircle size={14} aria-hidden="true" />
                        Cancel
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (window.confirm(`Delete "${session.title}" permanently?`)) {
                          deleteMutation.mutate(session.id);
                        }
                      }}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      Delete
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </QueryState>

      <Card>
        <div className="learning-section-head">
          <div>
            <h2>
              <Video size={19} aria-hidden="true" />
              Need a face-to-face class?
            </h2>
            <p>Use the class schedule for venue-based and exam sessions.</p>
          </div>
          <Button to={ROUTES.TEACHER_SCHEDULE} variant="outline">
            Open schedule
          </Button>
        </div>
      </Card>
    </div>
  );
}
