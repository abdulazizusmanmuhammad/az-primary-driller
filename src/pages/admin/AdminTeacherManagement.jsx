import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  RefreshCw,
  Search,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import StateDisplay from '../../components/ui/StateDisplay';
import { PRIMARY_CLASSES, SUBJECT_CATALOG } from '../../data/curriculumPreview';
import { TEACHER_APPLICATION_STATUS } from '../../data/demoUsers';
import { useAuth } from '../../hooks/useAuth';
import { formatDateTime } from '../../utils/quiz';
import '../public/PublicPages.css';

const STATUS_BADGE = {
  [TEACHER_APPLICATION_STATUS.PENDING]: { variant: 'warning', icon: Clock, label: 'Pending' },
  [TEACHER_APPLICATION_STATUS.APPROVED]: { variant: 'secondary', icon: UserCheck, label: 'Approved' },
  [TEACHER_APPLICATION_STATUS.REJECTED]: { variant: 'neutral', icon: UserX, label: 'Rejected' },
};

const STATUS_ORDER = {
  [TEACHER_APPLICATION_STATUS.PENDING]: 0,
  [TEACHER_APPLICATION_STATUS.APPROVED]: 1,
  [TEACHER_APPLICATION_STATUS.REJECTED]: 2,
};

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: TEACHER_APPLICATION_STATUS.PENDING, label: 'Pending' },
  { id: TEACHER_APPLICATION_STATUS.APPROVED, label: 'Approved' },
  { id: TEACHER_APPLICATION_STATUS.REJECTED, label: 'Rejected' },
];

