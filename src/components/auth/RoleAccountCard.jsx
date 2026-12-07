import { CheckCircle2, Mail, ShieldCheck, UserCheck } from 'lucide-react';
import Alert from '../ui/Alert';
import Badge from '../ui/Badge';
import Card from '../ui/Card';
import { ROLE_LABELS } from '../../data/demoUsers';
import { useAuth } from '../../hooks/useAuth';

/**
 * Shared profile & phase-readiness summary used by Phase 3 role entry workspaces.
 */
export default function RoleAccountCard({
  badgeVariant = 'primary',
  heading,
  subheading,
  highlights = [],
  nextPhaseNote,
  extraContent,
}) {
  const { currentUser } = useAuth();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <Card variant={currentUser?.role === 'student' ? 'playful' : 'elevated'}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--space-3)',
          }}
        >
          <Badge variant={badgeVariant}>{ROLE_LABELS[currentUser?.role]} Account Active</Badge>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 'var(--space-1)',
              fontSize: 'var(--text-xs)',
              fontWeight: 700,
              color: 'var(--color-secondary-hover)',
            }}
          >
            <UserCheck size={15} aria-hidden="true" />
            {currentUser?.isDemo ? 'Pre-Seeded Demo User' : 'Registered Local User'}
          </span>
        </div>

        <h1 style={{ marginTop: 'var(--space-3)' }}>{heading}</h1>
        <p className="text-secondary" style={{ maxWidth: '64ch', marginBottom: 'var(--space-4)' }}>
          {subheading}
        </p>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'var(--space-4)',
            padding: 'var(--space-3) var(--space-4)',
            backgroundColor: 'var(--color-bg)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md)',
            fontSize: 'var(--text-sm)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <Mail size={15} color="var(--color-primary)" aria-hidden="true" />
            <strong>Email:</strong> {currentUser?.email}
          </span>
          {currentUser?.className && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}>
              <ShieldCheck size={15} color="var(--color-secondary)" aria-hidden="true" />
              <strong>Class:</strong> {currentUser.className}
            </span>
          )}
        </div>
      </Card>

      {extraContent}

      <Card>
        <h2 style={{ fontSize: 'var(--text-lg)' }}>Capabilities Planned for This Portal</h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 'var(--space-3)',
            marginTop: 'var(--space-3)',
          }}
        >
          {highlights.map((item) => (
            <div
              key={item}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 'var(--space-2)',
                padding: 'var(--space-3)',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--color-bg)',
                border: '1px solid var(--color-border)',
                fontSize: 'var(--text-sm)',
                fontWeight: 600,
              }}
            >
              <CheckCircle2 size={16} color="var(--color-secondary)" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </Card>

      <Alert variant="info" title="Phase 3 Role Navigation Verified">
        {nextPhaseNote}
      </Alert>
    </div>
  );
}
