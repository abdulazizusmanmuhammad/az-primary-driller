/**
 * Legacy /login route — redirects visitors to the correct role-specific login page.
 * Kept so old links and browser bookmarks don't 404.
 */
import { Link } from 'react-router-dom';
import { BookOpen, GraduationCap, Shield, Users } from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { ROUTES } from '../../utils/routes';
import './PublicPages.css';

const PORTALS = [
  {
    title: 'Student Portal',
    description: 'Primary 1–5 pupils — practise, earn badges, and track your progress.',
    icon: GraduationCap,
    color: 'var(--color-accent-text)',
    bg: 'var(--color-accent-soft)',
    to: ROUTES.STUDENT_LOGIN,
    variant: 'accent',
  },
  {
    title: 'Teacher Portal',
    description: 'Approved teachers — manage classes, assignments, and student results.',
    icon: BookOpen,
    color: 'var(--color-primary)',
    bg: 'var(--color-primary-soft)',
    to: ROUTES.TEACHER_LOGIN,
    variant: 'primary',
  },
  {
    title: 'Parent Portal',
    description: "Parents and guardians — monitor your children's progress and results.",
    icon: Users,
    color: 'var(--color-secondary)',
    bg: 'var(--color-secondary-soft)',
    to: ROUTES.PARENT_LOGIN,
    variant: 'secondary',
  },
  {
    title: 'Administrator Console',
    description: 'Platform administrators — manage users, review applications, and oversee the platform.',
    icon: Shield,
    color: 'var(--color-text)',
    bg: 'var(--color-surface-muted)',
    to: ROUTES.ADMIN_LOGIN,
    variant: 'neutral',
  },
];

export default function LoginPage() {
  return (
    <section className="page-banner" style={{ minHeight: '70vh', display: 'flex', alignItems: 'center' }}>
      <div className="container" style={{ maxWidth: '800px', marginInline: 'auto', paddingBlock: 'var(--space-12)' }}>
        <div style={{ textAlign: 'center', marginBottom: 'var(--space-8)' }}>
          <Badge variant="primary">Sign In</Badge>
          <h1 className="page-banner__title" style={{ marginTop: 'var(--space-3)' }}>
            Choose Your Portal
          </h1>
          <p className="page-banner__subtitle">
            AZ Primary Drill has separate login pages for each role. Select yours below.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 'var(--space-5)' }}>
          {PORTALS.map((portal) => {
            const Icon = portal.icon;
            return (
              <Card key={portal.title} variant="elevated" interactive as={Link} to={portal.to}
                style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', textDecoration: 'none', color: 'inherit' }}>
                <div style={{ width: 56, height: 56, borderRadius: 'var(--radius-xl)', backgroundColor: portal.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon size={28} color={portal.color} aria-hidden="true" />
                </div>
                <div>
                  <h2 style={{ fontSize: 'var(--text-xl)', marginBottom: 'var(--space-1)' }}>{portal.title}</h2>
                  <p className="text-secondary" style={{ fontSize: 'var(--text-sm)', marginBottom: 0 }}>{portal.description}</p>
                </div>
                <Button variant={portal.variant} size="sm" style={{ alignSelf: 'flex-start', marginTop: 'auto' }} tabIndex={-1}>
                  Go to {portal.title.split(' ')[0]} Login →
                </Button>
              </Card>
            );
          })}
        </div>

        <p style={{ textAlign: 'center', marginTop: 'var(--space-6)', fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>
          New student?{' '}
          <Link to={ROUTES.REGISTER} style={{ fontWeight: 700, color: 'var(--color-primary)' }}>Create a free account</Link>
          {' · '}
          Applying as a teacher?{' '}
          <Link to={ROUTES.TEACHER_REGISTER} style={{ fontWeight: 700, color: 'var(--color-primary)' }}>Teacher application</Link>
        </p>
      </div>
    </section>
  );
}
