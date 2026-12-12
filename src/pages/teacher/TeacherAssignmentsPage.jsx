import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Plus, Send, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import {
  PageHeader,
  QueryState,
  StatusBadge,
  formatDateTime,
  toIsoOrNull,
} from '../../components/teacher/TeacherUI';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import './TeacherPages.css';

const FILE_TYPES = ['pdf', 'docx', 'pptx', 'png', 'jpg', 'jpeg'];

const EMPTY_FORM = {
  title: '',
  classId: '',
  subjectId: '',
  topicId: '',
  type: 'homework',
  status: 'draft',
  dueAt: '',
  closesAt: '',
  totalMarks: '',
  maxFileSizeMb: 20,
  description: '',
  instructions: '',
  referenceMaterials: '',
  acceptedFileTypes: FILE_TYPES,
};

export default function TeacherAssignmentsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const classesQuery = useQuery({
    queryKey: ['teacher', 'classes'],
    queryFn: () => api.get('/teacher/classes'),
  });

  const assignmentsQuery = useQuery({
    queryKey: ['teacher', 'assignments'],
    queryFn: () => api.get('/teacher/assignments'),
  });

  const classOptions = useMemo(() => {
    const map = new Map();
    for (const classGroup of classesQuery.data?.classes ?? []) {
      const existing = map.get(classGroup.id) || {
        id: classGroup.id,
        name: classGroup.name,
        subjects: classGroup.subjects,
      };
      map.set(classGroup.id, existing);
    }
    return [...map.values()];
  }, [classesQuery.data]);

  const selectedClass = classOptions.find((item) => item.id === form.classId);
  const subjectOptions = selectedClass?.subjects ?? [];

  const topicsQuery = useQuery({
    queryKey: ['teacher', 'topics', form.classId, form.subjectId],
    queryFn: () =>
      api.get(`/teacher/topics?classId=${encodeURIComponent(form.classId)}&subjectId=${encodeURIComponent(form.subjectId)}`),
    enabled: Boolean(form.classId && form.subjectId),
  });

  const createMutation = useMutation({
    mutationFn: (payload) => api.post('/teacher/assignments', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher'] });
      setForm(EMPTY_FORM);
      setShowForm(false);
      setFormError('');
    },
    onError: (error) => setFormError(error.message),
  });

  const actionMutation = useMutation({
    mutationFn: ({ id, action }) => api.post(`/teacher/assignments/${id}/${action}`, {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['teacher'] }),
    onError: (error) => setFormError(error.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/teacher/assignments/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['teacher'] }),
    onError: (error) => setFormError(error.message),
  });

  function update(field, value) {
    setForm((current) => {
      const next = { ...current, [field]: value };
      if (field === 'classId') {
        next.subjectId = '';
        next.topicId = '';
      }
      if (field === 'subjectId') next.topicId = '';
      return next;
    });
  }

  function toggleFileType(type) {
    setForm((current) => ({
      ...current,
      acceptedFileTypes: current.acceptedFileTypes.includes(type)
        ? current.acceptedFileTypes.filter((item) => item !== type)
        : [...current.acceptedFileTypes, type],
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    if (!form.classId || !form.subjectId) {
      setFormError('Select the class and subject for this assignment.');
      return;
    }

    createMutation.mutate({
      title: form.title,
      classId: form.classId,
      subjectId: form.subjectId,
      topicId: form.topicId || null,
      type: form.type,
      status: form.status,
      dueAt: toIsoOrNull(form.dueAt),
      closesAt: toIsoOrNull(form.closesAt),
      totalMarks: form.totalMarks === '' ? null : Number(form.totalMarks),
      maxFileSizeMb: Number(form.maxFileSizeMb),
      acceptedFileTypes: form.acceptedFileTypes,
      description: form.description,
      instructions: form.instructions,
      referenceMaterials: form.referenceMaterials,
    });
  }

  const assignments = assignmentsQuery.data?.assignments ?? [];

  return (
    <div className="teacher-page">
      <PageHeader
        eyebrow="Assignments"
        title="Plan and publish student work"
        description="Create homework, classwork, projects, and mock exams with clear deadlines and secure file submissions."
        actions={
          <Button
            variant={showForm ? 'outline' : 'primary'}
            onClick={() => {
              setShowForm((value) => !value);
              setFormError('');
            }}
          >
            {showForm ? <XCircle size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
            {showForm ? 'Cancel' : 'Create assignment'}
          </Button>
        }
      />

      {formError && (
        <div className="teacher-alert">
          <Alert variant="error" title="Assignment action failed">
            {formError}
          </Alert>
        </div>
      )}

      {showForm && (
        <Card className="teacher-form-card">
          <h2>New assignment</h2>
          <form className="teacher-form" onSubmit={handleSubmit}>
            <div className="teacher-form-grid teacher-form-grid--wide">
              <label>
                <span>Title</span>
                <input
                  required
                  value={form.title}
                  onChange={(event) => update('title', event.target.value)}
                  placeholder="e.g. Fractions practice"
                />
              </label>
              <label>
                <span>Type</span>
                <select value={form.type} onChange={(event) => update('type', event.target.value)}>
                  <option value="homework">Homework</option>
                  <option value="classwork">Classwork</option>
                  <option value="project">Project</option>
                  <option value="mock_exam">Mock exam</option>
                </select>
              </label>
            </div>

            <div className="teacher-form-grid">
              <label>
                <span>Class</span>
                <select
                  required
                  value={form.classId}
                  onChange={(event) => update('classId', event.target.value)}
                >
                  <option value="">Select class</option>
                  {classOptions.map((classGroup) => (
                    <option value={classGroup.id} key={classGroup.id}>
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
                  onChange={(event) => update('subjectId', event.target.value)}
                  disabled={!form.classId}
                >
                  <option value="">Select subject</option>
                  {subjectOptions.map((subject) => (
                    <option value={subject.id} key={subject.id}>
                      {subject.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Topic (optional)</span>
                <select
                  value={form.topicId}
                  onChange={(event) => update('topicId', event.target.value)}
                  disabled={!form.subjectId}
                >
                  <option value="">No specific topic</option>
                  {(topicsQuery.data?.topics ?? []).map((topic) => (
                    <option value={topic.id} key={topic.id}>
                      {topic.title}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="teacher-form-grid">
              <label>
                <span>Due date and time</span>
                <input
                  type="datetime-local"
                  value={form.dueAt}
                  onChange={(event) => update('dueAt', event.target.value)}
                />
              </label>
              <label>
                <span>Close submissions at (optional)</span>
                <input
                  type="datetime-local"
                  value={form.closesAt}
                  onChange={(event) => update('closesAt', event.target.value)}
                />
              </label>
              <label>
                <span>Total marks</span>
                <input
                  type="number"
                  min="0"
                  max="1000"
                  value={form.totalMarks}
                  onChange={(event) => update('totalMarks', event.target.value)}
                  placeholder="e.g. 20"
                />
              </label>
            </div>

            <div className="teacher-form-grid">
              <label>
                <span>Status</span>
                <select value={form.status} onChange={(event) => update('status', event.target.value)}>
                  <option value="draft">Save as draft</option>
                  <option value="published">Publish now</option>
                  <option value="scheduled">Schedule for later</option>
                </select>
              </label>
              <label>
                <span>Maximum file size (MB)</span>
                <input
                  type="number"
                  min="1"
                  max="25"
                  value={form.maxFileSizeMb}
                  onChange={(event) => update('maxFileSizeMb', event.target.value)}
                />
              </label>
            </div>

            <label>
              <span>Description</span>
              <textarea
                rows={3}
                value={form.description}
                onChange={(event) => update('description', event.target.value)}
                placeholder="What should students do?"
              />
            </label>

            <label>
              <span>Instructions</span>
              <textarea
                rows={3}
                value={form.instructions}
                onChange={(event) => update('instructions', event.target.value)}
                placeholder="Add submission instructions or success criteria."
              />
            </label>

            <label>
              <span>Reference materials or notes</span>
              <textarea
                rows={2}
                value={form.referenceMaterials}
                onChange={(event) => update('referenceMaterials', event.target.value)}
              />
            </label>

            <fieldset className="teacher-checkboxes">
              <legend>Accepted submission files</legend>
              {FILE_TYPES.map((type) => (
                <label key={type}>
                  <input
                    type="checkbox"
                    checked={form.acceptedFileTypes.includes(type)}
                    onChange={() => toggleFileType(type)}
                  />
                  <span>{type.toUpperCase()}</span>
                </label>
              ))}
            </fieldset>

            <div className="teacher-form-actions">
              <Button type="submit" variant="primary" disabled={createMutation.isPending}>
                <Send size={16} aria-hidden="true" />
                {createMutation.isPending ? 'Saving…' : 'Save assignment'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <QueryState
        isLoading={assignmentsQuery.isLoading}
        error={assignmentsQuery.error}
        isEmpty={assignments.length === 0}
        emptyTitle="No assignments yet"
        emptyMessage="Create your first assignment to give students work to complete."
      >
        <div className="teacher-table-wrap teacher-table-card">
          <table className="teacher-table">
            <thead>
              <tr>
                <th>Assignment</th>
                <th>Class / subject</th>
                <th>Status</th>
                <th>Due</th>
                <th>Submissions</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {assignments.map((assignment) => (
                <tr key={assignment.id}>
                  <td>
                    <Link to={`/teacher/assignments/${assignment.id}`} className="teacher-table__title">
                      {assignment.title}
                    </Link>
                    <span className="teacher-table__subtext">
                      {assignment.attachments.length} attachment(s)
                    </span>
                  </td>
                  <td>
                    {assignment.class.name}
                    <span className="teacher-table__subtext">{assignment.subject.name}</span>
                  </td>
                  <td>
                    <StatusBadge status={assignment.status} />
                  </td>
                  <td>{formatDateTime(assignment.dueAt)}</td>
                  <td>
                    <Badge variant="neutral">
                      {assignment.submissionCounts?.total ?? 0} total
                    </Badge>
                    <span className="teacher-table__subtext">
                      {assignment.submissionCounts?.graded ?? 0} graded
                    </span>
                  </td>
                  <td>
                    <div className="teacher-table__actions">
                      {assignment.status === 'draft' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            actionMutation.mutate({ id: assignment.id, action: 'publish' })
                          }
                        >
                          Publish
                        </Button>
                      )}
                      {assignment.status !== 'closed' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            actionMutation.mutate({ id: assignment.id, action: 'close' })
                          }
                        >
                          Close
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          actionMutation.mutate({ id: assignment.id, action: 'duplicate' })
                        }
                        title="Duplicate"
                      >
                        <Copy size={14} aria-hidden="true" />
                      </Button>
                      {assignment.submissionCounts?.total === 0 && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            if (window.confirm('Delete this assignment? This cannot be undone.')) {
                              deleteMutation.mutate(assignment.id);
                            }
                          }}
                          title="Delete"
                        >
                          <XCircle size={14} aria-hidden="true" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </QueryState>
    </div>
  );
}
