import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Save, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { api } from '../../api/client';
import {
  PageHeader,
  QueryState,
  StatusBadge,
  formatDateTime,
} from '../../components/teacher/TeacherUI';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import './TeacherPages.css';

function recordsFromStudents(students) {
  return Object.fromEntries(
    students.map((student) => [
      student.studentId,
      {
        status: student.status || 'present',
        note: student.note || '',
      },
    ])
  );
}

function AttendanceEditor({ sessionId, attendance }) {
  const queryClient = useQueryClient();
  const [records, setRecords] = useState(() => recordsFromStudents(attendance.students));
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const saveMutation = useMutation({
    mutationFn: (payload) => api.put(`/teacher/sessions/${sessionId}/attendance`, payload),
    onSuccess: () => {
      setMessage('Attendance saved successfully.');
      setError('');
      queryClient.invalidateQueries({ queryKey: ['teacher'] });
    },
    onError: (mutationError) => {
      setError(mutationError.message);
      setMessage('');
    },
  });

  function updateRecord(studentId, field, value) {
    setRecords((current) => ({
      ...current,
      [studentId]: { ...current[studentId], [field]: value },
    }));
    setMessage('');
  }

  function markAllPresent() {
    setRecords((current) =>
      Object.fromEntries(
        Object.entries(current).map(([studentId, record]) => [
          studentId,
          { ...record, status: 'present' },
        ])
      )
    );
  }

  function handleSave() {
    setError('');
    setMessage('');
    saveMutation.mutate({
      records: Object.entries(records).map(([studentId, record]) => ({
        studentId,
        status: record.status,
        note: record.note,
      })),
    });
  }

  return (
    <>
      <div className="teacher-section-heading">
        <div>
          <h2>{attendance.session.title}</h2>
          <p>
            {attendance.session.class.name} · {attendance.session.subject.name} ·{' '}
            {formatDateTime(attendance.session.startsAt)}
          </p>
        </div>
        <StatusBadge status={attendance.session.status} />
      </div>

      {message && (
        <div className="teacher-alert">
          <Alert variant="success" title="Attendance saved">
            {message}
          </Alert>
        </div>
      )}
      {error && (
        <div className="teacher-alert">
          <Alert variant="error" title="Could not save attendance">
            {error}
          </Alert>
        </div>
      )}

      {attendance.students.length === 0 ? (
        <Alert variant="info" title="No students in this class">
          Students will appear here once they join the class.
        </Alert>
      ) : (
        <>
          <div className="teacher-filter-row">
            <Button variant="outline" size="sm" onClick={markAllPresent}>
              <CheckCircle2 size={14} aria-hidden="true" />
              Mark all present
            </Button>
          </div>

          <div className="teacher-table-wrap teacher-table-card">
            <table className="teacher-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Status</th>
                  <th>Note</th>
                  <th>Saved record</th>
                </tr>
              </thead>
              <tbody>
                {attendance.students.map((student) => {
                  const record = records[student.studentId] || {
                    status: 'present',
                    note: '',
                  };
                  return (
                    <tr key={student.studentId}>
                      <td>
                        <strong>{student.name}</strong>
                        <span className="teacher-table__subtext">{student.email}</span>
                      </td>
                      <td>
                        <select
                          value={record.status}
                          onChange={(event) =>
                            updateRecord(student.studentId, 'status', event.target.value)
                          }
                        >
                          <option value="present">Present</option>
                          <option value="late">Late</option>
                          <option value="absent">Absent</option>
                        </select>
                      </td>
                      <td>
                        <input
                          value={record.note}
                          onChange={(event) =>
                            updateRecord(student.studentId, 'note', event.target.value)
                          }
                          placeholder="Optional note"
                        />
                      </td>
                      <td>
                        <StatusBadge status={student.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="teacher-form-actions">
            <Button variant="primary" onClick={handleSave} disabled={saveMutation.isPending}>
              {saveMutation.isPending ? <UserCheck size={16} /> : <Save size={16} />}
              {saveMutation.isPending ? 'Saving…' : 'Save attendance'}
            </Button>
          </div>
        </>
      )}
    </>
  );
}

export default function TeacherAttendancePage() {
  const [selectedSessionId, setSelectedSessionId] = useState('');

  const sessionsQuery = useQuery({
    queryKey: ['teacher', 'sessions'],
    queryFn: () => api.get('/teacher/sessions'),
  });

  const sessions = sessionsQuery.data?.sessions ?? [];

  const activeSessionId = selectedSessionId || sessions[0]?.id || '';

  const attendanceQuery = useQuery({
    queryKey: ['teacher', 'attendance', activeSessionId],
    queryFn: () => api.get(`/teacher/sessions/${activeSessionId}/attendance`),
    enabled: Boolean(activeSessionId),
  });

  return (
    <div className="teacher-page">
      <PageHeader
        eyebrow="Attendance"
        title="Record class attendance"
        description="Mark students present, absent, or late. Attendance records are stored securely for student and admin reports."
      />

      <QueryState
        isLoading={sessionsQuery.isLoading}
        error={sessionsQuery.error}
        isEmpty={sessions.length === 0}
        emptyTitle="No class sessions"
        emptyMessage="Schedule a class before recording attendance."
      >
        <Card className="teacher-form-card">
          <div className="teacher-form-grid">
            <label>
              <span>Class session</span>
              <select
                value={activeSessionId}
                onChange={(event) => setSelectedSessionId(event.target.value)}
              >
                {sessions.map((session) => (
                  <option key={session.id} value={session.id}>
                    {formatDateTime(session.startsAt)} · {session.class.name} · {session.title}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </Card>

        <QueryState isLoading={attendanceQuery.isLoading} error={attendanceQuery.error}>
          {attendanceQuery.data && (
            <AttendanceEditor
              key={attendanceQuery.data.session.id}
              sessionId={attendanceQuery.data.session.id}
              attendance={attendanceQuery.data}
            />
          )}
        </QueryState>
      </QueryState>
    </div>
  );
}
