/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, CheckCircle2, Pencil, Plus } from 'lucide-react';
import { api } from '../../api/client';
import { formatLearningDate } from '../../components/learning/LearningUtils';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import StateDisplay from '../../components/ui/StateDisplay';
import '../learning/LearningPages.css';

const EMPTY_SESSION = {
  id: null,
  name: '',
  startDate: '',
  endDate: '',
  isActive: false,
};

const EMPTY_TERM = {
  id: null,
  sessionId: '',
  name: '',
  startDate: '',
  endDate: '',
  weekCount: '12',
  isActive: false,
};

function dateInput(value) {
  if (!value) return '';
  return new Date(value).toISOString().slice(0, 10);
}

export default function AdminAcademicCalendar() {
  const queryClient = useQueryClient();
  const [sessionForm, setSessionForm] = useState(EMPTY_SESSION);
  const [termForm, setTermForm] = useState(EMPTY_TERM);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const sessionsQuery = useQuery({
    queryKey: ['admin', 'learning', 'academic', 'sessions'],
    queryFn: () => api.get('/admin/academic-sessions'),
  });

  const termsQuery = useQuery({
    queryKey: ['admin', 'learning', 'academic', 'terms'],
    queryFn: () => api.get('/admin/academic-terms'),
  });

  const sessions = sessionsQuery.data?.sessions ?? [];
  const terms = termsQuery.data?.terms ?? [];

  // Default the term's session to the active (or first) session when sessions load.
  useEffect(() => {
    if (termForm.sessionId || sessions.length === 0) return;
    const preferred = sessions.find((session) => session.isActive) ?? sessions[0];
    setTermForm((current) => ({ ...current, sessionId: preferred.id }));
  }, [sessions, termForm.sessionId]);

  function refresh() {
    queryClient.invalidateQueries({ queryKey: ['admin', 'learning'] });
  }

  const saveSession = useMutation({
    mutationFn: (payload) =>
      sessionForm.id
        ? api.patch(`/admin/academic-sessions/${sessionForm.id}`, payload)
        : api.post('/admin/academic-sessions', payload),
    onSuccess: () => {
      refresh();
      setSessionForm(EMPTY_SESSION);
      setError('');
      setNotice(sessionForm.id ? 'Academic session updated.' : 'Academic session created.');
    },
    onError: (mutationError) => setError(mutationError.message),
  });

  const saveTerm = useMutation({
    mutationFn: (payload) =>
      termForm.id
        ? api.patch(`/admin/academic-terms/${termForm.id}`, payload)
        : api.post('/admin/academic-terms', payload),
    onSuccess: () => {
      refresh();
      setTermForm({ ...EMPTY_TERM, sessionId: termForm.sessionId });
      setError('');
      setNotice(termForm.id ? 'Academic term updated.' : 'Academic term created.');
    },
    onError: (mutationError) => setError(mutationError.message),
  });

  const activateSession = useMutation({
    mutationFn: (id) =>
      api.patch(`/admin/academic-sessions/${id}`, { isActive: true }),
    onSuccess: () => {
      refresh();
      setError('');
      setNotice('Academic session activated.');
    },
    onError: (mutationError) => setError(mutationError.message),
  });

  const activateTerm = useMutation({
    mutationFn: (id) => api.patch(`/admin/academic-terms/${id}`, { isActive: true }),
    onSuccess: () => {
      refresh();
      setError('');
      setNotice('Academic term activated. It now controls the current learning week.');
    },
    onError: (mutationError) => setError(mutationError.message),
  });

  function editSession(session) {
    setSessionForm({
      id: session.id,
      name: session.name,
      startDate: dateInput(session.startDate),
      endDate: dateInput(session.endDate),
      isActive: session.isActive,
    });
    setError('');
    setNotice('');
  }

  function editTerm(term) {
    setTermForm({
      id: term.id,
      sessionId: term.sessionId,
      name: term.name,
      startDate: dateInput(term.startDate),
      endDate: dateInput(term.endDate),
      weekCount: String(term.weekCount),
      isActive: term.isActive,
    });
    setError('');
    setNotice('');
  }

  return (
    <div className="learning-stack">
      {error && (
        <Alert variant="error" title="Calendar change failed">
          {error}
        </Alert>
      )}
      {notice && (
        <Alert variant="success" title="Calendar updated">
          {notice}
        </Alert>
      )}

      <div className="learning-calendar-grid">
        <Card>
          <div className="learning-section-head">
            <div>
              <h2>
                <CalendarDays size={19} aria-hidden="true" />
                {sessionForm.id ? 'Edit academic session' : 'Add academic session'}
              </h2>
              <p>Sessions contain terms and define the school year.</p>
            </div>
          </div>
          <form
            className="learning-form"
            onSubmit={(event) => {
              event.preventDefault();
              saveSession.mutate({
                name: sessionForm.name,
                startDate: sessionForm.startDate,
                endDate: sessionForm.endDate,
                isActive: sessionForm.isActive,
              });
            }}
          >
            <label>
              <span>Session name</span>
              <input
                required
                value={sessionForm.name}
                onChange={(event) =>
                  setSessionForm((current) => ({ ...current, name: event.target.value }))
                }
                placeholder="2027/2028 Academic Session"
              />
            </label>
            <div className="learning-form-grid">
              <label>
                <span>Start date</span>
                <input
                  required
                  type="date"
                  value={sessionForm.startDate}
                  onChange={(event) =>
                    setSessionForm((current) => ({ ...current, startDate: event.target.value }))
                  }
                />
              </label>
              <label>
                <span>End date</span>
                <input
                  required
                  type="date"
                  value={sessionForm.endDate}
                  onChange={(event) =>
                    setSessionForm((current) => ({ ...current, endDate: event.target.value }))
                  }
                />
              </label>
            </div>
            <label className="learning-form__check">
              <input
                type="checkbox"
                checked={sessionForm.isActive}
                onChange={(event) =>
                  setSessionForm((current) => ({ ...current, isActive: event.target.checked }))
                }
              />
              Make this the active session
            </label>
            <div className="learning-form-actions">
              <Button type="submit" variant="primary" disabled={saveSession.isPending}>
                {saveSession.isPending
                  ? 'Saving…'
                  : sessionForm.id
                    ? 'Update session'
                    : 'Create session'}
              </Button>
              {sessionForm.id && (
                <Button variant="outline" onClick={() => setSessionForm(EMPTY_SESSION)}>
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </Card>

        <Card>
          <div className="learning-section-head">
            <div>
              <h2>
                <Plus size={19} aria-hidden="true" />
                {termForm.id ? 'Edit academic term' : 'Add academic term'}
              </h2>
              <p>Terms set the week count used for topic release.</p>
            </div>
          </div>
          <form
            className="learning-form"
            onSubmit={(event) => {
              event.preventDefault();
              saveTerm.mutate({
                sessionId: termForm.sessionId,
                name: termForm.name,
                startDate: termForm.startDate,
                endDate: termForm.endDate,
                weekCount: Number(termForm.weekCount),
                isActive: termForm.isActive,
              });
            }}
          >
            <label>
              <span>Academic session</span>
              <select
                required
                value={termForm.sessionId}
                onChange={(event) =>
                  setTermForm((current) => ({ ...current, sessionId: event.target.value }))
                }
              >
                <option value="">Select session</option>
                {sessions.map((session) => (
                  <option key={session.id} value={session.id}>
                    {session.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Term name</span>
              <input
                required
                value={termForm.name}
                onChange={(event) =>
                  setTermForm((current) => ({ ...current, name: event.target.value }))
                }
                placeholder="Second Term"
              />
            </label>
            <div className="learning-form-grid learning-form-grid--three">
              <label>
                <span>Start date</span>
                <input
                  required
                  type="date"
                  value={termForm.startDate}
                  onChange={(event) =>
                    setTermForm((current) => ({ ...current, startDate: event.target.value }))
                  }
                />
              </label>
              <label>
                <span>End date</span>
                <input
                  required
                  type="date"
                  value={termForm.endDate}
                  onChange={(event) =>
                    setTermForm((current) => ({ ...current, endDate: event.target.value }))
                  }
                />
              </label>
              <label>
                <span>Week count</span>
                <input
                  required
                  type="number"
                  min="1"
                  max="52"
                  value={termForm.weekCount}
                  onChange={(event) =>
                    setTermForm((current) => ({ ...current, weekCount: event.target.value }))
                  }
                />
              </label>
            </div>
            <label className="learning-form__check">
              <input
                type="checkbox"
                checked={termForm.isActive}
                onChange={(event) =>
                  setTermForm((current) => ({ ...current, isActive: event.target.checked }))
                }
              />
              Make this the active term
            </label>
            <div className="learning-form-actions">
              <Button type="submit" variant="primary" disabled={saveTerm.isPending}>
                {saveTerm.isPending ? 'Saving…' : termForm.id ? 'Update term' : 'Create term'}
              </Button>
              {termForm.id && (
                <Button
                  variant="outline"
                  onClick={() => setTermForm({ ...EMPTY_TERM, sessionId: termForm.sessionId })}
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </Card>
      </div>

      {sessionsQuery.isLoading || termsQuery.isLoading ? (
        <StateDisplay type="loading" title="Loading academic calendar…" />
      ) : sessionsQuery.error || termsQuery.error ? (
        <Alert variant="error" title="Could not load the academic calendar">
          {(sessionsQuery.error ?? termsQuery.error).message}
        </Alert>
      ) : (
        <>
          <Card>
            <div className="learning-section-head">
              <div>
                <h2>Academic sessions</h2>
                <p>Only one session should be active at a time.</p>
              </div>
              <Badge variant="neutral">{sessions.length}</Badge>
            </div>
            {sessions.length === 0 ? (
              <div className="learning-empty">No academic sessions have been created.</div>
            ) : (
              <div className="learning-stack">
                {sessions.map((session) => (
                  <div key={session.id} className="learning-subcard">
                    <div className="learning-section-head">
                      <div>
                        <h3>
                          {session.name}{' '}
                          {session.isActive && <Badge variant="secondary">Active</Badge>}
                        </h3>
                        <span className="text-secondary">
                          {formatLearningDate(session.startDate)} –{' '}
                          {formatLearningDate(session.endDate)} · {session.terms?.length ?? 0} terms
                        </span>
                      </div>
                      <div className="learning-form-actions">
                        {!session.isActive && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => activateSession.mutate(session.id)}
                          >
                            <CheckCircle2 size={13} aria-hidden="true" />
                            Activate
                          </Button>
                        )}
                        <Button variant="outline" size="sm" onClick={() => editSession(session)}>
                          <Pencil size={13} aria-hidden="true" />
                          Edit
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <div className="learning-section-head">
              <div>
                <h2>Academic terms</h2>
                <p>The active term determines every student’s current week.</p>
              </div>
              <Badge variant="neutral">{terms.length}</Badge>
            </div>
            {terms.length === 0 ? (
              <div className="learning-empty">No terms yet. Create one above.</div>
            ) : (
              <div className="learning-table-wrap">
                <table className="learning-table">
                  <thead>
                    <tr>
                      <th>Term</th>
                      <th>Session</th>
                      <th>Dates</th>
                      <th>Weeks</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {terms.map((term) => (
                      <tr key={term.id}>
                        <td>{term.name}</td>
                        <td>{term.session?.name}</td>
                        <td>
                          {formatLearningDate(term.startDate)} –{' '}
                          {formatLearningDate(term.endDate)}
                        </td>
                        <td>{term.weekCount}</td>
                        <td>
                          <Badge variant={term.isActive ? 'secondary' : 'neutral'}>
                            {term.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </td>
                        <td>
                          <div className="learning-form-actions">
                            {!term.isActive && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => activateTerm.mutate(term.id)}
                              >
                                Activate
                              </Button>
                            )}
                            <Button variant="outline" size="sm" onClick={() => editTerm(term)}>
                              Edit
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
