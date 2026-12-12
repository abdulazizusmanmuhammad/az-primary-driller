import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Award, BookOpen, CalendarCheck, ClipboardCheck, GraduationCap, TrendingUp } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { api } from '../../api/client';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { ROUTES } from '../../utils/routes';

export default function ParentChildProfilePage() {
  const { studentId } = useParams();

  const overviewQuery = useQuery({
    queryKey: ['parent', 'child-overview', studentId],
    queryFn: () => api.get(`/parent/children/${studentId}/overview`),
    enabled: Boolean(studentId),
  });

  if (overviewQuery.isLoading) {
    return <Card><p className="text-secondary">Loading child academic profile…</p></Card>;
  }

  if (overviewQuery.isError) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        <Alert variant="error">
          {overviewQuery.error?.message || 'You are not authorized to view this student profile.'}
        </Alert>
        <div>
          <Button to={ROUTES.PARENT_CHILDREN} variant="outline" size="sm">
            <ArrowLeft size={14} aria-hidden="true" />
            Back to My Children
          </Button>
        </div>
      </div>
    );
  }

  const { student, attempts = [], submissions = [], attendance, badges = [], progress = [] } = overviewQuery.data || {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <div>
        <Button to={ROUTES.PARENT_CHILDREN} variant="outline" size="sm">
          <ArrowLeft size={14} aria-hidden="true" />
          Back to My Children
        </Button>
      </div>

      <Card variant="elevated">
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
          <div
            style={{
              width: '60px',
              height: '60px',
              borderRadius: 'var(--radius-full)',
              background: 'var(--color-primary-soft)',
              color: 'var(--color-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: 'var(--text-2xl)',
            }}
          >
            {student?.fullName?.charAt(0)?.toUpperCase() || 'S'}
          </div>
          <div>
            <h1 style={{ marginBottom: 'var(--space-1)', fontSize: 'var(--text-2xl)' }}>{student?.fullName}</h1>
            <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', alignItems: 'center' }}>
              <Badge variant="primary">
                <GraduationCap size={12} style={{ marginRight: '4px' }} />
                {student?.className || 'Primary Class'}
              </Badge>
              <span className="text-secondary" style={{ fontSize: 'var(--text-sm)' }}>
                Student ID: {student?.id?.slice(0, 8)}…
              </span>
            </div>
          </div>
        </div>
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 'var(--space-4)' }}>
        <Card>
          <h2 style={{ fontSize: 'var(--text-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <CalendarCheck size={18} aria-hidden="true" />
            Attendance Summary
          </h2>
          <div style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 'var(--space-3)', flexWrap: 'wrap' }}>
            <Badge variant="success">Present: {attendance?.summary?.present ?? 0}</Badge>
            <Badge variant="warning">Late: {attendance?.summary?.late ?? 0}</Badge>
            <Badge variant="danger">Absent: {attendance?.summary?.absent ?? 0}</Badge>
          </div>
        </Card>

        <Card>
          <h2 style={{ fontSize: 'var(--text-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <Award size={18} aria-hidden="true" />
            Achievements ({badges.length})
          </h2>
          {badges.length === 0 ? (
            <p className="text-secondary" style={{ marginBottom: 0 }}>No badges earned yet.</p>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', marginTop: 'var(--space-3)' }}>
              {badges.map((b) => (
                <Badge key={b.id} variant="accent">{b.name}</Badge>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h2 style={{ fontSize: 'var(--text-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <TrendingUp size={18} aria-hidden="true" />
            Examination History ({attempts.length})
          </h2>
          {attempts.length === 0 ? (
            <p className="text-secondary" style={{ marginBottom: 0 }}>No examination attempts yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', marginTop: 'var(--space-3)' }}>
              {attempts.map((a) => (
                <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'var(--space-2) 0', borderBottom: '1px solid var(--color-border)' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>{a.examTitle || a.mode.toUpperCase()}</div>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
                      {new Date(a.startedAt).toLocaleDateString()}
                    </div>
                  </div>
                  <Badge variant={a.scorePercent >= 70 ? 'success' : a.scorePercent >= 50 ? 'warning' : 'danger'}>
                    {a.scorePercent !== null ? `${a.scorePercent}%` : a.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h2 style={{ fontSize: 'var(--text-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <ClipboardCheck size={18} aria-hidden="true" />
            Assignment History ({submissions.length})
          </h2>
          {submissions.length === 0 ? (
            <p className="text-secondary" style={{ marginBottom: 0 }}>No assignment submissions yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', marginTop: 'var(--space-3)' }}>
              {submissions.map((s) => (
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
      </div>

      {progress.length > 0 && (
        <Card>
          <h2 style={{ fontSize: 'var(--text-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <BookOpen size={18} aria-hidden="true" />
            Subject Mastery
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 'var(--space-3)', marginTop: 'var(--space-3)' }}>
            {progress.map((p) => (
              <div key={p.id} style={{ padding: 'var(--space-3)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontWeight: 700 }}>{p.subjectName}</div>
                <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>{p.topicTitle}</div>
                <div style={{ marginTop: 'var(--space-2)', fontWeight: 800, color: 'var(--color-primary)' }}>
                  {Math.round(p.masteryPercent)}% Mastery
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
