import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarPlus, Clock, MapPin, Video } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import {
  PageHeader,
  QueryState,
  StatusBadge,
  formatDate,
  formatTime,
} from '../../components/teacher/TeacherUI';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { ROUTES } from '../../utils/routes';
import './TeacherPages.css';

const EMPTY_FORM = {
  classId: '',
  subjectId: '',
  type: 'physical',
  title: '',
  description: '',
  venue: '',
  meetingUrl: '',
  startsAt: '',
  endsAt: '',
};

export default function TeacherSchedulePage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');

  const classesQuery = useQuery({
    queryKey: ['teacher', 'classes'],
    queryFn: () => api.get('/teacher/classes'),
  });

  const sessionsQuery = useQuery({
    queryKey: ['teacher', 'sessions'],
    queryFn: () => api.get('/teacher/sessions'),
  });

  const classOptions = classesQuery.data?.classes ?? [];
  const selectedClass = classOptions.find((item) => item.id === form.classId);
  const subjectOptions = selectedClass?.subjects ?? [];

  const createMutation = useMutation({
    mutationFn: (payload) => api.post('/teacher/sessions', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher'] });
      setForm(EMPTY_FORM);
      setShowForm(false);
      setError('');
    },
    onError: (mutationError) => setError(mutationError.message),
  });

  const cancelMutation = useMutation({
    mutationFn: (id) => api.patch(`/teacher/sessions/${id}`, { status: 'cancelled' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['teacher'] }),
    onError: (mutationError) => setError(mutationError.message),
  });

  const groupedSessions = useMemo(() => {
    const groups = new Map();
    for (const session of sessionsQuery.data?.sessions ?? []) {
      const key = new Date(session.startsAt).toDateString();
      groups.set(key, [...(groups.get(key) ?? []), session]);
    }
    return [...groups.entries()];
  }, [sessionsQuery.data]);

  function update(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
      ...(field === 'classId' ? { subjectId: '' } : {}),
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    setError('');
    createMutation.mutate({
      classId: form.classId,
      subjectId: form.subjectId,
      type: form.type,
      title: form.title,
      description: form.description,
      venue: form.type === 'physical' ? form.venue : null,
      meetingUrl: form.type === 'online' ? form.meetingUrl : null,
      startsAt: new Date(form.startsAt).toISOString(),
      endsAt: new Date(form.endsAt).toISOString(),
      status: 'scheduled',
    });
  }

  return (
    <div className="teacher-page">
      <PageHeader
        eyebrow="Class schedule"
        title="Plan your teaching week"
        description="Schedule physical and online classes, check for clashes, and keep students informed."
        actions={
          <Button variant="primary" onClick={() => setShowForm((value) => !value)}>
            <CalendarPlus size={16} aria-hidden="true" />
            {showForm ? 'Cancel' : 'Schedule class'}
          </Button>
        }
      />

      {error && (
        <div className="teacher-alert">
          <Alert variant="error" title="Schedule change failed">
            {error}
          </Alert>
        </div>
      )}

      {showForm && (
        <Card className="teacher-form-card">
          <h2>New class session</h2>
          <form className="teacher-form" onSubmit={handleSubmit}>
            <div className="teacher-form-grid">
              <label>
                <span>Class</span>
                <select required value={form.classId} onChange={(event) => update('classId', event.target.value)}>
                  <option value="">Select class</option>
                  {classOptions.map((classGroup) => (
                    <option key={classGroup.id} value={classGroup.id}>{classGroup.name}</option>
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
                    <option key={subject.id} value={subject.id}>{subject.name}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>Type</span>
                <select value={form.type} onChange={(event) => update('type', event.target.value)}>
                  <option value="physical">Face-to-face</option>
                  <option value="online">Online</option>
                  <option value="exam">Exam</option>
                </select>
              </label>
            </div>

            <label>
              <span>Title</span>
              <input
                required
                value={form.title}
                onChange={(event) => update('title', event.target.value)}
                placeholder="e.g. Fractions revision"
              />
            </label>

            <div className="teacher-form-grid">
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

            {form.type === 'physical' ? (
              <label>
                <span>Venue</span>
                <input
                  required
                  value={form.venue}
                  onChange={(event) => update('venue', event.target.value)}
                  placeholder="e.g. Primary 4 classroom"
                />
              </label>
            ) : (
              <label>
                <span>External meeting link</span>
                <input
                  required
                  type="url"
                  value={form.meetingUrl}
                  onChange={(event) => update('meetingUrl', event.target.value)}
                  placeholder="https://meet.google.com/..."
                />
              </label>
            )}

            <label>
              <span>Description</span>
              <textarea
                rows={2}
                value={form.description}
                onChange={(event) => update('description', event.target.value)}
              />
            </label>

            <div className="teacher-form-actions">
              <Button type="submit" variant="primary" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Scheduling…' : 'Add to schedule'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <QueryState
        isLoading={sessionsQuery.isLoading}
        error={sessionsQuery.error}
        isEmpty={groupedSessions.length === 0}
        emptyTitle="No classes scheduled"
        emptyMessage="Add a physical or online class to start building your timetable."
      >
        <div className="teacher-agenda">
          {groupedSessions.map(([day, sessions]) => (
            <section key={day} className="teacher-agenda__day">
              <h2>{formatDate(sessions[0].startsAt)}</h2>
              <div className="teacher-agenda__items">
                {sessions.map((session) => (
                  <Card key={session.id} className="teacher-agenda__item">
                    <div className="teacher-agenda__time">
                      <strong>{formatTime(session.startsAt)}</strong>
                      <span>{formatTime(session.endsAt)}</span>
                    </div>
                    <div className="teacher-agenda__body">
                      <div className="teacher-card-heading">
                        <div>
                          <h3>{session.title}</h3>
                          <p>
                            {session.class.name} · {session.subject.name}
                          </p>
                        </div>
                        <div className="teacher-chip-grid">
                          <StatusBadge status={session.type} />
                          <StatusBadge status={session.status} />
                        </div>
                      </div>
                      <div className="teacher-agenda__meta">
                        {session.venue && (
                          <span><MapPin size={14} aria-hidden="true" /> {session.venue}</span>
                        )}
                        {session.meetingUrl && (
                          <a href={session.meetingUrl} target="_blank" rel="noreferrer">
                            <Video size={14} aria-hidden="true" /> Open meeting link
                          </a>
                        )}
                        <span><Clock size={14} aria-hidden="true" /> {session._count?.attendance ?? 0} attendance records</span>
                      </div>
                    </div>
                    <div className="teacher-agenda__actions">
                      <Link to={ROUTES.TEACHER_ATTENDANCE}>
                        <Button size="sm" variant="outline">Attendance</Button>
                      </Link>
                      {session.status !== 'cancelled' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            if (window.confirm('Cancel this class?')) cancelMutation.mutate(session.id);
                          }}
                        >
                          Cancel
                        </Button>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          ))}
        </div>
      </QueryState>
    </div>
  );
}
