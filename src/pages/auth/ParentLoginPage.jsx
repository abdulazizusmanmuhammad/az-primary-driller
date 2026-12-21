import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn, Users } from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { USER_ROLES } from '../../data/roles';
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
  }
  return errors;
}

export default function ParentLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, login } = useAuth();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const fromPath = location.state?.from || ROUTES.PARENT_DASHBOARD;

  if (currentUser?.role === USER_ROLES.PARENT) {
    return <Navigate to={ROUTES.PARENT_DASHBOARD} replace />;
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

    setIsSubmitting(true);
    try {
      const result = await login({ ...form, expectedRole: USER_ROLES.PARENT });
      if (!result.ok) { setAuthError(result.error); return; }

      if ((result.user?.role ?? result.role) !== USER_ROLES.PARENT) {
        setAuthError('This login is for parents and guardians only. Please use the correct portal for your role.');
        return;
      }
      navigate(fromPath, { replace: true });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="role-login-page" aria-labelledby="parent-login-heading">
      <div className="container role-login-container">
        <div className="role-login-brand">
          <div className="role-login-brand__icon">
            <Users size={36} aria-hidden="true" />
          </div>
          <div>
            <Badge variant="secondary">Parent &amp; Guardian Portal</Badge>
            <h1 id="parent-login-heading" className="auth-card__title" style={{ marginTop: 'var(--space-2)' }}>
              Parent Sign In
            </h1>
            <p className="text-secondary" style={{ marginBottom: 0 }}>
              Monitor your children&apos;s academic progress, exam results, and attendance.
            </p>
          </div>
        </div>

        <Card variant="elevated">
          <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            {authError && <Alert variant="error">{authError}</Alert>}

            <div className="form-group">
              <label htmlFor="parent-email" className="form-label">Email Address</label>
              <input
                id="parent-email"
                name="email"
                type="email"
                className={`form-input ${errors.email ? 'form-input--error' : ''}`.trim()}
                placeholder="parent@example.com"
                value={form.email}
                onChange={handleChange}
              />
              {errors.email && <span className="form-error">{errors.email}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="parent-password" className="form-label">Password</label>
              <div className="password-input-wrap">
                <input
                  id="parent-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  className={`form-input ${errors.password ? 'form-input--error' : ''}`.trim()}
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={handleChange}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && <span className="form-error">{errors.password}</span>}
            </div>

            <Button type="submit" variant="secondary" size="lg" fullWidth disabled={isSubmitting}>
              <LogIn size={18} aria-hidden="true" />
              {isSubmitting ? 'Signing In…' : 'Sign In as Parent'}
            </Button>
          </form>

          <div className="auth-switch-link" style={{ marginTop: 'var(--space-4)' }}>
            <span>Not a parent?</span>
            <Link to={ROUTES.LOGIN} style={{ fontWeight: 700 }}>Choose another portal →</Link>
          </div>
        </Card>
      </div>
    </section>
  );
}
