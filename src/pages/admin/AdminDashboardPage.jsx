import { Link } from 'react-router-dom';
import { ClipboardList, Users } from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import { ROLE_LABELS, TEACHER_APPLICATION_STATUS, USER_ROLES } from '../../data/demoUsers';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/routes';

export default function AdminDashboardPage() {
  const { currentUser, users, teacherApplications } = useAuth();

  const roleCounts = [USER_ROLES.STUDENT, USER_ROLES.PARENT, USER_ROLES.TEACHER, USER_ROLES.ADMIN].map(
    (role) => ({ role, label: ROLE_LABELS[role], count: users.filter((u) => u.role === role).length })
  );

  const pendingCount = teacherApplications.filter(
    (a) => a.status === TEACHER_APPLICATION_STATUS.PENDING
  ).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <div>
        <Badge variant="neutral">Administrator Console</Badge>
        <h1 style={{ marginTop: 'var(--space-3)' }}>Welcome, {currentUser?.name}</h1>
        <p className="text-secondary" style={{ maxWidth: '64ch' }}>
          Manage users, review teacher applications, and oversee platform data from this console.
        </p>
      </div>

      {/* Quick Stats */}
      <section aria-labelledby="admin-stats-heading">
        <h2 id="admin-stats-heading" style={{ fontSize: 'var(--text-lg)', marginBottom: 'var(--space-3)' }}>
          User Directory
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 'var(--space-3)' }}>
          {roleCounts.map((item) => (
            <Card key={item.role}>
              <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--color-primary)' }}>
                {item.count}
              </div>
              <div className="text-secondary" style={{ fontSize: 'var(--text-xs)', fontWeight: 700 }}>
                {item.label} Accounts
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Teacher Applications shortcut */}
      <section aria-labelledby="admin-apps-heading">
        <h2 id="admin-apps-heading" style={{ fontSize: 'var(--text-lg)', marginBottom: 'var(--space-3)' }}>
          Teacher Applications
        </h2>
        <Card variant="elevated" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-4)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-lg)', backgroundColor: pendingCount > 0 ? 'var(--color-warning-soft)' : 'var(--color-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ClipboardList size={24} color={pendingCount > 0 ? 'var(--color-warning)' : 'var(--color-text-secondary)'} aria-hidden="true" />
            </div>
            <div>
              <div style={{ fontWeight: 700 }}>
                {pendingCount > 0
                  ? `${pendingCount} application${pendingCount !== 1 ? 's' : ''} awaiting review`
                  : 'No pending applications'}
              </div>
              <div className="text-secondary" style={{ fontSize: 'var(--text-sm)' }}>
                {teacherApplications.length} total application{teacherApplications.length !== 1 ? 's' : ''} received
              </div>
            </div>
          </div>
          <Link
            to={ROUTES.ADMIN_APPLICATIONS}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)', padding: 'var(--space-2) var(--space-4)', backgroundColor: 'var(--color-primary)', color: '#fff', borderRadius: 'var(--radius-md)', fontWeight: 700, fontSize: 'var(--text-sm)', textDecoration: 'none' }}
          >
            <ClipboardList size={16} aria-hidden="true" />
            Manage Applications
          </Link>
        </Card>
      </section>

      {/* Users listing */}
      <section aria-labelledby="admin-users-heading">
        <h2 id="admin-users-heading" style={{ fontSize: 'var(--text-lg)', marginBottom: 'var(--space-3)' }}>
          Registered Users
        </h2>
        <Card>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-sm)' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--color-border)' }}>
                  {['Name', 'Email', 'Role', 'Status'].map((h) => (
                    <th key={h} style={{ textAlign: 'left', padding: 'var(--space-2) var(--space-3)', fontWeight: 700, color: 'var(--color-text-secondary)', fontSize: 'var(--text-xs)', textTransform: 'uppercase' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: 'var(--space-2) var(--space-3)', fontWeight: 600 }}>{user.name}</td>
                    <td style={{ padding: 'var(--space-2) var(--space-3)', color: 'var(--color-text-secondary)' }}>{user.email}</td>
                    <td style={{ padding: 'var(--space-2) var(--space-3)' }}>
                      <Badge variant={user.role === USER_ROLES.ADMIN ? 'neutral' : user.role === USER_ROLES.TEACHER ? 'primary' : user.role === USER_ROLES.STUDENT ? 'accent' : 'secondary'}>
                        {ROLE_LABELS[user.role]}
                      </Badge>
                    </td>
                    <td style={{ padding: 'var(--space-2) var(--space-3)' }}>
                      {user.role === USER_ROLES.TEACHER ? (
                        <Badge variant={user.approvalStatus === TEACHER_APPLICATION_STATUS.APPROVED ? 'secondary' : user.approvalStatus === TEACHER_APPLICATION_STATUS.REJECTED ? 'neutral' : 'neutral'}>
                          {user.approvalStatus || 'approved'}
                        </Badge>
                      ) : (
                        <Badge variant="secondary">Active</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </section>
    </div>
  );
}
