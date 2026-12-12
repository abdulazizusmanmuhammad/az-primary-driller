import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import {
  PageHeader,
  QueryState,
  StatusBadge,
  formatDateTime,
} from '../../components/teacher/TeacherUI';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import '../teacher/TeacherPages.css';

export default function StudentAssignmentsPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['student', 'assignments'],
    queryFn: () => api.get('/student/assignments'),
  });

  const assignments = data?.assignments ?? [];

  return (
    <div className="teacher-page">
      <PageHeader
        eyebrow="Assignments"
        title="My assignments"
        description="Open your class assignments, submit your work before the deadline, and review teacher feedback."
      />

      <QueryState
        isLoading={isLoading}
        error={error}
        isEmpty={assignments.length === 0}
        emptyTitle="No assignments yet"
        emptyMessage="Your teacher has not published any assignments for your class."
      >
        <div className="teacher-submission-list">
          {assignments.map((assignment) => (
            <Card key={assignment.id} className="teacher-submission-row">
              <div>
                <div className="teacher-submission-row__title">
                  <strong>{assignment.title}</strong>
                  <StatusBadge status={assignment.displayStatus || 'not_started'} />
                  {assignment.isOverdue && <Badge variant="danger">Overdue</Badge>}
                </div>
                <span className="teacher-table__subtext">
                  {assignment.subject.name} · {assignment.teacher.fullName} · {assignment.type.replaceAll('_', ' ')}
                </span>
                <span className="teacher-table__subtext">
                  Due {formatDateTime(assignment.dueAt)}
                  {assignment.totalMarks ? ` · ${assignment.totalMarks} marks` : ''}
                </span>
              </div>

              <div className="teacher-submission-row__files">
                {assignment.submission ? (
                  <span>
                    Your submission v{assignment.submission.version}
                    {assignment.submission.grade !== null ? ` · ${assignment.submission.grade} marks` : ''}
                  </span>
                ) : (
                  <span>Not submitted yet</span>
                )}
              </div>

              <div className="teacher-submission-row__side">
                <Link to={`/student/assignments/${assignment.id}`}>
                  <Button variant="primary" size="sm">
                    {assignment.submission ? 'Review work' : 'Open assignment'}
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </QueryState>
    </div>
  );
}
