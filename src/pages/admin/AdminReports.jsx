import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  BarChart3,
  BookOpen,
  ClipboardList,
  Clock,
  RefreshCw,
  ShieldCheck,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import SectionHeading from '../../components/ui/SectionHeading';
import StateDisplay from '../../components/ui/StateDisplay';
import { SUBJECT_CATALOG } from '../../data/curriculumPreview';
import { TEACHER_APPLICATION_STATUS, USER_ROLES } from '../../data/demoUsers';
import { useAuth } from '../../hooks/useAuth';
import { useExaminations } from '../../hooks/useExaminations';
import { useQuestions } from '../../hooks/useQuestions';
import { readStorage, STORAGE_KEYS } from '../../utils/storage';
import { ATTEMPT_MODE_LABELS, formatDateTime } from '../../utils/quiz';
import { ROUTES } from '../../utils/routes';
import '../public/PublicPages.css';

const MODE_COLORS = {
  practice: '#2563EB',
  challenge: '#10B981',
  exam: '#8B5CF6',
};

const PIE_COLORS = ['#2563EB', '#10B981', '#8B5CF6', '#FACC15'];

function loadAllAttempts() {
  const all = readStorage(STORAGE_KEYS.STUDENT_ATTEMPTS, {}) || {};
  const list = [];
  Object.entries(all).forEach(([studentId, studentAttempts]) => {
    if (!Array.isArray(studentAttempts)) return;
    studentAttempts.forEach((attempt) => {
      list.push({ ...attempt, studentId: attempt.studentId || studentId });
    });
  });
  return list;
}

