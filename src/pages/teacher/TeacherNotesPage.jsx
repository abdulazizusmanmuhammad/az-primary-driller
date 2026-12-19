import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Circle,
  FileEdit,
  NotebookPen,
  Pencil,
  Send,
  Trash2,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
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
import '../teacher/TeacherPages.css';
import '../notes/NotesPages.css';

const EMPTY_FORM = {
  title: '',
  classId: '',
  subjectId: '',
  audienceType: 'class',
  studentId: '',
  content: '',
};

const STATUS_FILTERS = [
  { id: 'all', label: 'All notes' },
  { id: 'published', label: 'Published' },
  { id: 'draft', label: 'Drafts' },
];

export default function TeacherNotesPage() {
  const queryClient = useQueryClient();
  const formRef = useRef(null);

  const [form, setForm] = useState(EMPTY_FORM);
  const [editingNote, setEditingNote] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [statusFilter, setStatusFilter] = useState('all');
  const [classFilter, setClassFilter] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const classesQuery = useQuery({
    queryKey: ['teacher', 'classes'],
    queryFn: () => api.get('/teacher/classes'),
  });

  const filters = { status: statusFilter, classId: classFilter, subjectId: subjectFilter, search, page };
  const notesQuery = useQuery({
    queryKey: ['teacher', 'notes', filters],
    queryFn: () => {
      const params = new URLSearchParams();
      params.set('status', statusFilter);
      if (classFilter) params.set('classId', classFilter);
      if (subjectFilter) params.set('subjectId', subjectFilter);
      if (search) params.set('search', search);
      params.set('page', String(page));
      params.set('pageSize', '10');
      return api.get(`/teacher/notes?${params.toString()}`);
    },
    placeholderData: (previousData) => previousData,
  });

  const selectedClass = classesQuery.data?.classes?.find((item) => item.id === form.classId);
  const subjectOptions = selectedClass?.subjects ?? [];
  const studentOptions = (selectedClass?.students ?? []).filter(
    (student) => student.user?.isActive !== false
  );

  const filterClassOptions = classesQuery.data?.classes ?? [];
  const filterSubjectOptions = useMemo(() => {
    const map = new Map();
    (classesQuery.data?.classes ?? []).forEach((classGroup) => {
      (classGroup.subjects ?? []).forEach((subject) => map.set(subject.id, subject.name));
    });
    return [...map.entries()].map(([id, name]) => ({ id, name }));
  }, [classesQuery.data]);

  function invalidateNotes() {
    queryClient.invalidateQueries({ queryKey: ['teacher', 'notes'] });
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  }

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingNote(null);
    setError('');
  }

  const saveMutation = useMutation({
    mutationFn: ({ status }) => {
      const payload = {
        title: form.title.trim(),
        content: form.content.trim(),
        classId: form.classId,
        subjectId: form.subjectId,
        audienceType: form.audienceType,
        studentId: form.audienceType === 'student' ? form.studentId : null,
        status,
      };

      return editingNote
        ? api.patch(`/teacher/notes/${editingNote.id}`, payload)
        : api.post('/teacher/notes', payload);
    },
    onSuccess: (_data, variables) => {
      invalidateNotes();
      resetForm();
      setNotice(
        variables.status === 'published'
          ? 'Note published. Students in the audience have been notified.'
          : 'Note saved as a draft.'
      );
    },
    onError: (mutationError) => setError(mutationError.message),
  });

  const publishMutation = useMutation({
    mutationFn: (id) => api.post(`/teacher/notes/${id}/publish`),
    onSuccess: () => {
      invalidateNotes();
      setNotice('Note published. Students in the audience have been notified.');
    },
    onError: (mutationError) => setError(mutationError.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/teacher/notes/${id}`),
    onSuccess: (_data, id) => {
      invalidateNotes();
      if (editingNote?.id === id) resetForm();
      setNotice('Note deleted.');
    },
    onError: (mutationError) => setError(mutationError.message),
  });

  function updateField(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
      ...(field === 'classId' ? { subjectId: '', studentId: '' } : {}),
      ...(field === 'audienceType' && value === 'class' ? { studentId: '' } : {}),
    }));
  }

  function submitWithStatus(status) {
    setError('');
    setNotice('');

    if (form.title.trim().length < 2) {
      setError('Enter a note title (at least 2 characters).');
      return;
    }
    if (!form.classId) {
      setError('Select a class.');
      return;
    }
    if (!form.subjectId) {
      setError('Select a subject.');
      return;
    }
    if (form.audienceType === 'student' && !form.studentId) {
      setError('Select the student who should receive this note.');
      return;
    }
    if (!form.content.trim()) {
      setError('Write the note content.');
      return;
    }

    saveMutation.mutate({ status });
  }

  function startEdit(note) {
    setEditingNote(note);
    setForm({
      title: note.title,
      classId: note.classId,
      subjectId: note.subjectId,
      audienceType: note.audienceType,
      studentId: note.studentId ?? '',
      content: note.content,
    });
    setError('');
    setNotice('');
    if (formRef.current?.scrollIntoView) {
      formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function handleDelete(note) {
    const confirmed = window.confirm(
      `Delete "${note.title}"? Students will no longer be able to see this note and its notifications will be removed.`
    );
    if (confirmed) {
      setError('');
      setNotice('');
      deleteMutation.mutate(note.id);
    }
  }

  const notes = notesQuery.data?.notes ?? [];
  const summary = notesQuery.data?.summary ?? { total: 0, published: 0, drafts: 0 };
  const pagination = notesQuery.data?.pagination ?? { page: 1, totalPages: 1 };
  const isEditingPublished = editingNote?.status === 'published';
  const isSaving = saveMutation.isPending;

  return (
    <div className="teacher-page">
      <PageHeader
        eyebrow="Teacher notes"
        title="Notes & announcements"
        description="Write a note for an entire class or a single student. Published notes appear in the student's My Notes section and trigger a notification."
        actions={
          editingNote ? (
            <Button variant="outline" onClick={resetForm}>
              Cancel editing
            </Button>
          ) : null
        }
      />

      {notice && (
        <Alert variant="success" title="Note updated">
          {notice}
        </Alert>
      )}
      {error && (
        <div className="teacher-alert">
          <Alert variant="error" title="Note action failed">
            {error}
          </Alert>
        </div>
      )}

      <div className="teacher-stat-grid">
        <StatCard label="Total notes" value={summary.total} hint="Drafts and published" icon={NotebookPen} />
        <StatCard label="Published" value={summary.published} hint="Visible to students" tone="secondary" icon={Send} />
        <StatCard label="Drafts" value={summary.drafts} hint="Not visible yet" tone="warning" icon={FileEdit} />
      </div>

      <div ref={formRef}>
        <Card className="teacher-form-card">
          <h2>{editingNote ? 'Edit note' : 'Create a note'}</h2>
          <form
            className="teacher-form"
            onSubmit={(event) => {
              event.preventDefault();
              submitWithStatus(isEditingPublished ? 'published' : 'published');
            }}
          >
            <div className="teacher-form-grid">
              <label className="teacher-form__full">
                <span>Title</span>
                <input
                  type="text"
                  required
                  maxLength={200}
                  placeholder="e.g. Mathematics homework reminder"
                  value={form.title}
                  onChange={(event) => updateField('title', event.target.value)}
                />
              </label>
              <label>
                <span>Class</span>
                <select
                  required
                  value={form.classId}
                  onChange={(event) => updateField('classId', event.target.value)}
                >
                  <option value="">Select class</option>
                  {filterClassOptions.map((classGroup) => (
                    <option key={classGroup.id} value={classGroup.id}>
                      {classGroup.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Subject</span>
                <select
                  required
                  value={form.subjectId}
                  disabled={!form.classId}
                  onChange={(event) => updateField('subjectId', event.target.value)}
                >
                  <option value="">Select subject</option>
                  {subjectOptions.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="teacher-form-grid">
              <label>
                <span>Audience</span>
                <div className="notes-audience-toggle" role="group" aria-label="Note audience">
                  <button
                    type="button"
                    className={`notes-audience-option ${
                      form.audienceType === 'class' ? 'notes-audience-option--active' : ''
                    }`.trim()}
                    aria-pressed={form.audienceType === 'class'}
                    onClick={() => updateField('audienceType', 'class')}
                  >
                    Whole class
                  </button>
                  <button
                    type="button"
                    className={`notes-audience-option ${
                      form.audienceType === 'student' ? 'notes-audience-option--active' : ''
                    }`.trim()}
                    aria-pressed={form.audienceType === 'student'}
                    onClick={() => updateField('audienceType', 'student')}
                  >
                    One student
                  </button>
                </div>
              </label>
              {form.audienceType === 'student' && (
                <label>
                  <span>Student</span>
                  <select
                    required
                    value={form.studentId}
                    disabled={!form.classId}
                    onChange={(event) => updateField('studentId', event.target.value)}
                  >
                    <option value="">Select student</option>
                    {studentOptions.map((student) => (
                      <option key={student.user.id} value={student.user.id}>
                        {student.user.fullName} ({student.user.email})
                      </option>
                    ))}
                  </select>
                  {form.classId && studentOptions.length === 0 && (
                    <span className="notes-muted">No active students in this class.</span>
                  )}
                </label>
              )}
            </div>

            <label className="teacher-form__full">
              <span>Note content</span>
              <textarea
                required
                rows={6}
                maxLength={20000}
                placeholder="Write the message students should see..."
                value={form.content}
                onChange={(event) => updateField('content', event.target.value)}
              />
            </label>

            <div className="teacher-form-actions">
              {isEditingPublished ? (
                <Button
                  type="button"
                  disabled={isSaving}
                  onClick={() => submitWithStatus('published')}
                >
                  <Pencil size={15} aria-hidden="true" />
                  {isSaving ? 'Saving…' : 'Save changes'}
                </Button>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isSaving}
                    onClick={() => submitWithStatus('draft')}
                  >
                    <FileEdit size={15} aria-hidden="true" />
                    {isSaving ? 'Saving…' : 'Save draft'}
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSaving}
                  >
                    <Send size={15} aria-hidden="true" />
                    {isSaving ? 'Publishing…' : editingNote ? 'Publish note' : 'Publish note'}
                  </Button>
                </>
              )}
            </div>
            <p className="notes-muted" style={{ margin: 0 }}>
              {isEditingPublished
                ? 'Published notes stay visible to their recipients. Changes to the title or content update existing notifications.'
                : 'Drafts are private. Publishing sends a notification to every targeted student.'}
            </p>
          </form>
        </Card>
      </div>

      <div className="notes-toolbar">
        <input
          type="search"
          className="notes-search"
          placeholder="Search notes by title or content…"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          aria-label="Search notes"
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
        <select
          value={classFilter}
          aria-label="Filter by class"
          onChange={(event) => {
            setClassFilter(event.target.value);
            setSubjectFilter('');
            setPage(1);
          }}
        >
          <option value="">All classes</option>
          {filterClassOptions.map((classGroup) => (
            <option key={classGroup.id} value={classGroup.id}>
              {classGroup.name}
            </option>
          ))}
        </select>
        <select
          value={subjectFilter}
          aria-label="Filter by subject"
          onChange={(event) => {
            setSubjectFilter(event.target.value);
            setPage(1);
          }}
        >
          <option value="">All subjects</option>
          {filterSubjectOptions.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
        </select>
      </div>

      <QueryState
        isLoading={notesQuery.isLoading}
        error={notesQuery.error}
        isEmpty={notes.length === 0}
        emptyTitle={notesQuery.isFetching ? 'Loading notes…' : 'No notes found'}
        emptyMessage={
          search || statusFilter !== 'all' || classFilter || subjectFilter
            ? 'Try adjusting your search or filters.'
            : 'Create your first note above and publish it to notify students.'
        }
      >
        <div className="notes-note-list">
          {notes.map((note) => (
            <Card key={note.id} className="notes-note-card">
              <div className="notes-note-card__head">
                <div>
                  <div className="notes-note-card__title-row">
                    <h2>{note.title}</h2>
                    <StatusBadge status={note.status} />
                    <Badge variant={note.audienceType === 'student' ? 'info' : 'neutral'}>
                      {note.audienceType === 'student' ? 'Individual' : 'Whole class'}
                    </Badge>
                  </div>
                  <p className="notes-note-card__meta">
                    <span>{note.className}</span>
                    <span>{note.subjectName}</span>
                    <span>
                      {note.audienceType === 'student'
                        ? `For ${note.studentName}`
                        : 'All students in class'}
                    </span>
                  </p>
                </div>
                <div className="notes-inline-actions">
                  {note.status === 'draft' && (
                    <Button
                      size="sm"
                      onClick={() => publishMutation.mutate(note.id)}
                      disabled={publishMutation.isPending}
                    >
                      <Send size={14} aria-hidden="true" />
                      Publish
                    </Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => startEdit(note)}>
                    <Pencil size={14} aria-hidden="true" />
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDelete(note)}
                    disabled={deleteMutation.isPending}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    Delete
                  </Button>
                </div>
              </div>

              <p className="notes-note-card__preview">{note.content}</p>

              <div className="notes-note-card__footer">
                <span className="notes-read-stats">
                  <Users size={14} aria-hidden="true" />
                  {note.recipientCount} recipient{note.recipientCount === 1 ? '' : 's'}
                </span>
                <span className="notes-read-stats">
                  <CheckCircle2 size={14} aria-hidden="true" />
                  {note.readCount} / {note.recipientCount} read
                </span>
                <span>Created {formatDateTime(note.createdAt)}</span>
                {note.publishedAt && <span>Published {formatDateTime(note.publishedAt)}</span>}
              </div>

              {note.recipientCount > 0 && (
                <details className="notes-recipients">
                  <summary>
                    View recipients &amp; read status ({note.readCount}/{note.recipientCount})
                  </summary>
                  <ul>
                    {(note.recipients ?? []).map((recipient) => (
                      <li key={recipient.studentId}>
                        {recipient.readAt ? (
                          <CheckCircle2 size={14} className="notes-read--done" aria-hidden="true" />
                        ) : (
                          <Circle size={14} aria-hidden="true" />
                        )}
                        <span>{recipient.studentName}</span>
                        <span className="notes-recipients__meta">
                          {recipient.readAt
                            ? `Read ${formatDateTime(recipient.readAt)}`
                            : 'Not read yet'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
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
