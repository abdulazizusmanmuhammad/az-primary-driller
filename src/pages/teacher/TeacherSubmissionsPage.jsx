import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import {
  PageHeader,
  QueryState,
  StatusBadge,
  fileSize,
  formatDateTime,
} from '../../components/teacher/TeacherUI';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import './TeacherPages.css';

const FILTERS = [
  { id: '', label: 'All work' },
  { id: 'submitted', label: 'Submitted' },
  { id: 'late', label: 'Late' },
  { id: 'graded', label: 'Graded' },
  { id: 'returned_for_correction', label: 'Returned' },
];

export default function TeacherSubmissionsPage() {
  const [status, setStatus] = useState('');
  const { data, isLoading, error } = useQuery({
    queryKey: ['teacher', 'submissions', status],
    queryFn: () => api.get(`/teacher/submissions${status ? `?status=${status}` : ''}`),
  });

  const submissions = data?.submissions ?? [];

  return (
    <div className="teacher-page">
      <PageHeader
        eyebrow="Student submissions"
        title="Review student work"
        description="Track every submission, spot late work, and open an assignment to grade or return it."
      />

      <div className="teacher-filter-row" role="group" aria-label="Filter submissions">
        {FILTERS.map((filter) => (
          <Button
            key={filter.id || 'all'}
            variant={status === filter.id ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setStatus(filter.id)}
          >
            {filter.label}
          </Button>
        ))}
      </div>

      <QueryState
        isLoading={isLoading}
        error={error}
        isEmpty={submissions.length === 0}
        emptyTitle="No submissions in this view"
        emptyMessage="Try another filter or check back after students submit work."
      >
        <div className="teacher-submission-list">
          {submissions.map((submission) => (
            <article className="teacher-submission-row" key={submission.id}>
              <div>
                <div className="teacher-submission-row__title">
                  <strong>{submission.student.fullName}</strong>
                  <StatusBadge status={submission.status} />
                  {submission.isLate && <Badge variant="danger">Late</Badge>}
                </div>
                <span className="teacher-table__subtext">
                  {submission.assignment.title} · {submission.assignment.class.name} ·{' '}
                  {submission.assignment.subject.name}
                </span>
                <span className="teacher-table__subtext">
                  Submitted {formatDateTime(submission.submittedAt)} · Version {submission.version}
                </span>
              </div>

              <div className="teacher-submission-row__files">
                {submission.files?.length ? (
                  submission.files.map((file) => (
                    <span key={file.id}>
                      {file.fileName} ({fileSize(file.sizeBytes)})
                    </span>
                  ))
                ) : (
                  <span className="text-secondary">Text response only</span>
                )}
              </div>

              <div className="teacher-submission-row__side">
                <span>{submission.grade ?? '—'} marks</span>
                <Link to={`/teacher/assignments/${submission.assignmentId}`}>
                  <Button variant="outline" size="sm">Open</Button>
                </Link>
              </div>
            </article>
          ))}
        </div>
      </QueryState>
    </div>
  );
}