export default function AdminTeacherManagement() {
  const { currentUser, teacherApplications, decideTeacherApplication, refreshFromStorage } =
    useAuth();
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [noteByApp, setNoteByApp] = useState({});
  const [feedback, setFeedback] = useState(null);
  const [decidingId, setDecidingId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSynced, setLastSynced] = useState(() => new Date().toISOString());
  const feedbackTimer = useRef(null);

  function syncFromStorage(showSpinner = false) {
    if (showSpinner) setRefreshing(true);
    refreshFromStorage();
    setLastSynced(new Date().toISOString());
    if (showSpinner) {
      window.setTimeout(() => setRefreshing(false), 500);
    }
  }

  // Always fetch the latest applications on mount, when the tab regains
  // focus, and on a light poll so newly submitted applications appear
  // without a page reload.
  useEffect(() => {
    const initialSync = window.setTimeout(() => syncFromStorage(), 0);
    const interval = window.setInterval(() => syncFromStorage(), 15000);
    function handleFocus() {
      syncFromStorage();
    }
    function handleVisibility() {
      if (document.visibilityState === 'visible') syncFromStorage();
    }
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearTimeout(initialSync);
      window.clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(
    () => () => {
      if (feedbackTimer.current) window.clearTimeout(feedbackTimer.current);
    },
    []
  );

  const counts = useMemo(() => {
    const base = { all: teacherApplications.length };
    for (const app of teacherApplications) {
      base[app.status] = (base[app.status] || 0) + 1;
    }
    return base;
  }, [teacherApplications]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teacherApplications
      .filter((app) => {
        const matchesFilter = filter === 'all' || app.status === filter;
        const matchesSearch =
          !q ||
          app.name?.toLowerCase().includes(q) ||
          app.email?.toLowerCase().includes(q) ||
          app.schoolName?.toLowerCase().includes(q);
        return matchesFilter && matchesSearch;
      })
      .sort((a, b) => {
        const statusDiff = (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9);
        if (statusDiff !== 0) return statusDiff;
        return new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0);
      });
  }, [teacherApplications, filter, search]);

  function showFeedback(type, message) {
    setFeedback({ type, message });
    if (feedbackTimer.current) window.clearTimeout(feedbackTimer.current);
    feedbackTimer.current = window.setTimeout(() => setFeedback(null), 5000);
  }

  function handleDecide(applicationId, decision) {
    setDecidingId(applicationId);
    const result = decideTeacherApplication({
      applicationId,
      decision,
      note: noteByApp[applicationId] || '',
      adminId: currentUser.id,
    });
    setDecidingId(null);

    if (result.ok) {
      showFeedback(
        'success',
        `Application ${decision === TEACHER_APPLICATION_STATUS.APPROVED ? 'approved' : 'rejected'} successfully.`
      );
      setExpandedId(null);
      setNoteByApp((prev) => {
        const next = { ...prev };
        delete next[applicationId];
        return next;
      });
    } else {
      showFeedback('error', result.error);
    }
    syncFromStorage();
  }

  const pendingCount = counts[TEACHER_APPLICATION_STATUS.PENDING] || 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 'var(--space-3)',
        }}
      >
        <div>
          <Badge variant="neutral">Teacher Management</Badge>
          <h1 style={{ marginTop: 'var(--space-3)', marginBottom: 4 }}>Teacher Applications</h1>
          <p className="text-secondary" style={{ maxWidth: '64ch', marginBottom: 0 }}>
            Review, approve, or reject teacher applications. Approved teachers gain access to the
            Teacher Dashboard.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <span className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
            Last updated {new Date(lastSynced).toLocaleTimeString('en-GB')}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => syncFromStorage(true)}
            disabled={refreshing}
          >
            <RefreshCw
              size={15}
              aria-hidden="true"
              className={refreshing ? 'refresh-icon refresh-icon--spinning' : 'refresh-icon'}
            />
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </Button>
        </div>
      </div>

      {pendingCount > 0 && (
        <Alert variant="warning" title={`${pendingCount} application${pendingCount === 1 ? '' : 's'} awaiting review`}>
          New teacher applications appear here automatically. Approve to activate the teacher
          account, or reject with an optional note.
        </Alert>
      )}

      {feedback && (
        <Alert
          variant={feedback.type === 'success' ? 'success' : 'error'}
          title={feedback.type === 'success' ? 'Decision Recorded' : 'Action Failed'}
        >
          {feedback.message}
        </Alert>
      )}

      <div className="curriculum-toolbar" style={{ marginBottom: 0 }}>
        <div className="filter-pills" role="tablist" aria-label="Filter applications by status" style={{ marginBottom: 0 }}>
          {FILTERS.map((option) => (
            <button
              key={option.id}
              type="button"
              role="tab"
              aria-selected={filter === option.id}
              className={`filter-pill ${filter === option.id ? 'filter-pill--active' : ''}`.trim()}
              onClick={() => setFilter(option.id)}
            >
              {option.label} ({counts[option.id] || 0})
            </button>
          ))}
        </div>

        <div className="curriculum-search">
          <Search size={16} className="curriculum-search__icon" aria-hidden="true" />
          <input
            type="search"
            className="curriculum-search__input"
            placeholder="Search name, email or school…"
            aria-label="Search teacher applications"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {search && (
            <button
              type="button"
              className="curriculum-search__clear"
              aria-label="Clear search"
              onClick={() => setSearch('')}
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {visible.length === 0 ? (
        <StateDisplay
          type="empty"
          title={teacherApplications.length === 0 ? 'No applications yet' : 'No applications match'}
          message={
            teacherApplications.length === 0
              ? 'When a teacher submits the application form, it will appear here for review.'
              : `No ${filter === 'all' ? '' : `${filter} `}applications match your search. Clear the filters to see everything.`
          }
          actionLabel={filter !== 'all' || search ? 'Clear filters' : undefined}
          onAction={filter !== 'all' || search ? () => { setFilter('all'); setSearch(''); } : undefined}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          {visible.map((app) => {
            const statusMeta = STATUS_BADGE[app.status] || STATUS_BADGE[TEACHER_APPLICATION_STATUS.PENDING];
            const StatusIcon = statusMeta.icon;
            const isExpanded = expandedId === app.id;
            const isDeciding = decidingId === app.id;
            const assignedClasses = PRIMARY_CLASSES.filter((cls) => app.classLevels?.includes(cls.id));
            const assignedSubjects = SUBJECT_CATALOG.filter((s) => app.subjectsTaught?.includes(s.id));

            return (
              <Card key={app.id} variant="elevated">
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-3)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flex: '1 1 240px' }}>
                    <div style={{ width: 44, height: 44, borderRadius: 'var(--radius-full)', backgroundColor: 'var(--color-primary-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <span style={{ fontWeight: 800, color: 'var(--color-primary)', fontSize: 'var(--text-base)' }}>{app.name?.charAt(0).toUpperCase() || 'T'}</span>
                    </div>
                    <div>
                      <div style={{ fontWeight: 700 }}>{app.name}</div>
                      <div className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>{app.email} · {app.schoolName}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                    <Badge variant={statusMeta.variant}>
                      <StatusIcon size={12} aria-hidden="true" />
                      {statusMeta.label}
                    </Badge>
                    <span className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
                      Submitted: {formatDateTime(app.submittedAt)}
                    </span>
                    <button
                      type="button"
                      style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-primary)', fontSize: 'var(--text-sm)', fontWeight: 600, padding: 'var(--space-1) var(--space-2)' }}
                      onClick={() => setExpandedId(isExpanded ? null : app.id)}
                      aria-expanded={isExpanded}
                      aria-controls={`application-details-${app.id}`}
                    >
                      {isExpanded ? <ChevronUp size={15} aria-hidden="true" /> : <ChevronDown size={15} aria-hidden="true" />}
                      {isExpanded ? 'Hide Details' : 'View Details'}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div id={`application-details-${app.id}`} style={{ marginTop: 'var(--space-4)', paddingTop: 'var(--space-4)', borderTop: '1px solid var(--color-border)' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
                      {[
                        ['Phone', app.phone],
                        ['School', app.schoolName],
                        ['Experience', app.experience],
                        ['Submitted', formatDateTime(app.submittedAt)],
                        ...(app.decidedAt ? [['Decision Date', formatDateTime(app.decidedAt)]] : []),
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
                          {assignedSubjects.length > 0 ? assignedSubjects.map((s) => <Badge key={s.id} variant="primary" style={{ fontSize: 'var(--text-xs)' }}>{s.name}</Badge>) : <span className="text-secondary" style={{ fontSize: 'var(--text-sm)' }}>—</span>}
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-2)' }}>Class Levels</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-1)' }}>
                          {assignedClasses.length > 0 ? assignedClasses.map((c) => <Badge key={c.id} variant="secondary" style={{ fontSize: 'var(--text-xs)' }}>{c.name}</Badge>) : <span className="text-secondary" style={{ fontSize: 'var(--text-sm)' }}>—</span>}
                        </div>
                      </div>
                    </div>

                    {app.decisionNote && (
                      <div style={{ marginBottom: 'var(--space-4)', padding: 'var(--space-3)', backgroundColor: 'var(--color-bg)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
                        <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--color-text-secondary)', marginBottom: 4 }}>Decision Note</div>
                        <p style={{ fontSize: 'var(--text-sm)', marginBottom: 0 }}>{app.decisionNote}</p>
                      </div>
                    )}

                    {app.status === TEACHER_APPLICATION_STATUS.PENDING && (
                      <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: 'var(--space-4)' }}>
                        <div className="form-field" style={{ marginBottom: 'var(--space-3)' }}>
                          <label className="form-label" htmlFor={`note-${app.id}`}>Decision Note <span style={{ fontWeight: 400, color: 'var(--color-text-secondary)' }}>(optional)</span></label>
                          <textarea id={`note-${app.id}`} className="form-textarea" rows={2} placeholder="Add an internal note about this decision…" value={noteByApp[app.id] || ''} onChange={(e) => setNoteByApp((prev) => ({ ...prev, [app.id]: e.target.value }))} />
                        </div>
                        <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                          <Button variant="secondary" onClick={() => handleDecide(app.id, TEACHER_APPLICATION_STATUS.APPROVED)} disabled={isDeciding}>
                            <UserCheck size={16} aria-hidden="true" />
                            {isDeciding ? 'Saving…' : 'Approve Application'}
                          </Button>
                          <Button variant="outline" onClick={() => handleDecide(app.id, TEACHER_APPLICATION_STATUS.REJECTED)} style={{ color: 'var(--color-danger)', borderColor: 'var(--color-danger)' }} disabled={isDeciding}>
                            <UserX size={16} aria-hidden="true" />
                            Reject Application
                          </Button>
                        </div>
                      </div>
                    )}

                    {app.status !== TEACHER_APPLICATION_STATUS.PENDING && (
                      <div style={{ padding: 'var(--space-3)', backgroundColor: app.status === TEACHER_APPLICATION_STATUS.APPROVED ? 'var(--color-success-soft)' : 'var(--color-danger-soft)', borderRadius: 'var(--radius-md)' }}>
                        <span style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: app.status === TEACHER_APPLICATION_STATUS.APPROVED ? 'var(--color-secondary-hover)' : 'var(--color-danger)' }}>
                          {app.status === TEACHER_APPLICATION_STATUS.APPROVED ? '✓ Approved' : '✗ Rejected'} on {formatDateTime(app.decidedAt)}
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
