import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  Bell,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
import { api } from '../../api/client';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { useAuth } from '../../hooks/useAuth';

export default function ParentPortalEntry() {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [selectedChildId, setSelectedChildId] = useState(null);
  const [studentEmail, setStudentEmail] = useState('');
  const [linkFeedback, setLinkFeedback] = useState({ type: '', message: '' });

  const dashboardQuery = useQuery({
    queryKey: ['parent', 'dashboard'],
    queryFn: () => api.get('/parent/dashboard'),
  });

  const children = dashboardQuery.data?.children ?? [];
  const pendingRequests = dashboardQuery.data?.pendingRequests ?? [];
  const notifications = dashboardQuery.data?.notifications ?? [];
  const activeChildId = selectedChildId || children[0]?.id || null;

  const childOverviewQuery = useQuery({
    queryKey: ['parent', 'child-overview', activeChildId],
    queryFn: () => api.get(`/parent/children/${activeChildId}/overview`),
    enabled: Boolean(activeChildId),
  });

  const linkMutation = useMutation({
    mutationFn: (email) => api.post('/parent/link-requests', { studentEmail: email }),
    onSuccess: () => {
      setStudentEmail('');
      setLinkFeedback({
        type: 'success',
        message: 'Linking request submitted. An administrator will review and approve it.',
      });
      queryClient.invalidateQueries({ queryKey: ['parent', 'dashboard'] });
    },
    onError: (err) => {
      setLinkFeedback({
        type: 'error',
        message: err?.message || 'Could not submit linking request.',
      });
    },
  });

  function handleLinkSubmit(e) {
    e.preventDefault();
    if (!studentEmail.trim()) return;
    setLinkFeedback({ type: '', message: '' });
    linkMutation.mutate(studentEmail.trim());
  }

  const overview = childOverviewQuery.data;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      {/* Welcome & Summary */}
      <Card variant="elevated">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-4)' }}>
          <div>
            <Badge variant="secondary">Parent Monitoring Portal</Badge>
            <h1 style={{ marginTop: 'var(--space-2)', marginBottom: 'var(--space-1)', fontSize: 'var(--text-2xl)' }}>
              Welcome, {currentUser?.name || currentUser?.fullName}
            </h1>
            <p className="text-secondary" style={{ marginBottom: 0 }}>
              Monitor your linked children&apos;s academic progress, examination results, assignments, and attendance.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
            <div style={{ textAlign: 'center', padding: 'var(--space-3) var(--space-4)', background: 'var(--color-primary-soft)', borderRadius: 'var(--radius-md)' }}>
              <div style={{ fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--color-primary)' }}>
                {children.length}
              </div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>Linked Children</div>
            </div>
            <div style={{ textAlign: 'center', padding: 'var(--space-3) var(--space-4)', background: 'var(--color-warning-soft)', borderRadius: 'var(--radius-md)' }}>
              <div style={{ fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--color-warning)' }}>
                {pendingRequests.length}
              </div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>Pending Requests</div>
            </div>
            <div style={{ textAlign: 'center', padding: 'var(--space-3) var(--space-4)', background: 'var(--color-info-soft)', borderRadius: 'var(--radius-md)' }}>
              <div style={{ fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--color-info)' }}>
                {notifications.length}
              </div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>Notifications</div>
            </div>
          </div>
        </div>
      </Card>

      {/* Child Selector + Link Child Form */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 'var(--space-4)' }}>
        <Card>
          <h2 style={{ fontSize: 'var(--text-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <Users size={18} aria-hidden="true" />
            Select Child
          </h2>
          {dashboardQuery.isLoading ? (
            <p className="text-secondary">Loading linked children…</p>
          ) : children.length === 0 ? (
            <p className="text-secondary" style={{ marginBottom: 0 }}>
              No active linked children yet. Submit a linking request using your child&apos;s student email.
            </p>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', marginTop: 'var(--space-3)' }}>
              {children.map((child) => (
                <Button
                  key={child.id}
                  variant={child.id === activeChildId ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedChildId(child.id)}
                >
                  {child.fullName} {child.className ? `(${child.className})` : ''}
                </Button>
              ))}
            </div>
          )}

          {pendingRequests.length > 0 && (
            <div style={{ marginTop: 'var(--space-4)' }}>
              <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--color-text-secondary)', marginBottom: 'var(--space-2)' }}>
                Pending Approval
              </div>
              {pendingRequests.map((req) => (
                <div key={req.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'var(--space-2) 0', borderBottom: '1px solid var(--color-border)' }}>
                  <span style={{ fontSize: 'var(--text-sm)' }}>{req.studentName} ({req.studentEmail})</span>
                  <Badge variant="warning">Pending</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h2 style={{ fontSize: 'var(--text-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <UserPlus size={18} aria-hidden="true" />
            Link a Child Account
          </h2>
          <form onSubmit={handleLinkSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', marginTop: 'var(--space-3)' }}>
            {linkFeedback.message && (
              <Alert variant={linkFeedback.type === 'success' ? 'success' : 'error'}>
                {linkFeedback.message}
              </Alert>
            )}
            <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
              <input
                type="email"
                className="form-input"
                placeholder="Enter student's email address"
                value={studentEmail}
                onChange={(e) => setStudentEmail(e.target.value)}
                required
                style={{ flex: 1, minWidth: '200px' }}
              />
              <Button type="submit" variant="secondary" disabled={linkMutation.isPending}>
                {linkMutation.isPending ? 'Sending…' : 'Request Link'}
              </Button>
            </div>
          </form>
        </Card>
      </div>

      {/* Selected Child Academic Overview */}
      {activeChildId && (
        <>
          {childOverviewQuery.isLoading ? (
            <Card><p className="text-secondary">Loading academic records…</p></Card>
          ) : childOverviewQuery.isError ? (
            <Alert variant="error">Could not load child academic records.</Alert>
          ) : overview ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 'var(--space-4)' }}>
              {/* Attendance Summary */}
              <Card>
                <h2 style={{ fontSize: 'var(--text-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <CalendarCheck size={18} aria-hidden="true" />
                  Attendance Overview
                </h2>
                <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-3)' }}>
                  <Badge variant="success">Present: {overview.attendance.summary.present}</Badge>
                  <Badge variant="warning">Late: {overview.attendance.summary.late}</Badge>
                  <Badge variant="danger">Absent: {overview.attendance.summary.absent}</Badge>
                </div>
              </Card>

              {/* Recent Exam & Practice Attempts */}
              <Card>
                <h2 style={{ fontSize: 'var(--text-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <TrendingUp size={18} aria-hidden="true" />
                  Recent Examinations &amp; Drills ({overview.attempts.length})
                </h2>
                {overview.attempts.length === 0 ? (
                  <p className="text-secondary" style={{ marginBottom: 0 }}>No attempts recorded yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', marginTop: 'var(--space-3)' }}>
                    {overview.attempts.slice(0, 5).map((a) => (
                      <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'var(--space-2) 0', borderBottom: '1px solid var(--color-border)' }}>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>
                            {a.examTitle || a.topicTitle || a.subjectName || 'Practice'}
                          </div>
                          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
                            {a.mode.toUpperCase()} • {a.correctCount}/{a.totalQuestions} correct
                          </div>
                        </div>
                        <Badge variant={a.scorePercent >= 70 ? 'success' : a.scorePercent >= 50 ? 'warning' : 'danger'}>
                          {a.scorePercent !== null ? `${Math.round(a.scorePercent)}%` : a.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              {/* Assignments */}
              <Card>
                <h2 style={{ fontSize: 'var(--text-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <ClipboardCheck size={18} aria-hidden="true" />
                  Assignments ({overview.submissions.length})
                </h2>
                {overview.submissions.length === 0 ? (
                  <p className="text-secondary" style={{ marginBottom: 0 }}>No assignment submissions yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', marginTop: 'var(--space-3)' }}>
                    {overview.submissions.slice(0, 5).map((s) => (
                      <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'var(--space-2) 0', borderBottom: '1px solid var(--color-border)' }}>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>{s.assignmentTitle}</div>
                          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>{s.subjectName}</div>
                        </div>
                        <Badge variant={s.status === 'graded' ? 'success' : s.isLate ? 'warning' : 'primary'}>
                          {s.grade !== null ? `${s.grade}/${s.totalMarks ?? 100}` : s.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              {/* Achievements & Progress */}
              <Card>
                <h2 style={{ fontSize: 'var(--text-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <Award size={18} aria-hidden="true" />
                  Achievements &amp; Progress
                </h2>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', marginTop: 'var(--space-3)' }}>
                  {overview.badges.length === 0 ? (
                    <span className="text-secondary" style={{ fontSize: 'var(--text-sm)' }}>No badges earned yet.</span>
                  ) : (
                    overview.badges.map((b) => (
                      <Badge key={b.id} variant="accent">
                        <CheckCircle2 size={12} style={{ marginRight: '4px' }} />
                        {b.name}
                      </Badge>
                    ))
                  )}
                </div>
                {overview.progress.length > 0 && (
                  <div style={{ marginTop: 'var(--space-3)', display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                    {overview.progress.slice(0, 4).map((p) => (
                      <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-sm)' }}>
                        <span><BookOpen size={14} style={{ marginRight: '4px', verticalAlign: 'middle' }} />{p.subjectName}: {p.topicTitle}</span>
                        <strong>{Math.round(p.masteryPercent)}%</strong>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          ) : null}
        </>
      )}

      {/* Notifications */}
      <Card>
        <h2 style={{ fontSize: 'var(--text-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <Bell size={18} aria-hidden="true" />
          Recent Notifications
        </h2>
        {notifications.length === 0 ? (
          <p className="text-secondary" style={{ marginBottom: 0 }}>No notifications yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', marginTop: 'var(--space-3)' }}>
            {notifications.slice(0, 8).map((n) => (
              <div key={n.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'var(--space-2) 0', borderBottom: '1px solid var(--color-border)' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>{n.title}</div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>{n.message}</div>
                </div>
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Clock size={12} />
                  {new Date(n.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
