import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Inbox } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import { PageHeader, QueryState, formatDateTime } from '../../components/teacher/TeacherUI';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { ROUTES } from '../../utils/routes';
import '../teacher/TeacherPages.css';
import '../notes/NotesPages.css';

export default function StudentNotesPage() {
  const queryClient = useQueryClient();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const filters = { search, unreadOnly, page };
  const notesQuery = useQuery({
    queryKey: ['student', 'notes', 'list', filters],
    queryFn: () => {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (unreadOnly) params.set('unreadOnly', 'true');
      params.set('page', String(page));
      params.set('pageSize', '12');
      return api.get(`/student/notes?${params.toString()}`);
    },
    placeholderData: (previousData) => previousData,
  });

  function invalidateNotes() {
    queryClient.invalidateQueries({ queryKey: ['student', 'notes'] });
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  }

  const markReadMutation = useMutation({
    mutationFn: (id) => api.patch(`/student/notes/${id}/read`),
    onSuccess: invalidateNotes,
  });

  const notes = notesQuery.data?.notes ?? [];
  const unreadCount = notesQuery.data?.unreadCount ?? 0;
  const pagination = notesQuery.data?.pagination ?? { page: 1, totalPages: 1 };

  return (
    <div className="teacher-page">
      <PageHeader
        eyebrow="My notes"
        title="Notes from your teachers"
        description="Personal and class notes shared with you. Opening a note marks it as read."
        actions={
          <Badge variant={unreadCount > 0 ? 'warning' : 'neutral'}>
            {unreadCount} unread
          </Badge>
        }
      />

      <div className="notes-toolbar">
        <input
          type="search"
          className="notes-search"
          placeholder="Search your notes…"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          aria-label="Search notes"
        />
        <div className="notes-filter-pills" role="group" aria-label="Filter notes">
          <button
            type="button"
            className={`notes-filter-pill ${unreadOnly ? '' : 'notes-filter-pill--active'}`.trim()}
            aria-pressed={!unreadOnly}
            onClick={() => {
              setUnreadOnly(false);
              setPage(1);
            }}
          >
            All notes
          </button>
          <button
            type="button"
            className={`notes-filter-pill ${unreadOnly ? 'notes-filter-pill--active' : ''}`.trim()}
            aria-pressed={unreadOnly}
            onClick={() => {
              setUnreadOnly(true);
              setPage(1);
            }}
          >
            Unread only
          </button>
        </div>
      </div>

      <QueryState
        isLoading={notesQuery.isLoading}
        error={notesQuery.error}
        isEmpty={notes.length === 0}
        emptyTitle={unreadOnly ? 'No unread notes' : 'No notes yet'}
        emptyMessage={
          search
            ? 'No notes match your search. Try a different word.'
            : unreadOnly
              ? 'You have read every note your teachers have shared.'
              : 'When your teacher publishes a note, it will appear here.'
        }
      >
        <div className="notes-student-grid">
          {notes.map((note) => (
            <Card
              key={note.id}
              className={`notes-student-card ${
                note.isRead ? '' : 'notes-student-card--unread'
              }`.trim()}
            >
              <div className="notes-student-card__head">
                <div>
                  <h2>
                    <Link
                      to={`${ROUTES.STUDENT_NOTES}/${note.id}`}
                      className="notes-student-card__title-link"
                    >
                      {note.title}
                    </Link>
                  </h2>
                  <div className="notes-student-card__meta">
                    <span>{note.subjectName}</span>
                    <span>{note.teacherName}</span>
                    <span>{formatDateTime(note.publishedAt)}</span>
                  </div>
                </div>
                <Badge variant={note.isRead ? 'neutral' : 'warning'}>
                  {note.isRead ? (
                    <>
                      <CheckCircle2 size={13} aria-hidden="true" /> Read
                    </>
                  ) : (
                    <>
                      <Inbox size={13} aria-hidden="true" /> New
                    </>
                  )}
                </Badge>
              </div>

              <p className="notes-student-card__preview">{note.content}</p>

              <div className="notes-student-card__footer">
                <span>{note.className}</span>
                <div className="notes-inline-actions">
                  {!note.isRead && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => markReadMutation.mutate(note.id)}
                      disabled={markReadMutation.isPending}
                    >
                      Mark read
                    </Button>
                  )}
                  <Button size="sm" to={`${ROUTES.STUDENT_NOTES}/${note.id}`}>
                    Open note
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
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
    </div>
  );
}
