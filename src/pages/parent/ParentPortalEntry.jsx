import RoleAccountCard from '../../components/auth/RoleAccountCard';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import { useAuth } from '../../hooks/useAuth';

export default function ParentPortalEntry() {
  const { currentUser, users } = useAuth();
  const linkedChildren = users.filter((u) => currentUser?.linkedStudentIds?.includes(u.id));

  return (
    <RoleAccountCard
      badgeVariant="secondary"
      heading={`Parent Portal — ${currentUser?.name}`}
      subheading="Monitor linked children's daily learning consistency, subject accuracy, and examination history."
      highlights={[
        'Linked Children Overview',
        'Subject Performance & Trends Charts',
        'Detailed Examination History',
        'Downloadable / Printable Progress Reports',
      ]}
      nextPhaseNote="Full Parent Dashboard charts, child performance drilldowns, and progress reports will be built in Phase 9."
      extraContent={
        <Card>
          <h2 style={{ fontSize: 'var(--text-lg)' }}>
            Linked Children ({linkedChildren.length})
          </h2>
          {linkedChildren.length === 0 ? (
            <p className="text-secondary" style={{ marginBottom: 0, fontSize: 'var(--text-sm)' }}>
              No linked pupil accounts assigned yet in LocalStorage.
            </p>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 'var(--space-3)',
                marginTop: 'var(--space-3)',
              }}
            >
              {linkedChildren.map((child) => (
                <div
                  key={child.id}
                  style={{
                    padding: 'var(--space-3)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'var(--color-bg)',
                  }}
                >
                  <div style={{ fontWeight: 700 }}>{child.name}</div>
                  <div style={{ marginTop: 'var(--space-1)' }}>
                    <Badge variant="primary">{child.className || 'Primary Class'}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      }
    />
  );
}
