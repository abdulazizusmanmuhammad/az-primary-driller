import { useQuery } from '@tanstack/react-query';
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
import { api } from '../../api/client';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import SectionHeading from '../../components/ui/SectionHeading';
import StateDisplay from '../../components/ui/StateDisplay';
import { ATTEMPT_MODE_LABELS, formatDateTime } from '../../utils/quiz';
import { ROUTES } from '../../utils/routes';
import '../public/PublicPages.css';

const MODE_COLORS = {
  practice: '#2563EB',
  challenge: '#10B981',
  exam: '#8B5CF6',
  topic_mock: '#F59E0B',
};

const PIE_COLORS = ['#2563EB', '#10B981', '#8B5CF6', '#FACC15', '#F59E0B'];

export default function AdminReports() {
  const { data, isLoading, isError, error, refetch, isFetching, dataUpdatedAt } = useQuery({
    queryKey: ['admin-reports'],
    queryFn: () => api.get('/api/admin/reports'),
    refetchInterval: 60000,
    staleTime: 15000,
  });

  if (isLoading) {
    return <StateDisplay type="loading" title="Loading reports" message="Aggregating platform analytics…" />;
  }

  if (isError || !data) {
    return (
      <StateDisplay
        type="error"
        title="Could not load reports"
        message={error?.message || 'Please try again.'}
        actionLabel="Retry"
        onAction={() => refetch()}
      />
    );
  }

  const reportMetrics = data.metrics || {};
  const totalAttempts = reportMetrics.totalAttempts || 0;
  const subjectData = data.subjectPerformance || [];
  const modeData = (data.modeDistribution || []).map((entry) => ({
    ...entry,
    name: ATTEMPT_MODE_LABELS[entry.mode] || entry.mode,
    value: entry.count,
  }));
  const recentAttempts = data.recentAttempts || [];

  const metrics = [
    { label: 'Students', value: reportMetrics.students || 0, icon: Users, color: '#2563EB' },
    { label: 'Learning Attempts', value: totalAttempts, icon: Activity, color: '#10B981' },
    { label: 'Average Score', value: `${reportMetrics.averageScore || 0}%`, icon: TrendingUp, color: '#F59E0B' },
    { label: 'Pass Rate', value: `${reportMetrics.passRate || 0}%`, icon: Target, color: '#8B5CF6' },
    { label: 'Published Questions', value: reportMetrics.publishedQuestions || 0, icon: BookOpen, color: '#0EA5E9' },
    { label: 'Published Exams', value: reportMetrics.publishedExaminations || 0, icon: ClipboardList, color: '#EC4899' },
    { label: 'Pending Applications', value: reportMetrics.pendingApplications || 0, icon: Clock, color: '#D97706' },
    { label: 'Active Teachers', value: reportMetrics.teachers || 0, icon: ShieldCheck, color: '#059669' },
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          {dataUpdatedAt > 0 && (
            <span className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
              Last updated {new Date(dataUpdatedAt).toLocaleTimeString('en-GB')}
            </span>
          )}
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw size={15} aria-hidden="true" />
            {isFetching ? 'Refreshing…' : 'Refresh Data'}
          </Button>
        </div>
      </div>

      <section aria-labelledby="reports-metrics-heading">
        <SectionHeading
          id="reports-metrics-heading"
          title="Key Metrics"
          subtitle="Live snapshot from completed server-side learning records."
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
            Distribution of practice, challenge, examination, and topic-mock attempts.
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
                  const isExam = attempt.mode === 'exam';
                  return (
                    <tr key={attempt.id} style={{ borderTop: '1px solid var(--color-border)' }}>
                      <td style={{ padding: 'var(--space-2)', fontWeight: 600 }}>
                        {attempt.studentName || 'Unknown student'}
                      </td>
                      <td style={{ padding: 'var(--space-2)' }}>
                        <Badge variant="neutral">
                          {ATTEMPT_MODE_LABELS[attempt.mode] || attempt.mode || 'Attempt'}
                        </Badge>
                      </td>
                      <td style={{ padding: 'var(--space-2)' }}>
                        {attempt.subjectName || '—'}
                      </td>
                      <td style={{ padding: 'var(--space-2)' }}>
                        {attempt.scoredMarks} / {attempt.totalMarks} ({attempt.scorePercent ?? 0}%)
                      </td>
                      <td style={{ padding: 'var(--space-2)' }}>
                        {isExam ? (
                          <Badge variant={attempt.passed ? 'secondary' : 'danger'}>
                            {attempt.passed ? 'Passed' : 'Not Passed'}
                          </Badge>
                        ) : (
                          <Badge variant={attempt.passed ? 'secondary' : 'warning'}>
                            {attempt.passed ? 'Good' : 'Needs Practice'}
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
            <strong>Server-side analytics.</strong>{' '}
            <span className="text-secondary">
              These reports aggregate completed attempts from the database
              {data.attemptsAnalyzed ? ` (${data.attemptsAnalyzed} analyzed)` : ''}.
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
}
