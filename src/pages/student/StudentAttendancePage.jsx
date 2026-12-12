import { useQuery } from '@tanstack/react-query';
import { CalendarCheck2, CalendarX2, Clock3 } from 'lucide-react';
import { api } from '../../api/client';
import {
  PageHeader,
  QueryState,
  StatCard,
  StatusBadge,
  formatDateTime,
} from '../../components/teacher/TeacherUI';
import Card from '../../components/ui/Card';
import '../teacher/TeacherPages.css';

export default function StudentAttendancePage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['student', 'attendance'],
    queryFn: () => api.get('/student/attendance'),
  });

  const records = data?.records ?? [];
  const summary = data?.summary ?? { present: 0, late: 0, absent: 0 };

  return (
    <div className="teacher-page">
      <PageHeader
        eyebrow="Attendance"
        title="My attendance"
        description="Your attendance record for scheduled classes, including teacher notes."
      />

      <div className="teacher-stat-grid">
        <StatCard label="Present" value={summary.present} icon={CalendarCheck2} />
        <StatCard label="Late" value={summary.late} tone="warning" icon={Clock3} />
        <StatCard label="Absent" value={summary.absent} tone="danger" icon={CalendarX2} />
      </div>

      <QueryState
        isLoading={isLoading}
        error={error}
        isEmpty={records.length === 0}
        emptyTitle="No attendance records"
        emptyMessage="Attendance will appear after your teacher records a class register."
      >
        <Card>
          <div className="teacher-table-wrap">
            <table className="teacher-table">
              <thead>
                <tr>
                  <th>Class</th>
                  <th>Subject</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record.id}>
                    <td>{record.session.title}</td>
                    <td>{record.session.subject.name}</td>
                    <td>{formatDateTime(record.session.startsAt)}</td>
                    <td><StatusBadge status={record.status} /></td>
                    <td>{record.note || '—'}</td>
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
