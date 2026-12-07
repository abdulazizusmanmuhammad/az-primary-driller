import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, Eye, EyeOff, LogIn } from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { TEACHER_APPLICATION_STATUS, USER_ROLES } from '../../data/demoUsers';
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

export default function TeacherLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, login, loginAsDemoRole } = useAuth();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const fromPath = location.state?.from || ROUTES.TEACHER_DASHBOARD;

  // Already logged in as approved teacher → go straight to dashboard
  if (
    currentUser?.role === USER_ROLES.TEACHER &&
    currentUser.approvalStatus === TEACHER_APPLICATION_STATUS.APPROVED
  ) {
    navigate(ROUTES.TEACHER_DASHBOARD, { replace: true });
    return null;
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => { const n = { ...prev }; delete n[name]; return n; });
    if (authError) setAuthError('');
  }

  function handleSubmit(e) {
    e.preventDefault();
    const validationErrors = validate(form);
    if (Object.keys(validationErrors).length > 0) { setErrors(validationErrors); return; }

    const result = login(form);
    if (!result.ok) { setAuthError(result.error); return; }

    if (result.role !== USER_ROLES.TEACHER) {
      setAuthError('This login is for teachers only. Please use the correct portal for your role.');
      return;
    }

    // ProtectedRoute handles pending/rejected messaging; just navigate to teacher dashboard
    navigate(ROUTES.TEACHER_DASHBOARD, { replace: true });
  }

  function handleDemoLogin() {
    const result = loginAsDemoRole(USER_ROLES.TEACHER);
    if (result.ok) navigate(ROUTES.TEACHER_DASHBOARD, { replace: true });
  }

  return (
    <section className="role-login-page role-login-page--teacher" aria-labelledby="teacher-login-heading">
      <div className="container role-login-container">
        <div className="role-login-brand">
          <div className="role-login-brand__icon role-login-brand__icon--teacher">
            <BookOpen size={36} aria-hidden="true" />
          </div>
          <div>
            <h1 id="teacher-login-heading" className="role-login-brand__title">
              Teacher Portal
            </h1>
            <p className="role-login-brand__subtitle">
              Sign in to your approved AZ Primary Drill teacher account
            </p>
          </div>
        </div>

        <Card variant="elevated" className="role-login-card">
          <div className="auth-card__header">
            <Badge variant="primary">
              <BookOpen size={13} aria-hidden="true" />
              Teacher Sign-In
            </Badge>
            <h2 className="auth-card__title">Welcome Back</h2>
            <p className="text-secondary" style={{ fontSize: 'var(--text-sm)', marginBottom: 0 }}>
              Approved teachers can access class management, student progress, and lesson tools.
            </p>
          </div>

          {authError && (
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <Alert variant="error" title="Sign-in Failed">{authError}</Alert>
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label className="form-label" htmlFor="tl-email">Email Address</label>
              <input
                id="tl-email" name="email" type="email" autoComplete="email"
                className={`form-input ${errors.email ? 'form-input--error' : ''}`.trim()}
                placeholder="e.g., teacher@azprimary.demo"
                value={form.email} onChange={handleChange}
                aria-invalid={Boolean(errors.email)}
              />
              {errors.email && <span className="form-error">{errors.email}</span>}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="tl-password">Password</label>
              <div className="auth-password-wrap">
                <input
                  id="tl-password" name="password"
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

            <Button type="submit" variant="primary" size="lg" fullWidth>
              <LogIn size={18} aria-hidden="true" />
              Sign In
            </Button>
          </form>

          <div className="auth-switch-link">
            <span>Not registered yet?</span>
            <Link to={ROUTES.TEACHER_REGISTER} style={{ fontWeight: 700 }}>Apply to become a teacher →</Link>
          </div>

          <div className="role-login-demo">
            <span className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
              Demo access (approved teacher):
            </span>
            <Button variant="outline" size="sm" onClick={handleDemoLogin}>
              Try Teacher Demo
            </Button>
          </div>
        </Card>

        <p className="role-login-other-portals">
          Not a teacher?{' '}
          <Link to={ROUTES.STUDENT_LOGIN}>Student login</Link>
          {' · '}
          <Link to={ROUTES.ADMIN_LOGIN}>Admin login</Link>
        </p>
      </div>
    </section>
  );
}
