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
  BookOpen,
  ClipboardList,
  Clock,
  RefreshCw,
  Shield,
  Users,
} from 'lucide-react';
import { api } from '../../api/client';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import StateDisplay from '../../components/ui/StateDisplay';
import { ROLE_LABELS, USER_ROLES } from '../../data/roles';
import { ROUTES } from '../../utils/routes';
import '../public/PublicPages.css';

const COLORS = ['#2563EB', '#10B981', '#FACC15', '#8B5CF6', '#0EA5E9', '#EC4899'];

export default function AdminOverviewPage() {
  const { data, isLoading, isError, error, refetch, isFetching, dataUpdatedAt } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => api.get('/api/admin/overview'),
    refetchInterval: 60000,
    staleTime: 15000,
  });

  if (isLoading) {
    return <StateDisplay type="loading" title="Loading overview" message="Fetching platform metrics…" />;
  }

  if (isError || !data) {
    return (
      <StateDisplay
        type="error"
        title="Could not load overview"
        message={error?.message || 'Please try again.'}
        actionLabel="Retry"
        onAction={() => refetch()}
      />
    );
  }

  const stats = data.stats || {};
  const roleCounts = (data.roleDistribution || []).map((entry) => ({
    role: entry.role,
    label: ROLE_LABELS[entry.role] || entry.role,
    count: entry.count,
  }));
  const pendingCount = stats.pendingTeachers || 0;
  const subjectCounts = data.subjectQuestionCounts || [];
  const rolePieData = roleCounts
    .filter((entry) => entry.count > 0)
    .map((entry) => ({ name: entry.label, value: entry.count }));

  const metrics = [
    { label: 'Total Students', value: stats.students || 0, icon: Users, color: '#2563EB' },
    { label: 'Total Parents', value: stats.parents || 0, icon: Users, color: '#10B981' },
    { label: 'Total Teachers', value: stats.teachers || 0, icon: Users, color: '#0EA5E9' },
    { label: 'Total Administrators', value: stats.admins || 0, icon: Shield, color: '#8B5CF6' },
    { label: 'Pending Applications', value: pendingCount, icon: Clock, color: '#F59E0B' },
    { label: 'Published Questions', value: stats.publishedQuestions || 0, icon: BookOpen, color: '#10B981' },
    { label: 'Published Exams', value: stats.publishedExaminations || 0, icon: ClipboardList, color: '#2563EB' },
    { label: 'Total Subjects', value: stats.subjects || 0, icon: BookOpen, color: '#EC4899' },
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
          <h1 style={{ marginTop: 'var(--space-3)' }}>Platform Overview</h1>
          <p className="text-secondary" style={{ maxWidth: '64ch' }}>
            Monitor users, teacher applications, question bank, examinations, and platform activity.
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
            {isFetching ? 'Refreshing…' : 'Refresh'}
          </Button>
        </div>
      </div>

      {pendingCount > 0 && (
        <Alert variant="warning" title={`${pendingCount} teacher application${pendingCount === 1 ? '' : 's'} awaiting review`}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--space-3)' }}>
            <span>New applications are shown on the Teacher Applications page.</span>
            <Button to={ROUTES.ADMIN_TEACHERS} variant="primary" size="sm">
              Review applications
            </Button>
          </div>
        </Alert>
      )}

      <section aria-labelledby="admin-metrics-heading">
        <h2 id="admin-metrics-heading" style={{ fontSize: 'var(--text-lg)', marginBottom: 'var(--space-3)' }}>
          Key Metrics
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--space-4)' }}>
          {metrics.map((metric) => (
            <Card key={metric.label} variant="elevated" style={{ padding: 'var(--space-5)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div className="text-secondary" style={{ fontSize: 'var(--text-xs)', fontWeight: 700, textTransform: 'uppercase' }}>{metric.label}</div>
                  <div style={{ fontSize: 'var(--text-3xl)', fontWeight: 800, color: 'var(--color-text)' }}>{metric.value}</div>
                </div>
                <div style={{ width: 44, height: 44, borderRadius: 'var(--radius-lg)', backgroundColor: 'var(--color-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: metric.color }}>
                  <metric.icon size={20} aria-hidden="true" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section aria-labelledby="admin-charts-heading" style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 'var(--space-6)' }}>
        <h2 id="admin-charts-heading" style={{ fontSize: 'var(--text-lg)', marginBottom: 'var(--space-3)' }}>
          Platform Analytics
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 'var(--space-6)' }}>
          <Card variant="elevated" style={{ minHeight: 300 }}>
            <div style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-4)' }}>
              Published Questions by Subject
            </div>
            {subjectCounts.length === 0 ? (
              <StateDisplay
                type="empty"
                title="No subjects yet"
                message="Create subjects and questions to populate this chart."
              />
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={subjectCounts}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#2563EB" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </Card>

          <Card variant="elevated" style={{ minHeight: 300 }}>
            <div style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-4)' }}>
              User Distribution by Role
            </div>
            {rolePieData.length === 0 ? (
              <StateDisplay
                type="empty"
                title="No users yet"
                message="Registered users will populate this chart."
              />
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={rolePieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    fill="#8884d8"
                    labelLine={false}
                  >
                    {rolePieData.map((entry, index) => (
                      <Cell key={`cell-${entry.name}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </Card>
        </div>
      </section>

      <section aria-labelledby="admin-actions-heading">
        <h2 id="admin-actions-heading" style={{ fontSize: 'var(--text-lg)', marginBottom: 'var(--space-3)' }}>
          Quick Actions
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-4)' }}>
          <Button to={ROUTES.ADMIN_USERS} variant="primary" size="sm" fullWidth>
            <Users size={16} aria-hidden="true" />
            Manage Users
          </Button>
          <Button to={ROUTES.ADMIN_TEACHERS} variant="outline" size="sm" fullWidth>
            <Shield size={16} aria-hidden="true" />
            Teacher Applications
          </Button>
          <Button to={ROUTES.ADMIN_QUESTIONS} variant="outline" size="sm" fullWidth>
            <BookOpen size={16} aria-hidden="true" />
            Question Bank
          </Button>
          <Button to={ROUTES.ADMIN_EXAMINATIONS} variant="outline" size="sm" fullWidth>
            <ClipboardList size={16} aria-hidden="true" />
            Examinations
          </Button>
          <Button to={ROUTES.ADMIN_REPORTS} variant="outline" size="sm" fullWidth>
            <Activity size={16} aria-hidden="true" />
            Reports &amp; Analytics
          </Button>
        </div>
      </section>
    </div>
  );
}
