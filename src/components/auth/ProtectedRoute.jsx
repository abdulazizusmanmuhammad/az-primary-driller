import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldAlert } from 'lucide-react';
import Button from '../ui/Button';
import Card from '../ui/Card';
import { ROLE_HOME_ROUTES, ROLE_LABELS } from '../../data/demoUsers';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/routes';

/**
 * Protects role-scoped routes and offers clean redirection or demo role switching on mismatch.
 */
export default function ProtectedRoute({ allowedRoles }) {
  const { currentUser, loginAsDemoRole } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (!currentUser) {
    return <Navigate to={ROUTES.LOGIN} replace state={{ from: location.pathname }} />;
  }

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
            <h1>Role Portal Mismatch</h1>
            <p className="text-secondary">
              You are currently signed in as <strong>{currentUser.name}</strong> (
              {ROLE_LABELS[currentUser.role]}), which does not match this{' '}
              <strong>{ROLE_LABELS[requestedRole]}</strong> workspace.
            </p>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: 'var(--space-3)',
              }}
            >
              <Button to={userHome} variant="primary">
                Go to {ROLE_LABELS[currentUser.role]} Portal
                <ArrowRight size={16} aria-hidden="true" />
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  const res = loginAsDemoRole(requestedRole);
                  if (res.ok) navigate(res.redirectTo, { replace: true });
                }}
              >
                Switch to {ROLE_LABELS[requestedRole]} Demo
              </Button>
            </div>
          </Card>
        </div>
      </main>
    );
  }

  return <Outlet />;
}
