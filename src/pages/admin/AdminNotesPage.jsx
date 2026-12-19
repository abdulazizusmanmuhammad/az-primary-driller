import { useQuery } from '@tanstack/react-query';
import { Bell, CheckCircle2, Eye, NotebookPen, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../../api/client';
import {
  PageHeader,
  QueryState,
  StatCard,
  StatusBadge,
  formatDateTime,
} from '../../components/teacher/TeacherUI';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import StateDisplay from '../../components/ui/StateDisplay';
import '../teacher/TeacherPages.css';
import '../notes/NotesPages.css';

const STATUS_FILTERS = [
  { id: 'all', label: 'All notes' },
  { id: 'published', label: 'Published' },
  { id: 'draft', label: 'Drafts' },
];

export default function AdminNotesPage() {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [selectedNoteId, setSelectedNoteId] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const filters = { search, status: statusFilter, page };
  const notesQuery = useQuery({
    queryKey: ['admin', 'notes', filters],
    queryFn: () => {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      params.set('status', statusFilter);
      params.set('page', String(page));
      params.set('pageSize', '15');
      return api.get(`/admin/notes?${params.toString()}`);
    },
    placeholderData: (previousData) => previousData,
  });

  const detailQuery = useQuery({
    queryKey: ['admin', 'notes', 'detail', selectedNoteId],
    queryFn: () => api.get(`/admin/notes/${selectedNoteId}`),
    enabled: Boolean(selectedNoteId),
  });

  const notes = notesQuery.data?.notes ?? [];
  const summary =
    notesQuery.data?.summary ?? {
      totalNotes: 0,
      published: 0,
      drafts: 0,
      deliveries: 0,
      readDeliveries: 0,
      unreadDeliveries: 0,
      notificationsSent: 0,
      unreadNotifications: 0,
      readRate: 0,
    };
  const pagination = notesQuery.data?.pagination ?? { page: 1, totalPages: 1 };
  const detail = detailQuery.data;

  return (
    <div className="teacher-page">
      <PageHeader
        eyebrow="Monitoring"
        title="Teacher notes & delivery"
        description="Review every teacher note, its audience, and whether students have read it. Use this to investigate delivery issues reported by teachers or students."
      />

      <div className="teacher-stat-grid">
        <StatCard
          label="Total notes"
          value={summary.totalNotes}
          hint={`${summary.published} published · ${summary.drafts} drafts`}
          icon={NotebookPen}
        />
        <StatCard
          label="Deliveries"
          value={summary.deliveries}
          hint={`${summary.readDeliveries} read · ${summary.unreadDeliveries} unread`}
          tone="secondary"
          icon={Users}
        />
        <StatCard
          label="Read rate"
          value={`${summary.readRate}%`}
          hint="Of all note deliveries"
          tone="warning"
          icon={CheckCircle2}
        />
        <StatCard
          label="Notifications"
          value={summary.notificationsSent}
          hint={`${summary.unreadNotifications} still unread`}
          icon={Bell}
        />
      </div>

      <div className="notes-toolbar">
        <input
          type="search"
          className="notes-search"
          placeholder="Search by note title, content, or teacher…"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          aria-label="Search teacher notes"
        />
        <div className="notes-filter-pills" role="group" aria-label="Filter by status">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.id}
              type="button"
              className={`notes-filter-pill ${
                statusFilter === filter.id ? 'notes-filter-pill--active' : ''
              }`.trim()}
              aria-pressed={statusFilter === filter.id}
              onClick={() => {
                setStatusFilter(filter.id);
                setPage(1);
              }}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      <QueryState
        isLoading={notesQuery.isLoading}
        error={notesQuery.error}
        isEmpty={notes.length === 0}
        emptyTitle="No teacher notes found"
        emptyMessage={
          search || statusFilter !== 'all'
            ? 'Try adjusting your search or status filter.'
            : 'No teacher has created a note yet.'
        }
      >
        <Card className="teacher-table-card">
          <div className="teacher-table-wrap">
            <table className="teacher-table">
              <thead>
                <tr>
                  <th>Note</th>
                  <th>Class &amp; subject</th>
                  <th>Audience</th>
                  <th>Status</th>
                  <th>Delivery</th>
                  <th>Published</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {notes.map((note) => (
                  <tr key={note.id}>
                    <td>
                      <span className="teacher-table__title">{note.title}</span>
                      <span className="teacher-table__subtext">By {note.teacherName}</span>
                    </td>
                    <td>
                      <span>{note.className}</span>
                      <span className="teacher-table__subtext">{note.subjectName}</span>
                    </td>
                    <td>
                      {note.audienceType === 'student'
                        ? `Individual · ${note.studentName}`
                        : 'Whole class'}
                    </td>
                    <td>
                      <StatusBadge status={note.status} />
                    </td>
                    <td>
                      <span className="notes-read-stats">
                        <Users size={13} aria-hidden="true" />
                        {note.recipientCount}
                      </span>
                      <span className="teacher-table__subtext">
                        {note.readCount} read · {note.recipientCount - note.readCount} unread
                      </span>
                    </td>
                    <td>{note.publishedAt ? formatDateTime(note.publishedAt) : '—'}</td>
                    <td>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setSelectedNoteId((current) =>
                            current === note.id ? null : note.id
                          )
                        }
                      >
                        <Eye size={14} aria-hidden="true" />
                        {selectedNoteId === note.id ? 'Close' : 'Inspect'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </QueryState>

      {pagination.totalPages > 1 && (
        <div className="notes-pagination">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Previous
          </Button>
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((current) => Math.min(pagination.totalPages, current + 1))}
          >
            Next
          </Button>
        </div>
      )}

      {selectedNoteId && (
        <Card className="notes-detail-panel">
          {detailQuery.isLoading && <StateDisplay type="loading" title="Loading note details…" />}
          {detailQuery.error && (
            <Alert variant="error" title="Could not load note details">
              {detailQuery.error.message || 'Please try again.'}
            </Alert>
          )}
          {detail?.note && (
            <>
              <div className="notes-detail-head">
                <div>
                  <div className="notes-note-card__title-row">
                    <h2>{detail.note.title}</h2>
                    <StatusBadge status={detail.note.status} />
                    <Badge variant={detail.note.audienceType === 'student' ? 'info' : 'neutral'}>
                      {detail.note.audienceType === 'student' ? 'Individual' : 'Whole class'}
                    </Badge>
                  </div>
                  <p className="notes-muted" style={{ margin: 'var(--space-1) 0 0' }}>
                    By {detail.note.teacherName} ({detail.note.teacherEmail}) ·{' '}
                    {detail.note.className} · {detail.note.subjectName}
                    {detail.note.audienceType === 'student'
                      ? ` · For ${detail.note.studentName}`
                      : ' · All class students'}
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => setSelectedNoteId(null)}>
                  <X size={14} aria-hidden="true" />
                  Close
                </Button>
              </div>

              <div className="notes-detail-content">{detail.note.content}</div>

              <div className="notes-note-card__footer">
                <span className="notes-read-stats">
                  <Users size={14} aria-hidden="true" />
                  {detail.note.recipientCount} recipients
                </span>
                <span className="notes-read-stats">
                  <CheckCircle2 size={14} aria-hidden="true" />
                  {detail.note.readCount} read
                </span>
                <span className="notes-read-stats">
                  <Bell size={14} aria-hidden="true" />
                  {detail.notifications.length} notifications
                </span>
                <span>
                  {detail.notifications.filter((notification) => !notification.readAt).length}{' '}
                  unread notifications
                </span>
                {detail.note.publishedAt && (
                  <span>Published {formatDateTime(detail.note.publishedAt)}</span>
                )}
              </div>

              <div>
                <h3 style={{ margin: '0 0 var(--space-2)' }}>Recipients</h3>
                {detail.note.recipients.length === 0 ? (
                  <p className="notes-muted" style={{ margin: 0 }}>
                    {detail.note.status === 'draft'
                      ? 'This note is still a draft, so no students have received it.'
                      : 'No students were in the selected class when this note was published.'}
                  </p>
                ) : (
                  <ul className="notes-admin-recipients">
                    {detail.note.recipients.map((recipient) => (
                      <li key={recipient.studentId}>
                        <strong>{recipient.studentName}</strong>
                        <span>{recipient.studentEmail}</span>
                        <span>
                          {recipient.readAt
                            ? `Read ${formatDateTime(recipient.readAt)}`
                            : 'Not read yet'}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </Card>
      )}
    </div>
  );
}
