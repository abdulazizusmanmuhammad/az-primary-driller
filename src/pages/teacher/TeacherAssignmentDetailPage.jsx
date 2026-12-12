import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Upload } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api/client';
import {
  FileLinks,
  PageHeader,
  QueryState,
  StatusBadge,
  apiFileUrl,
  formatDateTime,
} from '../../components/teacher/TeacherUI';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { ROUTES } from '../../utils/routes';
import './TeacherPages.css';

function SubmissionCard({ submission, onGrade, onReturn, busy }) {
  const [grade, setGrade] = useState(submission.grade ?? '');
  const [feedback, setFeedback] = useState(submission.feedback ?? '');
  const canGrade = !['graded'].includes(submission.status);

  return (
    <Card className="teacher-submission-card">
      <div className="teacher-card-heading">
        <div>
          <h3>{submission.student.fullName}</h3>
          <p>{submission.student.email}</p>
        </div>
        <StatusBadge status={submission.status} />
      </div>

      <div className="teacher-submission-meta">
        <span>Submitted: {formatDateTime(submission.submittedAt)}</span>
        {submission.isLate && <Badge variant="danger">Late</Badge>}
        <span>Version {submission.version}</span>
      </div>

      {submission.comments && <p className="teacher-note">{submission.comments}</p>}

      <FileLinks
        files={submission.files}
        urlFor={(file) => apiFileUrl(`/files/submission/${file.id}`)}
      />

      {canGrade && (
        <div className="teacher-form">
          <div className="teacher-form-grid">
            <label>
              <span>Grade</span>
              <input
                type="number"
                min="0"
                step="0.5"
                value={grade}
                onChange={(event) => setGrade(event.target.value)}
                placeholder="Score"
              />
            </label>
            <label className="teacher-form__full">
              <span>Feedback</span>
              <textarea
                rows={3}
                value={feedback}
                onChange={(event) => setFeedback(event.target.value)}
                placeholder="Give clear, encouraging feedback."
              />
            </label>
          </div>
          <div className="teacher-form-actions">
            <Button
              variant="primary"
              size="sm"
              disabled={busy}
              onClick={() => onGrade(submission.id, grade, feedback)}
            >
              Save grade
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => onReturn(submission.id, feedback)}
            >
              Return for correction
            </Button>
          </div>
        </div>
      )}

      {submission.feedback && !canGrade && (
        <div className="teacher-feedback-box">
          <strong>Latest feedback</strong>
          <p>{submission.feedback}</p>
        </div>
      )}

      {submission.feedbackLog?.length > 0 && (
        <details className="teacher-feedback-history">
          <summary>Feedback history ({submission.feedbackLog.length})</summary>
          <ul>
            {submission.feedbackLog.map((entry) => (
              <li key={entry.id}>
                <strong>{entry.decision}</strong>
                <span>{formatDateTime(entry.createdAt)}</span>
                <p>{entry.feedback}</p>
              </li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  );
}

export default function TeacherAssignmentDetailPage() {
  const { assignmentId } = useParams();
  const queryClient = useQueryClient();
  const [uploadError, setUploadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [files, setFiles] = useState(null);

  const assignmentQuery = useQuery({
    queryKey: ['teacher', 'assignment', assignmentId],
    queryFn: () => api.get(`/teacher/assignments/${assignmentId}`),
  });

  const submissionsQuery = useQuery({
    queryKey: ['teacher', 'assignment', assignmentId, 'submissions'],
    queryFn: () => api.get(`/teacher/assignments/${assignmentId}/submissions`),
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['teacher'] });
  };

  const uploadMutation = useMutation({
    mutationFn: (formData) =>
      api.post(`/teacher/assignments/${assignmentId}/attachments`, formData),
    onSuccess: () => {
      setFiles(null);
      setUploadError('');
      const input = document.getElementById('assignment-attachments');
      if (input) input.value = '';
      refresh();
    },
    onError: (error) => setUploadError(error.message),
  });

  const gradeMutation = useMutation({
    mutationFn: ({ id, grade, feedback }) =>
      api.patch(`/teacher/submissions/${id}/grade`, { grade: Number(grade), feedback }),
    onSuccess: () => refresh(),
    onError: (error) => setActionError(error.message),
  });

  const returnMutation = useMutation({
    mutationFn: ({ id, feedback }) =>
      api.patch(`/teacher/submissions/${id}/return`, { feedback }),
    onSuccess: () => refresh(),
    onError: (error) => setActionError(error.message),
  });

  function handleUpload(event) {
    event.preventDefault();
    if (!files?.length) {
      setUploadError('Select at least one file.');
      return;
    }
    const formData = new FormData();
    for (const file of files) formData.append('files', file);
    uploadMutation.mutate(formData);
  }

  function handleGrade(id, grade, feedback) {
    setActionError('');
    if (grade === '' || !feedback.trim()) {
      setActionError('Enter a grade and feedback before saving.');
      return;
    }
    gradeMutation.mutate({ id, grade, feedback });
  }

  function handleReturn(id, feedback) {
    setActionError('');
    if (!feedback.trim()) {
      setActionError('Add feedback explaining what the student should correct.');
      return;
    }
    returnMutation.mutate({ id, feedback });
  }

  const assignment = assignmentQuery.data?.assignment;
  const submissions = submissionsQuery.data?.submissions ?? [];

  return (
    <div className="teacher-page">
      <Link to={ROUTES.TEACHER_ASSIGNMENTS} className="teacher-back-link">
        <ArrowLeft size={16} aria-hidden="true" />
        Back to assignments
      </Link>

      <QueryState isLoading={assignmentQuery.isLoading} error={assignmentQuery.error}>
        {assignment && (
          <>
            <PageHeader
              eyebrow={`${assignment.class.name} · ${assignment.subject.name}`}
              title={assignment.title}
              description={assignment.description || 'No description provided.'}
              actions={<StatusBadge status={assignment.status} />}
            />

            <div className="teacher-two-column">
              <Card>
                <h2>Assignment brief</h2>
                <dl className="teacher-details">
                  <div>
                    <dt>Type</dt>
                    <dd><StatusBadge status={assignment.type} /></dd>
                  </div>
                  <div>
                    <dt>Due</dt>
                    <dd>{formatDateTime(assignment.dueAt)}</dd>
                  </div>
                  <div>
                    <dt>Closes</dt>
                    <dd>{formatDateTime(assignment.closesAt)}</dd>
                  </div>
                  <div>
                    <dt>Marks</dt>
                    <dd>{assignment.totalMarks ?? 'Not graded'}</dd>
                  </div>
                  <div>
                    <dt>Max file size</dt>
                    <dd>{assignment.maxFileSizeMb} MB</dd>
                  </div>
                  <div>
                    <dt>Accepted files</dt>
                    <dd>{assignment.acceptedFileTypes?.join(', ').toUpperCase()}</dd>
                  </div>
                </dl>
                {assignment.instructions && (
                  <div className="teacher-note">
                    <strong>Instructions</strong>
                    <p>{assignment.instructions}</p>
                  </div>
                )}
                {assignment.referenceMaterials && (
                  <div className="teacher-note">
                    <strong>Reference materials</strong>
                    <p>{assignment.referenceMaterials}</p>
                  </div>
                )}
              </Card>

              <Card>
                <h2>Teacher attachments</h2>
                <FileLinks
                  files={assignment.attachments}
                  urlFor={(file) => apiFileUrl(`/files/assignment-attachment/${file.id}`)}
                />
                <form className="teacher-form teacher-form--compact" onSubmit={handleUpload}>
                  <label>
                    <span>Add files</span>
                    <input
                      id="assignment-attachments"
                      type="file"
                      multiple
                      accept={assignment.acceptedFileTypes?.map((type) => `.${type}`).join(',')}
                      onChange={(event) => setFiles([...event.target.files])}
                    />
                  </label>
                  <Button type="submit" variant="outline" size="sm" disabled={uploadMutation.isPending}>
                    <Upload size={14} aria-hidden="true" />
                    Upload attachment
                  </Button>
                </form>
                {uploadError && (
                  <Alert variant="error" title="Upload failed">
                    {uploadError}
                  </Alert>
                )}
              </Card>
            </div>

            {actionError && (
              <div className="teacher-alert">
                <Alert variant="error" title="Could not update submission">
                  {actionError}
                </Alert>
              </div>
            )}

            <section>
              <div className="teacher-section-heading">
                <div>
                  <h2>Student submissions ({submissions.length})</h2>
                  <p>Review files, record grades, and return work for correction.</p>
                </div>
                <Badge variant="primary">
                  {submissions.filter((item) => item.status === 'submitted' || item.status === 'late').length} awaiting review
                </Badge>
              </div>

              <QueryState
                isLoading={submissionsQuery.isLoading}
                error={submissionsQuery.error}
                isEmpty={submissions.length === 0}
                emptyTitle="No submissions yet"
                emptyMessage="Student work will appear here once submitted."
              >
                <div className="teacher-submission-list">
                  {submissions.map((submission) => (
                    <SubmissionCard
                      key={submission.id}
                      submission={submission}
                      onGrade={handleGrade}
                      onReturn={handleReturn}
                      busy={gradeMutation.isPending || returnMutation.isPending}
                    />
                  ))}
                </div>
              </QueryState>
            </section>
          </>
        )}
      </QueryState>
    </div>
  );
}