export default function AdminReports() {
  const { users, teacherApplications } = useAuth();
  const { questions } = useQuestions();
  const { examinations } = useExaminations();
  const [attempts, setAttempts] = useState(loadAllAttempts);

  const userById = users.reduce((map, user) => {
    map[user.id] = user;
    return map;
  }, {});

  const studentCount = users.filter((user) => user.role === USER_ROLES.STUDENT).length;
  const totalAttempts = attempts.length;
  const averageScore = totalAttempts
    ? Math.round(
        attempts.reduce((sum, attempt) => sum + (attempt.scorePercent || 0), 0) / totalAttempts
      )
    : 0;
  const passCount = attempts.filter((attempt) =>
    attempt.mode === 'exam' ? attempt.passed : (attempt.scorePercent || 0) >= 50
  ).length;
  const passRate = totalAttempts ? Math.round((passCount / totalAttempts) * 100) : 0;
  const publishedQuestionCount = questions.filter((question) => question.isPublished).length;
  const publishedExamCount = examinations.filter((exam) => exam.isPublished).length;
  const pendingApplications = teacherApplications.filter(
    (application) => application.status === TEACHER_APPLICATION_STATUS.PENDING
  ).length;

  const subjectData = SUBJECT_CATALOG.map((subject) => {
    const subjectAttempts = attempts.filter((attempt) => attempt.subjectId === subject.id);
    const average = subjectAttempts.length
      ? Math.round(
          subjectAttempts.reduce((sum, attempt) => sum + (attempt.scorePercent || 0), 0) /
            subjectAttempts.length
        )
      : 0;
    return {
      name: subject.name,
      averageScore: average,
      attempts: subjectAttempts.length,
    };
  });

  const modeData = ['practice', 'challenge', 'exam']
    .map((mode) => ({
      mode,
      name: ATTEMPT_MODE_LABELS[mode],
      value: attempts.filter((attempt) => attempt.mode === mode).length,
    }))
    .filter((entry) => entry.value > 0);

  const recentAttempts = [...attempts]
    .sort((a, b) => new Date(b.completedAt || 0) - new Date(a.completedAt || 0))
    .slice(0, 12);

  const metrics = [
    { label: 'Students', value: studentCount, icon: Users, color: '#2563EB' },
    { label: 'Learning Attempts', value: totalAttempts, icon: Activity, color: '#10B981' },
    { label: 'Average Score', value: `${averageScore}%`, icon: TrendingUp, color: '#F59E0B' },
    { label: 'Pass Rate', value: `${passRate}%`, icon: Target, color: '#8B5CF6' },
    { label: 'Published Questions', value: publishedQuestionCount, icon: BookOpen, color: '#0EA5E9' },
    { label: 'Published Exams', value: publishedExamCount, icon: ClipboardList, color: '#EC4899' },
    { label: 'Pending Applications', value: pendingApplications, icon: Clock, color: '#D97706' },
    {
      label: 'Active Teachers',
      value: users.filter((user) => user.role === USER_ROLES.TEACHER).length,
      icon: ShieldCheck,
      color: '#059669',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 'var(--space-3)',
        }}
      >
        <div>
          <Badge variant="neutral">Administrator Console</Badge>
          <h1 style={{ marginTop: 'var(--space-3)', marginBottom: 4 }}>Reports &amp; Analytics</h1>
          <p className="text-secondary" style={{ marginBottom: 0, maxWidth: '64ch' }}>
            Track how students are progressing across practice sessions, topic challenges, and mock
            examinations.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setAttempts(loadAllAttempts())}>
          <RefreshCw size={15} aria-hidden="true" />
          Refresh Data
        </Button>
      </div>

      <section aria-labelledby="reports-metrics-heading">
        <SectionHeading
          id="reports-metrics-heading"
          title="Key Metrics"
          subtitle="Live snapshot from this device's learning records."
        />
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: 'var(--space-4)',
          }}
        >
          {metrics.map((metric) => (
            <Card key={metric.label} variant="elevated" style={{ padding: 'var(--space-5)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div
                    className="text-secondary"
                    style={{
                      fontSize: 'var(--text-xs)',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                    }}
                  >
                    {metric.label}
                  </div>
                  <div style={{ fontSize: 'var(--text-3xl)', fontWeight: 800 }}>{metric.value}</div>
                </div>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 'var(--radius-lg)',
                    backgroundColor: 'var(--color-bg)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: metric.color,
                  }}
                >
                  <metric.icon size={20} aria-hidden="true" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="reports-charts-heading"
        style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 'var(--space-6)' }}
      >
        <Card variant="elevated" style={{ minHeight: 340 }}>
          <h2 id="reports-charts-heading" style={{ fontSize: 'var(--text-lg)', marginBottom: 'var(--space-1)' }}>
            Average Score by Subject
          </h2>
          <p className="text-secondary" style={{ fontSize: 'var(--text-sm)', marginBottom: 'var(--space-3)' }}>
            Mean attempt score across all recorded sessions.
          </p>
          {totalAttempts === 0 ? (
            <StateDisplay
              type="empty"
              title="No attempt data yet"
              message="Student practice and examination scores will populate this chart."
            />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={subjectData} margin={{ bottom: 40 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11 }}
                  interval={0}
                  angle={-25}
                  textAnchor="end"
                  height={70}
                />
                <YAxis domain={[0, 100]} />
                <Tooltip formatter={(value) => [`${value}%`, 'Average score']} />
                <Bar dataKey="averageScore" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card variant="elevated" style={{ minHeight: 340 }}>
          <h2 style={{ fontSize: 'var(--text-lg)', marginBottom: 'var(--space-1)' }}>
            Attempts by Mode
          </h2>
          <p className="text-secondary" style={{ fontSize: 'var(--text-sm)', marginBottom: 'var(--space-3)' }}>
            Distribution of practice, challenge, and examination attempts.
          </p>
          {modeData.length === 0 ? (
            <StateDisplay
              type="empty"
              title="No attempts recorded"
              message="Once students complete a session, the mode breakdown appears here."
            />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={modeData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={95}
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {modeData.map((entry, index) => (
                    <Cell
                      key={entry.mode}
                      fill={MODE_COLORS[entry.mode] || PIE_COLORS[index % PIE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>
      </section>

      <section aria-labelledby="reports-recent-heading">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 'var(--space-3)',
            marginBottom: 'var(--space-3)',
          }}
        >
          <div>
            <h2 id="reports-recent-heading" style={{ marginBottom: 4 }}>
              Recent Attempts
            </h2>
            <p className="text-secondary" style={{ marginBottom: 0, fontSize: 'var(--text-sm)' }}>
              The latest completed learning sessions across all students.
            </p>
          </div>
          <Button to={ROUTES.ADMIN_EXAMINATIONS} variant="outline" size="sm">
            <ClipboardList size={15} aria-hidden="true" />
            Manage Exams
          </Button>
        </div>

        {recentAttempts.length === 0 ? (
          <StateDisplay
            type="empty"
            title="No attempts to show"
            message="Completed practice, challenge, and examination attempts will appear here."
          />
        ) : (
          <Card variant="elevated" style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-sm)' }}>
              <thead>
                <tr style={{ textAlign: 'left', color: 'var(--color-text-secondary)' }}>
                  <th style={{ padding: 'var(--space-2)' }}>Student</th>
                  <th style={{ padding: 'var(--space-2)' }}>Mode</th>
                  <th style={{ padding: 'var(--space-2)' }}>Subject</th>
                  <th style={{ padding: 'var(--space-2)' }}>Score</th>
                  <th style={{ padding: 'var(--space-2)' }}>Result</th>
                  <th style={{ padding: 'var(--space-2)' }}>Completed</th>
                </tr>
              </thead>
              <tbody>
                {recentAttempts.map((attempt) => {
                  const student = userById[attempt.studentId];
                  const isExam = attempt.mode === 'exam';
                  return (
                    <tr key={attempt.id} style={{ borderTop: '1px solid var(--color-border)' }}>
                      <td style={{ padding: 'var(--space-2)', fontWeight: 600 }}>
                        {student?.name || attempt.studentId || 'Unknown student'}
                      </td>
                      <td style={{ padding: 'var(--space-2)' }}>
                        <Badge variant="neutral">
                          {ATTEMPT_MODE_LABELS[attempt.mode] || attempt.mode || 'Attempt'}
                        </Badge>
                      </td>
                      <td style={{ padding: 'var(--space-2)' }}>
                        {attempt.subjectName || attempt.subjectId || '—'}
                      </td>
                      <td style={{ padding: 'var(--space-2)' }}>
                        {attempt.correctCount ?? 0} / {attempt.totalQuestions ?? 0} (
                        {attempt.scorePercent ?? 0}%)
                      </td>
                      <td style={{ padding: 'var(--space-2)' }}>
                        {isExam ? (
                          <Badge variant={attempt.passed ? 'secondary' : 'danger'}>
                            {attempt.passed ? 'Passed' : 'Not Passed'}
                          </Badge>
                        ) : (
                          <Badge variant={(attempt.scorePercent || 0) >= 50 ? 'secondary' : 'warning'}>
                            {(attempt.scorePercent || 0) >= 50 ? 'Good' : 'Needs Practice'}
                          </Badge>
                        )}
                      </td>
                      <td style={{ padding: 'var(--space-2)' }}>{formatDateTime(attempt.completedAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
        )}
      </section>

      <Card variant="playful">
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <BarChart3 size={22} color="var(--color-primary)" aria-hidden="true" />
          <div>
            <strong>Prototype analytics.</strong>{' '}
            <span className="text-secondary">
              These reports are computed from this browser&apos;s local learning records. Production
              reporting will aggregate from the server-side database.
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
}
