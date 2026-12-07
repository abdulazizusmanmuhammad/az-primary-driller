import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  GraduationCap,
  LogIn,
  RotateCcw,
  Shield,
  Users,
} from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { ROLE_HOME_ROUTES, ROLE_LABELS, USER_ROLES } from '../../data/demoUsers';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/routes';
import './PublicPages.css';
import './AuthPages.css';

const DEMO_CARDS = [
  {
    role: USER_ROLES.STUDENT,
    title: 'Student Portal (Playful UI)',
    person: 'Tunde Adeyemi · Primary 4',
    email: 'student@azprimary.demo',
    badgeVariant: 'accent',
    icon: GraduationCap,
  },
  {
    role: USER_ROLES.PARENT,
    title: 'Parent Portal',
    person: 'Mrs. Ngozi Adeyemi · Linked Parent',
    email: 'parent@azprimary.demo',
    badgeVariant: 'secondary',
    icon: Users,
  },
  {
    role: USER_ROLES.TEACHER,
    title: 'Teacher Portal',
    person: 'Mr. Ibrahim Danjuma · P3–P5 Maths',
    email: 'teacher@azprimary.demo',
    badgeVariant: 'primary',
    icon: BookOpen,
  },
  {
    role: USER_ROLES.ADMIN,
    title: 'Administrator Portal',
    person: 'Dr. Funke Okafor · Platform Lead',
    email: 'admin@azprimary.demo',
    badgeVariant: 'neutral',
    icon: Shield,
  },
];

function validateLogin(values) {
  const errors = {};
  if (!values.email.trim()) {
    errors.email = 'Please enter your email address.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!values.password) {
    errors.password = 'Please enter your password.';
  } else if (values.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }
  return errors;
}

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, login, loginAsDemoRole, resetDemoData } = useAuth();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState('');
  const [resetMessage, setResetMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const fromPath = location.state?.from;

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (authError) setAuthError('');
  }

  function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validateLogin(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const result = login(form);
    if (!result.ok) {
      setAuthError(result.error);
      return;
    }

    navigate(fromPath || result.redirectTo, { replace: true });
  }

  function handleDemoLogin(role) {
    const result = loginAsDemoRole(role);
    if (!result.ok) {
      setAuthError(result.error);
      return;
    }
    navigate(result.redirectTo, { replace: true });
  }

  function handleResetDemo() {
    resetDemoData();
    setAuthError('');
    setResetMessage('Demo accounts and browser storage have been restored to default seed data.');
  }

  return (
    <section className="auth-page" aria-labelledby="login-heading">
      <div className="container auth-grid">
        <Card variant="elevated">
          <div className="auth-card__header">
            <Badge variant="primary">Sign In</Badge>
            <h1 id="login-heading" className="auth-card__title">
              Welcome Back to AZ Primary Drill
            </h1>
            <p className="text-secondary" style={{ marginBottom: 0, fontSize: 'var(--text-sm)' }}>
              Sign in with your browser prototype account or pick any demo role on the right to
              explore immediately.
            </p>
          </div>

          {currentUser && (
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <Alert variant="info" title={`Signed in as ${currentUser.name}`}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', alignItems: 'center', marginTop: 'var(--space-2)' }}>
                  <span>Role: {ROLE_LABELS[currentUser.role]}</span>
                  <Button to={ROLE_HOME_ROUTES[currentUser.role]} variant="primary" size="sm">
                    Open {ROLE_LABELS[currentUser.role]} Portal
                  </Button>
                </div>
              </Alert>
            </div>
          )}

          {authError && (
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <Alert variant="error" title="Sign-in Failed">
                {authError}
              </Alert>
            </div>
          )}

          {resetMessage && (
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <Alert variant="success" title="Demo Data Reset">
                {resetMessage}
              </Alert>
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label className="form-label" htmlFor="login-email">
                Email Address
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                className={`form-input ${errors.email ? 'form-input--error' : ''}`.trim()}
                placeholder="e.g., student@azprimary.demo"
                value={form.email}
                onChange={handleChange}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'login-email-error' : undefined}
              />
              {errors.email && (
                <span id="login-email-error" className="form-error">
                  {errors.email}
                </span>
              )}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="login-password">
                Password
              </label>
              <div className="auth-password-wrap">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className={`form-input ${errors.password ? 'form-input--error' : ''}`.trim()}
                  placeholder="Enter password (demo123)"
                  value={form.password}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'login-password-error' : undefined}
                />
                <button
                  type="button"
                  className="auth-password-toggle"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                </button>
              </div>
              {errors.password && (
                <span id="login-password-error" className="form-error">
                  {errors.password}
                </span>
              )}
            </div>

            <Button type="submit" variant="primary" size="lg" fullWidth>
              <LogIn size={18} aria-hidden="true" />
              Sign In
            </Button>
          </form>

          <div className="auth-switch-link">
            <span>New to AZ Primary Drill?</span>
            <Link to={ROUTES.REGISTER} style={{ fontWeight: 700 }}>
              Create a free demo account →
            </Link>
          </div>
        </Card>

        <Card className="demo-panel">
          <div>
            <Badge variant="accent">Instant Demo Access</Badge>
            <h2 style={{ fontSize: 'var(--text-xl)', marginTop: 'var(--space-3)' }}>
              Explore All 4 Roles in One Click
            </h2>
            <p className="text-secondary" style={{ fontSize: 'var(--text-sm)', marginBottom: 0 }}>
              All demo accounts use password <code>demo123</code> and store prototype state strictly
              in your browser&apos;s LocalStorage.
            </p>
          </div>

          <div className="demo-roles-list">
            {DEMO_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.role} className="demo-role-card">
                  <div className="demo-role-card__top">
                    <div>
                      <Badge variant={card.badgeVariant}>{ROLE_LABELS[card.role]}</Badge>
                      <h3 style={{ fontSize: 'var(--text-base)', marginTop: 'var(--space-2)', marginBottom: 2 }}>
                        {card.title}
                      </h3>
                      <p className="text-secondary" style={{ fontSize: 'var(--text-xs)', marginBottom: 0 }}>
                        {card.person}
                      </p>
                    </div>
                    <Icon size={20} color="var(--color-primary)" aria-hidden="true" />
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 'var(--space-2)',
                    }}
                  >
                    <span className="demo-role-card__creds">
                      {card.email} · demo123
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDemoLogin(card.role)}
                    >
                      Enter Portal
                      <ArrowRight size={14} aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 'var(--space-2)',
              paddingTop: 'var(--space-2)',
            }}
          >
            <span className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
              Modified local accounts? Restore clean defaults anytime.
            </span>
            <Button variant="ghost" size="sm" onClick={handleResetDemo}>
              <RotateCcw size={14} aria-hidden="true" />
              Reset Demo Data
            </Button>
          </div>
        </Card>
      </div>
    </section>
  );
}
