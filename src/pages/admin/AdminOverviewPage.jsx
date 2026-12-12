import { useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts';
import { ClipboardList, Users, Shield, BookOpen, Activity, Clock } from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import SectionHeading from '../../components/ui/SectionHeading';
import { ROLE_LABELS, TEACHER_APPLICATION_STATUS, USER_ROLES } from '../../data/demoUsers';
import { SUBJECT_CATALOG } from '../../data/curriculumPreview';
import { useAuth } from '../../hooks/useAuth';
import { useQuestions } from '../../hooks/useQuestions';
import { useExaminations } from '../../hooks/useExaminations';
import { ROUTES } from '../../utils/routes';
import '../public/PublicPages.css';

const COLORS = ['#2563EB', '#10B981', '#FACC15', '#8B5CF6', '#0EA5E9', '#EC4899'];

export default function AdminOverviewPage() {
  const { users, teacherApplications, refreshFromStorage } = useAuth();
  const { questions } = useQuestions();
  const { examinations } = useExaminations();

  useEffect(() => {
    refreshFromStorage();
    const interval = window.setInterval(() => refreshFromStorage(), 15000);
    function handleFocus() {
      refreshFromStorage();
    }
    window.addEventListener('focus', handleFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, [refreshFromStorage]);

  const roleCounts = [USER_ROLES.STUDENT, USER_ROLES.PARENT, USER_ROLES.TEACHER, USER_ROLES.ADMIN].map(
    (role) => ({ role, label: ROLE_LABELS[role], count: users.filter((u) => u.role === role).length })
  );

  const pendingCount = teacherApplications.filter(
    (a) => a.status === TEACHER_APPLICATION_STATUS.PENDING
  ).length;
  const publishedQuestionCount = questions.filter((q) => q.isPublished).length;
  const publishedExamCount = examinations.filter((e) => e.isPublished).length;

  const subjectCounts = SUBJECT_CATALOG.map((subj) => ({
    name: subj.name,
    value: questions.filter((q) => q.subjectId === subj.id && q.isPublished).length,
  }));

  const rolePieData = roleCounts.map((r) => ({ name: r.label, value: r.count }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <div>
        <Badge variant="neutral">Administrator Console</Badge>
        <h1 style={{ marginTop: 'var(--space-3)' }}>Platform Overview</h1>
        <p className="text-secondary" style={{ maxWidth: '64ch' }}>
          Monitor users, teacher applications, question bank, examinations, and platform activity.
        </p>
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
          {[
            { label: 'Total Students', value: roleCounts.find((r) => r.role === USER_ROLES.STUDENT)?.count, icon: Users, color: '#2563EB' },
            { label: 'Total Parents', value: roleCounts.find((r) => r.role === USER_ROLES.PARENT)?.count, icon: Users, color: '#10B981' },
            { label: 'Total Teachers', value: roleCounts.find((r) => r.role === USER_ROLES.TEACHER)?.count, icon: Users, color: '#0EA5E9' },
            { label: 'Total Administrators', value: roleCounts.find((r) => r.role === USER_ROLES.ADMIN)?.count, icon: Shield, color: '#8B5CF6' },
            { label: 'Pending Applications', value: pendingCount, icon: Clock, color: '#F59E0B' },
            { label: 'Published Questions', value: publishedQuestionCount, icon: BookOpen, color: '#10B981' },
            { label: 'Published Exams', value: publishedExamCount, icon: ClipboardList, color: '#2563EB' },
            { label: 'Total Subjects', value: SUBJECT_CATALOG.length, icon: BookOpen, color: '#EC4899' },
          ].map((metric) => (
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
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={subjectCounts}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          <Card variant="elevated" style={{ minHeight: 300 }}>
            <div style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-4)' }}>
              User Distribution by Role
            </div>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={rolePieData.filter((d) => d.value > 0)}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  fill="#8884d8"
                  labelLine={false}
                >
                  {rolePieData.filter((d) => d.value > 0).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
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
            Reports & Analytics
          </Button>
        </div>
      </section>
    </div>
  );
}