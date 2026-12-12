import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, GraduationCap, LogIn, Sparkles, UserPlus } from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { USER_ROLES } from '../../data/demoUsers';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/routes';
import '../public/AuthPages.css';
import './RoleLoginPages.css';

function validate(values) {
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

export default function StudentLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, login, loginAsDemoRole } = useAuth();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const fromPath = location.state?.from || ROUTES.STUDENT_DASHBOARD;

  // Already logged in as student → go straight to dashboard
  if (currentUser?.role === USER_ROLES.STUDENT) {
    return <Navigate to={ROUTES.STUDENT_DASHBOARD} replace />;
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => { const n = { ...prev }; delete n[name]; return n; });
    if (authError) setAuthError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const validationErrors = validate(form);
    if (Object.keys(validationErrors).length > 0) { setErrors(validationErrors); return; }

    const result = await login(form);
    if (!result.ok) { setAuthError(result.error); return; }

    if (result.role !== USER_ROLES.STUDENT) {
      setAuthError('This login is for students only. Please use the correct portal for your role.');
      return;
    }
    navigate(fromPath, { replace: true });
  }

  async function handleDemoLogin() {
    const result = await loginAsDemoRole(USER_ROLES.STUDENT);
    if (result.ok) navigate(ROUTES.STUDENT_DASHBOARD, { replace: true });
  }

  return (
    <section className="role-login-page role-login-page--student" aria-labelledby="student-login-heading">
      <div className="container role-login-container">
        <div className="role-login-brand">
          <div className="role-login-brand__icon role-login-brand__icon--student">
            <GraduationCap size={36} aria-hidden="true" />
          </div>
          <div>
            <h1 id="student-login-heading" className="role-login-brand__title">
              Student Portal
            </h1>
            <p className="role-login-brand__subtitle">
              Sign in to your AZ Primary Drill learning account
            </p>
          </div>
        </div>

        <Card variant="elevated" className="role-login-card">
          <div className="auth-card__header">
            <Badge variant="accent">
              <Sparkles size={13} aria-hidden="true" />
              Pupil Sign-In
            </Badge>
            <h2 className="auth-card__title">Welcome Back, Scholar!</h2>
            <p className="text-secondary" style={{ fontSize: 'var(--text-sm)', marginBottom: 0 }}>
              Enter your email and password to continue practising.
            </p>
          </div>

          {authError && (
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <Alert variant="error" title="Sign-in Failed">{authError}</Alert>
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label className="form-label" htmlFor="sl-email">Email Address</label>
              <input
                id="sl-email" name="email" type="email" autoComplete="email"
                className={`form-input ${errors.email ? 'form-input--error' : ''}`.trim()}
                placeholder="e.g., student@azprimary.demo"
                value={form.email} onChange={handleChange}
                aria-invalid={Boolean(errors.email)}
              />
              {errors.email && <span className="form-error">{errors.email}</span>}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="sl-password">Password</label>
              <div className="auth-password-wrap">
                <input
                  id="sl-password" name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className={`form-input ${errors.password ? 'form-input--error' : ''}`.trim()}
                  placeholder="Your password"
                  value={form.password} onChange={handleChange}
                  aria-invalid={Boolean(errors.password)}
                />
                <button type="button" className="auth-password-toggle"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((p) => !p)}>
                  {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                </button>
              </div>
              {errors.password && <span className="form-error">{errors.password}</span>}
            </div>

            <Button type="submit" variant="accent" size="lg" fullWidth>
              <LogIn size={18} aria-hidden="true" />
              Sign In to Learn
            </Button>
          </form>

          <div className="auth-switch-link">
            <span>New student?</span>
            <Link to={ROUTES.REGISTER} style={{ fontWeight: 700 }}>Create a free account →</Link>
          </div>

          <div className="role-login-demo">
            <span className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
              Demo access:
            </span>
            <Button variant="outline" size="sm" onClick={handleDemoLogin}>
              <Sparkles size={14} aria-hidden="true" />
              Try Student Demo
            </Button>
          </div>
        </Card>

        <p className="role-login-other-portals">
          Not a student?{' '}
          <Link to={ROUTES.TEACHER_LOGIN}>Teacher login</Link>
          {' · '}
          <Link to={ROUTES.ADMIN_LOGIN}>Admin login</Link>
        </p>
      </div>
    </section>
  );
}
