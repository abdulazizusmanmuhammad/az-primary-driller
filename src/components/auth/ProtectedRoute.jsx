import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Clock, ShieldAlert, XCircle } from 'lucide-react';
import Button from '../ui/Button';
import Card from '../ui/Card';
import { ROLE_HOME_ROUTES, ROLE_LABELS, ROLE_LOGIN_ROUTES, TEACHER_APPLICATION_STATUS, USER_ROLES } from '../../data/demoUsers';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/routes';

/**
 * Guards a role-scoped route.
 *
 * Rules:
 * - Unauthenticated → redirect to the role-appropriate login page (or /login as fallback).
 * - Wrong role → show mismatch screen (no auto role-switch to prevent privilege escalation).
 * - Teacher with pending/rejected status → show status screen, block dashboard access.
 */
export default function ProtectedRoute({ allowedRoles }) {
  const { currentUser, authLoading } = useAuth();
  const location = useLocation();

  if (authLoading) {
    return (
      <main style={{ paddingBlock: 'var(--space-12)' }}>
        <div className="container" style={{ maxWidth: '480px', textAlign: 'center' }}>
          <p className="text-secondary">Checking your session…</p>
        </div>
      </main>
    );
  }

  // ── Not logged in ──────────────────────────────────────────────────────────
  if (!currentUser) {
    const targetRole = allowedRoles?.[0];
    const loginRoute = (targetRole && ROLE_LOGIN_ROUTES[targetRole]) || ROUTES.LOGIN;
    return <Navigate to={loginRoute} replace state={{ from: location.pathname }} />;
  }

  // ── Wrong role ─────────────────────────────────────────────────────────────
  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    const userHome = ROLE_HOME_ROUTES[currentUser.role] || ROUTES.HOME;
    const requestedRole = allowedRoles[0];

    return (
      <main style={{ paddingBlock: 'var(--space-12)' }}>
        <div className="container" style={{ maxWidth: '580px' }}>
          <Card variant="elevated" style={{ textAlign: 'center' }}>
            <div style={{ display: 'inline-flex', marginBottom: 'var(--space-3)' }}>
              <ShieldAlert size={40} color="var(--color-warning)" aria-hidden="true" />
            </div>
            <h1>Access Restricted</h1>
            <p className="text-secondary">
              You are signed in as <strong>{currentUser.name}</strong> (
              {ROLE_LABELS[currentUser.role]}). This area is only for{' '}
              <strong>{ROLE_LABELS[requestedRole]}</strong> accounts.
            </p>
            <Button to={userHome} variant="primary">
              Go to My {ROLE_LABELS[currentUser.role]} Portal
            </Button>
          </Card>
        </div>
      </main>
    );
  }

  // ── Teacher approval gate ─────────────────────────────────────────────────
  if (currentUser.role === USER_ROLES.TEACHER) {
    const status = currentUser.approvalStatus;

    if (status === TEACHER_APPLICATION_STATUS.PENDING) {
      return (
        <main style={{ paddingBlock: 'var(--space-12)' }}>
          <div className="container" style={{ maxWidth: '600px' }}>
            <Card variant="elevated" style={{ textAlign: 'center' }}>
              <div style={{ display: 'inline-flex', marginBottom: 'var(--space-3)' }}>
                <Clock size={40} color="var(--color-warning)" aria-hidden="true" />
              </div>
              <h1>Application Under Review</h1>
              <p className="text-secondary">
                Your application is awaiting administrator approval. You will be able to access the
                Teacher Dashboard once an administrator reviews your application.
              </p>
              <p className="text-secondary" style={{ fontSize: 'var(--text-sm)' }}>
                Please check back later or contact{' '}
                <a href="mailto:abdulazizusmanaum01@gmail.com">abdulazizusmanaum01@gmail.com</a> if
                you have not received a decision within 48 hours.
              </p>
              <Button to={ROUTES.HOME} variant="outline">
                Return to Home
              </Button>
            </Card>
          </div>
        </main>
      );
    }

    if (status === TEACHER_APPLICATION_STATUS.REJECTED) {
      return (
        <main style={{ paddingBlock: 'var(--space-12)' }}>
          <div className="container" style={{ maxWidth: '600px' }}>
            <Card variant="elevated" style={{ textAlign: 'center' }}>
              <div style={{ display: 'inline-flex', marginBottom: 'var(--space-3)' }}>
                <XCircle size={40} color="var(--color-danger)" aria-hidden="true" />
              </div>
              <h1>Application Not Approved</h1>
              <p className="text-secondary">
                Your teacher application was not approved. Please contact support for more
                information.
              </p>
              <a
                href="mailto:abdulazizusmanaum01@gmail.com"
                style={{ display: 'inline-block', marginTop: 'var(--space-3)', fontWeight: 700, color: 'var(--color-primary)' }}
              >
                abdulazizusmanaum01@gmail.com
              </a>
              <div style={{ marginTop: 'var(--space-4)' }}>
                <Button to={ROUTES.HOME} variant="outline">
                  Return to Home
                </Button>
              </div>
            </Card>
          </div>
        </main>
      );
    }

    // status === 'approved' OR no status (legacy demo teacher) → allow through
  }

  return <Outlet />;
}
