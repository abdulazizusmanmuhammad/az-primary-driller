import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Clock, GraduationCap, UserPlus, Users } from 'lucide-react';
import { api } from '../../api/client';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';

export default function ParentChildrenPage() {
  const queryClient = useQueryClient();
  const [studentEmail, setStudentEmail] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const dashboardQuery = useQuery({
    queryKey: ['parent', 'dashboard'],
    queryFn: () => api.get('/parent/dashboard'),
  });

  const linkMutation = useMutation({
    mutationFn: (email) => api.post('/parent/link-requests', { studentEmail: email }),
    onSuccess: () => {
      setStudentEmail('');
      setFeedback({
        type: 'success',
        message: 'Linking request submitted. An administrator will review and approve it.',
      });
      queryClient.invalidateQueries({ queryKey: ['parent', 'dashboard'] });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message: err?.message || 'Could not submit linking request.',
      });
    },
  });

  function handleSubmit(e) {
    e.preventDefault();
    if (!studentEmail.trim()) return;
    setFeedback({ type: '', message: '' });
    linkMutation.mutate(studentEmail.trim());
  }

  const children = dashboardQuery.data?.children ?? [];
  const pendingRequests = dashboardQuery.data?.pendingRequests ?? [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <Card variant="elevated">
        <Badge variant="secondary">Family Accounts</Badge>
        <h1 style={{ marginTop: 'var(--space-2)', marginBottom: 'var(--space-1)', fontSize: 'var(--text-2xl)' }}>
          My Children ({children.length})
        </h1>
        <p className="text-secondary" style={{ marginBottom: 0 }}>
          View your officially linked children, open their individual academic profiles, or request a new link.
        </p>
      </Card>

      {/* Linked Children Grid */}
      {dashboardQuery.isLoading ? (
        <Card><p className="text-secondary">Loading linked children…</p></Card>
      ) : children.length === 0 ? (
        <Card>
          <div style={{ textAlign: 'center', padding: 'var(--space-6)' }}>
            <Users size={36} color="var(--color-text-muted)" aria-hidden="true" />
            <h2 style={{ marginTop: 'var(--space-3)', fontSize: 'var(--text-lg)' }}>No Linked Children Yet</h2>
            <p className="text-secondary" style={{ marginBottom: 0 }}>
              Use the form below to request a link to your child&apos;s student account.
            </p>
          </div>
        </Card>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'var(--space-4)' }}>
          {children.map((child) => (
            <Card key={child.id} variant="elevated">
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: 'var(--radius-full)',
                    background: 'var(--color-primary-soft)',
                    color: 'var(--color-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: 'var(--text-lg)',
                    flexShrink: 0,
                  }}
                >
                  {child.fullName?.charAt(0)?.toUpperCase() || 'S'}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 'var(--text-lg)' }}>{child.fullName}</div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
                    ID: {child.id.slice(0, 8)}…
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 'var(--space-3)', flexWrap: 'wrap' }}>
                <Badge variant="primary">
                  <GraduationCap size={12} style={{ marginRight: '4px' }} />
                  {child.className || 'Primary Class'}
                </Badge>
                <Badge variant="success">Active Link</Badge>
              </div>

              <div style={{ marginTop: 'var(--space-4)' }}>
                <Button to={`/parent/children/${child.id}`} variant="primary" size="sm" fullWidth>
                  Open Child Profile
                  <ArrowRight size={14} aria-hidden="true" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Request New Link + Pending Requests */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 'var(--space-4)' }}>
        <Card>
          <h2 style={{ fontSize: 'var(--text-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <UserPlus size={18} aria-hidden="true" />
            Request a Child Link
          </h2>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', marginTop: 'var(--space-3)' }}>
            {feedback.message && (
              <Alert variant={feedback.type === 'success' ? 'success' : 'error'}>
                {feedback.message}
              </Alert>
            )}
            <input
              type="email"
              className="form-input"
              placeholder="Enter student's email address"
              value={studentEmail}
              onChange={(e) => setStudentEmail(e.target.value)}
              required
            />
            <Button type="submit" variant="secondary" disabled={linkMutation.isPending}>
              {linkMutation.isPending ? 'Submitting…' : 'Submit Linking Request'}
            </Button>
          </form>
        </Card>

        <Card>
          <h2 style={{ fontSize: 'var(--text-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <Clock size={18} aria-hidden="true" />
            Pending Requests ({pendingRequests.length})
          </h2>
          {pendingRequests.length === 0 ? (
            <p className="text-secondary" style={{ marginBottom: 0 }}>No pending linking requests.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', marginTop: 'var(--space-3)' }}>
              {pendingRequests.map((req) => (
                <div key={req.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'var(--space-2) 0', borderBottom: '1px solid var(--color-border)' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>{req.studentName}</div>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>{req.studentEmail}</div>
                  </div>
                  <Badge variant="warning">Pending</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
