import RoleAccountCard from '../../components/auth/RoleAccountCard';
import Card from '../../components/ui/Card';
import { ROLE_LABELS, USER_ROLES } from '../../data/demoUsers';
import { useAuth } from '../../hooks/useAuth';

export default function AdminPortalEntry() {
  const { currentUser, users } = useAuth();

  const roleCounts = [
    USER_ROLES.STUDENT,
    USER_ROLES.PARENT,
    USER_ROLES.TEACHER,
    USER_ROLES.ADMIN,
  ].map((role) => ({
    role,
    label: ROLE_LABELS[role],
    count: users.filter((u) => u.role === role).length,
  }));

  return (
    <RoleAccountCard
      badgeVariant="neutral"
      heading={`Administrator Portal — ${currentUser?.name}`}
      subheading="Manage platform users across all four roles, oversee Primary 1–5 classes, subjects, topics, and question bank items."
      highlights={[
        'User, Student, Parent & Teacher Management',
        'Class, Subject & Topic Catalog Control',
        'Question Bank & Examination Oversight',
        'Platform Statistics & LocalStorage Demo Reset',
      ]}
      nextPhaseNote="Full Administrator management tables, curriculum CRUD, and platform statistics charts will be built in Phase 11."
      extraContent={
        <Card>
          <h2 style={{ fontSize: 'var(--text-lg)' }}>LocalStorage User Directory Counts</h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: 'var(--space-3)',
              marginTop: 'var(--space-3)',
            }}
          >
            {roleCounts.map((item) => (
              <div
                key={item.role}
                style={{
                  padding: 'var(--space-3)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-bg)',
                }}
              >
                <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--color-primary)' }}>
                  {item.count}
                </div>
                <div className="text-secondary" style={{ fontSize: 'var(--text-xs)', fontWeight: 700 }}>
                  {item.label} Accounts
                </div>
              </div>
            ))}
          </div>
        </Card>
      }
    />
  );
}
