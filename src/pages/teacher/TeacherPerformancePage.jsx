import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { PageHeader, QueryState } from '../../components/teacher/TeacherUI';
import Card from '../../components/ui/Card';
import ProgressBar from '../../components/ui/ProgressBar';
import './TeacherPages.css';

function metricValue(value, suffix = '') {
  return value === null || value === undefined ? '—' : `${value}${suffix}`;
}

export default function TeacherPerformancePage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['teacher', 'performance'],
    queryFn: () => api.get('/teacher/performance'),
  });

  const classReports = data?.classReports ?? [];
  const studentReports = data?.studentReports ?? [];

  return (
    <div className="teacher-page">
      <PageHeader
        eyebrow="Student performance"
        title="Class and learner insights"
        description="See submission completion, average grades, and attendance across your assigned classes."
      />

      <QueryState
        isLoading={isLoading}
        error={error}
        isEmpty={classReports.length === 0}
        emptyTitle="No performance data yet"
        emptyMessage="Publish assignments and record attendance to start building class insights."
      >
        <div className="teacher-class-grid">
          {classReports.map((report) => (
            <Card key={report.classId}>
              <div className="teacher-card-heading">
                <div>
                  <h2>{report.className}</h2>
                  <p>{report.studentCount} students · {report.assignmentCount} assignments</p>
                </div>
              </div>
              <dl className="teacher-details">
                <div>
                  <dt>Submissions</dt>
                  <dd>{report.submissionCount}</dd>
                </div>
                <div>
                  <dt>Graded</dt>
                  <dd>{report.gradedCount}</dd>
                </div>
                <div>
                  <dt>Average grade</dt>
                  <dd>{metricValue(report.averageGrade)}</dd>
                </div>
              </dl>
              <ProgressBar
                value={report.attendanceRate ?? 0}
                max={100}
                label="Attendance rate"
                valueText={metricValue(report.attendanceRate, '%')}
                color="var(--color-secondary)"
              />
            </Card>
          ))}
        </div>

        <Card>
          <h2>Learner overview</h2>
          <div className="teacher-table-wrap">
            <table className="teacher-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Class</th>
                  <th>Submissions</th>
                  <th>Graded</th>
                  <th>Average grade</th>
                  <th>Attendance</th>
                </tr>
              </thead>
              <tbody>
                {studentReports.map((student) => (
                  <tr key={student.studentId}>
                    <td>
                      <strong>{student.name}</strong>
                      <span className="teacher-table__subtext">{student.email}</span>
                    </td>
                    <td>{student.className || '—'}</td>
                    <td>{student.submissions}</td>
                    <td>{student.graded}</td>
                    <td>{metricValue(student.averageGrade)}</td>
                    <td>{metricValue(student.attendanceRate, '%')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </QueryState>
    </div>
  );
}
