import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Search,
  UserCheck,
  UserX,
  XCircle,
} from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import StateDisplay from '../../components/ui/StateDisplay';
import { TEACHER_APPLICATION_STATUS } from '../../data/demoUsers';
import { useAuth } from '../../hooks/useAuth';
import '../public/PublicPages.css';

const STATUS_BADGE = {
  [TEACHER_APPLICATION_STATUS.PENDING]: { variant: 'warning', icon: Clock, label: 'Pending' },
  [TEACHER_APPLICATION_STATUS.APPROVED]: { variant: 'secondary', icon: CheckCircle2, label: 'Approved' },
  [TEACHER_APPLICATION_STATUS.REJECTED]: { variant: 'neutral', icon: XCircle, label: 'Rejected' },
};

const FILTER_OPTIONS = [
  { id: 'all', label: 'All Applications' },
  { id: TEACHER_APPLICATION_STATUS.PENDING, label: 'Pending' },
  { id: TEACHER_APPLICATION_STATUS.APPROVED, label: 'Approved' },
  { id: TEACHER_APPLICATION_STATUS.REJECTED, label: 'Rejected' },
];

function formatDate(isoString) {
  if (!isoString) return '—';
  try {
    return new Date(isoString).toLocaleDateString('en-GB', {
      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return isoString;
  }
}

export default function TeacherApplicationsPage() {
  const { currentUser, teacherApplications, decideTeacherApplication, refreshFromStorage } = useAuth();
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [noteByApp, setNoteByApp] = useState({});
  const [feedback, setFeedback] = useState(null);

  // Re-read localStorage on mount, on focus, and on a light poll so newly
  // submitted applications appear without a full page reload.
  useEffect(() => {
    const initialSync = window.setTimeout(() => refreshFromStorage(), 0);
    const interval = window.setInterval(() => refreshFromStorage(), 15000);
    function handleFocus() {
      refreshFromStorage();
    }
    window.addEventListener('focus', handleFocus);
    return () => {
      window.clearTimeout(initialSync);
      window.clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, [refreshFromStorage]);

  const visible = teacherApplications.filter((app) => {
    const matchesFilter = filter === 'all' || app.status === filter;
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      app.name.toLowerCase().includes(q) ||
      app.email.toLowerCase().includes(q) ||
      app.schoolName.toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  const counts = {
    all: teacherApplications.length,
    [TEACHER_APPLICATION_STATUS.PENDING]: teacherApplications.filter((a) => a.status === TEACHER_APPLICATION_STATUS.PENDING).length,
    [TEACHER_APPLICATION_STATUS.APPROVED]: teacherApplications.filter((a) => a.status === TEACHER_APPLICATION_STATUS.APPROVED).length,
    [TEACHER_APPLICATION_STATUS.REJECTED]: teacherApplications.filter((a) => a.status === TEACHER_APPLICATION_STATUS.REJECTED).length,
  };

  function handleDecide(applicationId, decision) {
    const result = decideTeacherApplication({
      applicationId,
      decision,
      note: noteByApp[applicationId] || '',
      adminId: currentUser.id,
    });
    if (result.ok) {
      setFeedback({ type: 'success',
        message: `Application ${decision === TEACHER_APPLICATION_STATUS.APPROVED ? 'approved' : 'rejected'} successfully.`,
      });
      setExpandedId(null);
      setNoteByApp((prev) => { const n = { ...prev }; delete n[applicationId]; return n; });
    } else {
      setFeedback({ type: 'error', message: result.error });
    }
    setTimeout(() => setFeedback(null), 4000);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <div>
        <h1 style={{ fontSize: 'var(--text-2xl)', marginBottom: 'var(--space-1)' }}>
          Teacher Applications
        </h1>
        <p className="text-secondary" style={{ fontSize: 'var(--text-sm)', marginBottom: 0 }}>
          Review, approve, or reject teacher account applications. Only approved teachers can access
          the Teacher Dashboard.
        </p>
      </div>

      {feedback && (
        <Alert
          variant={feedback.type === 'success' ? 'success' : 'error'}
          title={feedback.type === 'success' ? 'Decision Recorded' : 'Action Failed'}
        >
          {feedback.message}
        </Alert>
      )}

      {/* Stats Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 'var(--space-3)' }}>
        {FILTER_OPTIONS.map((opt) => (
          <Card
            key={opt.id}
            as="button"
            type="button"
            interactive
            onClick={() => setFilter(opt.id)}
            style={{ padding: 'var(--space-3)', borderColor: filter === opt.id ? 'var(--color-primary)' : undefined }}
          >
            <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--color-primary)' }}>
              {counts[opt.id] ?? 0}
            </div>
            <div className="text-secondary" style={{ fontSize: 'var(--text-xs)', fontWeight: 700 }}>
              {opt.label}
            </div>
          </Card>
        ))}
      </div>

      {/* Filters and Search */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)', alignItems: 'center' }}>
        <div className="filter-pills" style={{ marginBottom: 0 }}>
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.id} type="button"
              className={`filter-pill ${filter === opt.id ? 'filter-pill--active' : ''}`.trim()}
              onClick={() => setFilter(opt.id)}
            >
              {opt.label} ({counts[opt.id] ?? 0})
            </button>
          ))}
        </div>

        <div style={{ position: 'relative', flex: '1 1 220px' }}>
          <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)', pointerEvents: 'none' }} aria-hidden="true" />
          <input
            type="search"
            className="form-input"
            placeholder="Search by name, email, or school…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: '2.25rem' }}
          />
        </div>
      </div>

      {/* Applications List */}
      {visible.length === 0 ? (
        <StateDisplay
          type="empty"
          title="No applications found"
          message={
            filter === 'all'
              ? 'No teacher applications have been submitted yet.'
              : `No ${filter} applications match your search.`
          }
          actionLabel={filter !== 'all' ? 'Show all applications' : undefined}
          onAction={filter !== 'all' ? () => { setFilter('all'); setSearch(''); } : undefined}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          {visible.map((app) => {
            const statusMeta = STATUS_BADGE[app.status] || STATUS_BADGE[TEACHER_APPLICATION_STATUS.PENDING];
            const StatusIcon = statusMeta.icon;
            const isExpanded = expandedId === app.id;

            return (
              <Card key={app.id} variant="elevated">
                {/* Summary row */}
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-3)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flex: '1 1 240px' }}>
                    <div style={{ width: 40, height: 40, borderRadius: 'var(--radius-full)', backgroundColor: 'var(--color-primary-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <span style={{ fontWeight: 800, color: 'var(--color-primary)', fontSize: 'var(--text-sm)' }}>
                        {app.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <div style={{ fontWeight: 700 }}>{app.name}</div>
                      <div className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
                        {app.email} · {app.schoolName}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                    <Badge variant={statusMeta.variant}>
                      <StatusIcon size={12} aria-hidden="true" />
                      {statusMeta.label}
                    </Badge>
                    <span className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
                      Submitted: {formatDate(app.submittedAt)}
                    </span>
                    <button
                      type="button"
                      style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-primary)', fontSize: 'var(--text-sm)', fontWeight: 600, padding: 'var(--space-1) var(--space-2)' }}
                      onClick={() => setExpandedId(isExpanded ? null : app.id)}
                      aria-expanded={isExpanded}
                    >
                      {isExpanded ? (
                        <><ChevronUp size={16} aria-hidden="true" /> Hide Details</>
                      ) : (
                        <><ChevronDown size={16} aria-hidden="true" /> View Details</>
                      )}
                    </button>
                  </div>
                </div>

                {/* Expanded detail panel */}
                {isExpanded && (
                  <div style={{ marginTop: 'var(--space-4)', paddingTop: 'var(--space-4)', borderTop: '1px solid var(--color-border)' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
                      {[
                        ['Phone', app.phone],
                        ['School', app.schoolName],
                        ['Experience', app.experience],
                        ['Submitted', formatDate(app.submittedAt)],
                        ...(app.decidedAt ? [['Decision Date', formatDate(app.decidedAt)]] : []),
                      ].map(([label, value]) => (
                        <div key={label}>
                          <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
                          <div style={{ fontSize: 'var(--text-sm)', marginTop: 2 }}>{value || '—'}</div>
                        </div>
                      ))}
                    </div>

                    <div style={{ display: 'flex', gap: 'var(--space-6)', flexWrap: 'wrap', marginBottom: 'var(--space-4)' }}>
                      <div>
                        <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-2)' }}>Subjects</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-1)' }}>
                          {app.subjectsTaught?.length > 0
                            ? app.subjectsTaught.map((s) => <Badge key={s} variant="primary" style={{ fontSize: 'var(--text-xs)' }}>{s}</Badge>)
                            : <span className="text-secondary" style={{ fontSize: 'var(--text-sm)' }}>—</span>}
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-2)' }}>Class Levels</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-1)' }}>
                          {app.classLevels?.length > 0
                            ? app.classLevels.map((c) => <Badge key={c} variant="secondary" style={{ fontSize: 'var(--text-xs)' }}>{c}</Badge>)
                            : <span className="text-secondary" style={{ fontSize: 'var(--text-sm)' }}>—</span>}
                        </div>
                      </div>
                    </div>

                    {app.decisionNote && (
                      <div style={{ marginBottom: 'var(--space-4)', padding: 'var(--space-3)', backgroundColor: 'var(--color-bg)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
                        <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--color-text-secondary)', marginBottom: 4 }}>Decision Note</div>
                        <p style={{ fontSize: 'var(--text-sm)', marginBottom: 0 }}>{app.decisionNote}</p>
                      </div>
                    )}

                    {/* Action buttons — only for pending applications */}
                    {app.status === TEACHER_APPLICATION_STATUS.PENDING && (
                      <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: 'var(--space-4)' }}>
                        <div className="form-field" style={{ marginBottom: 'var(--space-3)' }}>
                          <label className="form-label" htmlFor={`note-${app.id}`}>
                            Decision Note <span style={{ fontWeight: 400, color: 'var(--color-text-secondary)' }}>(optional)</span>
                          </label>
                          <textarea
                            id={`note-${app.id}`}
                            className="form-textarea"
                            rows={2}
                            placeholder="Add an internal note about this decision…"
                            value={noteByApp[app.id] || ''}
                            onChange={(e) =>
                              setNoteByApp((prev) => ({ ...prev, [app.id]: e.target.value }))
                            }
                          />
                        </div>
                        <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                          <Button
                            variant="secondary"
                            onClick={() => handleDecide(app.id, TEACHER_APPLICATION_STATUS.APPROVED)}
                          >
                            <UserCheck size={16} aria-hidden="true" />
                            Approve Application
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => handleDecide(app.id, TEACHER_APPLICATION_STATUS.REJECTED)}
                            style={{ color: 'var(--color-danger)', borderColor: 'var(--color-danger)' }}
                          >
                            <UserX size={16} aria-hidden="true" />
                            Reject Application
                          </Button>
                        </div>
                      </div>
                    )}

                    {app.status !== TEACHER_APPLICATION_STATUS.PENDING && (
                      <div style={{ padding: 'var(--space-3)', backgroundColor: app.status === TEACHER_APPLICATION_STATUS.APPROVED ? 'var(--color-success-soft)' : 'var(--color-danger-soft)', borderRadius: 'var(--radius-md)' }}>
                        <span style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: app.status === TEACHER_APPLICATION_STATUS.APPROVED ? 'var(--color-secondary-hover)' : 'var(--color-danger)' }}>
                          {app.status === TEACHER_APPLICATION_STATUS.APPROVED
                            ? `✓ Approved on ${formatDate(app.decidedAt)}`
                            : `✗ Rejected on ${formatDate(app.decidedAt)}`}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
