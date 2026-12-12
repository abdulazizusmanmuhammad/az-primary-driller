import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Edit3, Plus, Search, Trash2 } from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import StateDisplay from '../../components/ui/StateDisplay';
import { useCurriculum } from '../../hooks/useCurriculum';
import { useExaminations } from '../../hooks/useExaminations';
import { ROUTES } from '../../utils/routes';
import '../public/PublicPages.css';

export default function AdminExaminationManagement() {
  const navigate = useNavigate();
  const { examinations, deleteExamination, publishExamination } = useExaminations();
  const { classes, subjects } = useCurriculum();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const normalizedQuery = search.trim().toLowerCase();
  const visible = examinations.filter((exam) => {
    const matchesSearch = !normalizedQuery || exam.title.toLowerCase().includes(normalizedQuery);
    const matchesStatus =
      statusFilter === 'all' || exam.isPublished === (statusFilter === 'published');
    return matchesSearch && matchesStatus;
  });

  const publishedCount = examinations.filter((exam) => exam.isPublished).length;
  const draftCount = examinations.length - publishedCount;
  const createdPath = `${ROUTES.ADMIN_EXAMINATIONS}/new`;
  const examToDelete = examinations.find((exam) => exam.id === confirmDeleteId);

  function editPath(examId) {
    return ROUTES.ADMIN_EXAMINATION_DETAIL.replace(':examId', examId);
  }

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
          <Badge variant="neutral">Examination Management</Badge>
          <h1 style={{ marginTop: 'var(--space-3)', marginBottom: 4 }}>Examinations</h1>
          <p className="text-secondary" style={{ maxWidth: '64ch', marginBottom: 0 }}>
            Create, publish, and manage timed mock examinations for students.
          </p>
        </div>
        <Button to={createdPath} variant="primary" size="sm">
          <Plus size={16} aria-hidden="true" />
          Create Examination
        </Button>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 'var(--space-4)',
        }}
      >
        <Card variant="elevated" style={{ padding: 'var(--space-4)' }}>
          <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--color-primary)' }}>
            {examinations.length}
          </div>
          <div className="text-secondary" style={{ fontSize: 'var(--text-xs)', fontWeight: 700, textTransform: 'uppercase' }}>
            Total Examinations
          </div>
        </Card>
        <Card variant="elevated" style={{ padding: 'var(--space-4)' }}>
          <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: '#10B981' }}>
            {publishedCount}
          </div>
          <div className="text-secondary" style={{ fontSize: 'var(--text-xs)', fontWeight: 700, textTransform: 'uppercase' }}>
            Published
          </div>
        </Card>
        <Card variant="elevated" style={{ padding: 'var(--space-4)' }}>
          <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: '#F59E0B' }}>
            {draftCount}
          </div>
          <div className="text-secondary" style={{ fontSize: 'var(--text-xs)', fontWeight: 700, textTransform: 'uppercase' }}>
            Drafts
          </div>
        </Card>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 'var(--space-3)',
          alignItems: 'center',
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 260px', minWidth: 200 }}>
          <Search
            size={16}
            style={{
              position: 'absolute',
              left: '0.75rem',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--color-text-muted)',
              pointerEvents: 'none',
            }}
            aria-hidden="true"
          />
          <input
            type="search"
            className="form-input"
            placeholder="Search examinations…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            style={{ paddingLeft: '2.25rem' }}
            aria-label="Search examinations"
          />
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }} role="tablist" aria-label="Filter by status">
          {[
            { id: 'all', label: 'All' },
            { id: 'published', label: 'Published' },
            { id: 'draft', label: 'Drafts' },
          ].map((option) => (
            <button
              key={option.id}
              type="button"
              role="tab"
              aria-selected={statusFilter === option.id}
              className={`filter-pill ${statusFilter === option.id ? 'filter-pill--active' : ''}`.trim()}
              onClick={() => setStatusFilter(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <StateDisplay
          type="empty"
          title="No examinations found"
          message={
            examinations.length === 0
              ? 'Create your first examination to get started.'
              : 'Try adjusting your search or status filter.'
          }
          actionLabel={examinations.length === 0 ? 'Create Examination' : 'Reset Filters'}
          onAction={() => {
            if (examinations.length === 0) {
              navigate(createdPath);
            } else {
              setSearch('');
              setStatusFilter('all');
            }
          }}
        />
      ) : (
        <Card style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-sm)' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--color-border)' }}>
                {['Title', 'Class / Subject', 'Questions', 'Duration', 'Status', 'Actions'].map((heading) => (
                  <th
                    key={heading}
                    style={{
                      textAlign: 'left',
                      padding: 'var(--space-2) var(--space-3)',
                      fontWeight: 700,
                      color: 'var(--color-text-secondary)',
                      fontSize: 'var(--text-xs)',
                      textTransform: 'uppercase',
                    }}
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((exam) => {
                const cls = classes.find((item) => item.id === exam.classId);
                const subject = subjects.find((item) => item.id === exam.subjectId);
                const questionCount = exam.questionCount || exam.questionIds?.length || 0;
                return (
                  <tr key={exam.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: 'var(--space-2) var(--space-3)', fontWeight: 600 }}>
                      {exam.title}
                    </td>
                    <td style={{ padding: 'var(--space-2) var(--space-3)', color: 'var(--color-text-secondary)', fontSize: 'var(--text-xs)' }}>
                      {cls?.name || '—'} / {subject?.name || '—'}
                    </td>
                    <td style={{ padding: 'var(--space-2) var(--space-3)', color: 'var(--color-text-secondary)' }}>
                      {questionCount}
                    </td>
                    <td style={{ padding: 'var(--space-2) var(--space-3)', color: 'var(--color-text-secondary)' }}>
                      {exam.durationMinutes} mins
                    </td>
                    <td style={{ padding: 'var(--space-2) var(--space-3)' }}>
                      <Badge variant={exam.isPublished ? 'secondary' : 'neutral'}>
                        {exam.isPublished ? 'Published' : 'Draft'}
                      </Badge>
                    </td>
                    <td style={{ padding: 'var(--space-2) var(--space-3)' }}>
                      <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                        <Button size="sm" variant="outline" to={editPath(exam.id)}>
                          <Edit3 size={14} aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => publishExamination(exam.id, !exam.isPublished)}
                        >
                          {exam.isPublished ? 'Unpublish' : 'Publish'}
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => setConfirmDeleteId(exam.id)}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      {examToDelete && (
        <Alert variant="error" title="Confirm Delete">
          Delete <strong>{examToDelete.title}</strong> permanently? Student results already recorded
          will remain, but the examination will no longer be available. This action cannot be undone.
          <div style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 'var(--space-3)' }}>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                deleteExamination(examToDelete.id);
                setConfirmDeleteId(null);
              }}
            >
              <Trash2 size={14} aria-hidden="true" />
              Delete Examination
            </Button>
            <Button variant="outline" size="sm" onClick={() => setConfirmDeleteId(null)}>
              Cancel
            </Button>
          </div>
        </Alert>
      )}
    </div>
  );
}
