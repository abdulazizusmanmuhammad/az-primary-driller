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
  fileSize,
  formatDateTime,
} from '../../components/teacher/TeacherUI';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { ROUTES } from '../../utils/routes';
import '../teacher/TeacherPages.css';

export default function StudentAssignmentDetailPage() {
  const { assignmentId } = useParams();
  const queryClient = useQueryClient();
  const [comments, setComments] = useState('');
  const [files, setFiles] = useState([]);
  const [error, setError] = useState('');

  const { data, isLoading, error: queryError } = useQuery({
    queryKey: ['student', 'assignments', assignmentId],
    queryFn: () => api.get(`/student/assignments/${assignmentId}`),
  });

  const submitMutation = useMutation({
    mutationFn: (formData) => api.post(`/student/assignments/${assignmentId}/submissions`, formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student'] });
      setComments('');
      setFiles([]);
      setError('');
    },
    onError: (mutationError) => setError(mutationError.message),
  });

  function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!comments.trim() && files.length === 0) {
      setError('Add a comment or attach at least one file before submitting.');
      return;
    }

    const formData = new FormData();
    formData.append('comments', comments);
    files.forEach((file) => formData.append('files', file));
    submitMutation.mutate(formData);
  }

  const assignment = data?.assignment;
  const submission = assignment?.submission;
  const canResubmit = !submission || submission.status !== 'graded';

  return (
    <div className="teacher-page">
      <Link to={ROUTES.STUDENT_ASSIGNMENTS} className="teacher-back-link">
        <ArrowLeft size={16} aria-hidden="true" />
        Back to assignments
      </Link>

      <QueryState isLoading={isLoading} error={queryError}>
        {assignment && (
          <>
            <PageHeader
              eyebrow={`${assignment.subject.name} · ${assignment.type.replaceAll('_', ' ')}`}
              title={assignment.title}
              description={assignment.description}
              actions={<StatusBadge status={assignment.displayStatus || 'not_started'} />}
            />

            <div className="teacher-two-column">
              <Card>
                <h2>Instructions</h2>
                {assignment.instructions ? (
                  <p style={{ whiteSpace: 'pre-wrap' }}>{assignment.instructions}</p>
                ) : (
                  <p className="text-secondary">Your teacher has not added extra instructions.</p>
                )}

                <dl className="teacher-details">
                  <div>
                    <dt>Due</dt>
                    <dd>{formatDateTime(assignment.dueAt)}</dd>
                  </div>
                  <div>
                    <dt>Closes</dt>
                    <dd>{formatDateTime(assignment.closesAt)}</dd>
                  </div>
                  <div>
                    <dt>Total marks</dt>
                    <dd>{assignment.totalMarks ?? '—'}</dd>
                  </div>
                  <div>
                    <dt>File limit</dt>
                    <dd>{assignment.maxFileSizeMb} MB each</dd>
                  </div>
                </dl>

                {assignment.referenceMaterials && (
                  <>
                    <h3>Reference materials</h3>
                    <p style={{ whiteSpace: 'pre-wrap' }}>{assignment.referenceMaterials}</p>
                  </>
                )}

                {assignment.attachments.length > 0 && (
                  <>
                    <h3>Teacher attachments</h3>
                    <FileLinks
                      files={assignment.attachments}
                      urlFor={(file) => apiFileUrl(`/files/assignment-attachment/${file.id}`)}
                      kind="attachment"
                    />
                  </>
                )}
              </Card>

              <div className="teacher-form-card">
                <Card>
                  <h2>My submission</h2>
                  {submission ? (
                    <>
                      <div className="teacher-submission-row__title">
                        <StatusBadge status={submission.status} />
                        <Badge variant="neutral">Version {submission.version}</Badge>
                      </div>
                      <p className="teacher-table__subtext">
                        Submitted {formatDateTime(submission.submittedAt)}
                      </p>
                      {submission.comments && <p>{submission.comments}</p>}
                      <FileLinks
                        files={submission.files}
                        urlFor={(file) => apiFileUrl(`/files/submission/${file.id}`)}
                        kind="file"
                      />

                      {(submission.grade !== null || submission.feedback) && (
                        <>
                          <h3>Teacher feedback</h3>
                          <div className="teacher-note">
                            {submission.grade !== null && (
                              <strong>{submission.grade} / {assignment.totalMarks ?? '—'} marks</strong>
                            )}
                            {submission.feedback && <p>{submission.feedback}</p>}
                          </div>
                        </>
                      )}

                      {submission.feedbackLog.length > 0 && (
                        <details>
                          <summary>Previous feedback</summary>
                          <div className="teacher-feedback-history">
                            {submission.feedbackLog.map((entry) => (
                              <div key={entry.id} className="teacher-note">
                                <strong>{entry.decision.replaceAll('_', ' ')}</strong>
                                {entry.grade !== null && <span> · {entry.grade} marks</span>}
                                <p>{entry.feedback}</p>
                                <span className="teacher-table__subtext">
                                  {formatDateTime(entry.createdAt)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </details>
                      )}
                    </>
                  ) : (
                    <p className="text-secondary">You have not submitted this assignment yet.</p>
                  )}

                  {error && (
                    <Alert variant="error" title="Submission failed">
                      {error}
                    </Alert>
                  )}

                  {canResubmit ? (
                    <form className="teacher-form teacher-form--compact" onSubmit={handleSubmit}>
                      <label>
                        <span>{submission ? 'Resubmission comment' : 'Comment (optional)'}</span>
                        <textarea
                          rows={3}
                          value={comments}
                          onChange={(event) => setComments(event.target.value)}
                          placeholder="Add a note for your teacher"
                        />
                      </label>
                      <label>
                        <span>Files</span>
                        <input
                          type="file"
                          multiple
                          accept={assignment.acceptedFileTypes.map((type) => `.${type}`).join(',')}
                          onChange={(event) => setFiles([...event.target.files])}
                        />
                      </label>
                      {files.length > 0 && (
                        <ul className="teacher-list">
                          {files.map((file) => (
                            <li key={file.name} className="teacher-list__meta">
                              {file.name} ({fileSize(file.size)})
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="teacher-form-actions">
                        <Button type="submit" variant="primary" disabled={submitMutation.isPending}>
                          <Upload size={16} aria-hidden="true" />
                          {submitMutation.isPending
                            ? 'Submitting…'
                            : submission
                              ? 'Resubmit work'
                              : 'Submit work'}
                        </Button>
                      </div>
                      {assignment.status === 'closed' && (
                        <p className="teacher-table__subtext">
                          This assignment is closed. The server will reject new submissions.
                        </p>
                      )}
                    </form>
                  ) : (
                    <Alert variant="info" title="Already graded">
                      This work has been graded and can no longer be resubmitted.
                    </Alert>
                  )}
                </Card>
              </div>
            </div>
          </>
        )}
      </QueryState>
    </div>
  );
}
