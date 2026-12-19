import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn, Users } from 'lucide-react';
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
  if (!values.name.trim() || values.name.trim().length < 2) {
    errors.name = 'Please enter your full name (at least 2 characters).';
  }
  if (!values.email.trim()) {
    errors.email = 'Please enter an email address.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!values.phone.trim() || values.phone.trim().length < 7) {
    errors.phone = 'Please enter a valid phone number.';
  }
  if (!values.password || values.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }
  if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  if (!values.terms) {
    errors.terms = 'You must accept the terms and conditions to continue.';
  }
  return errors;
}

export default function ParentRegisterPage() {
  const navigate = useNavigate();
  const { currentUser, registerParent } = useAuth();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    terms: false,
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  if (currentUser?.role === USER_ROLES.PARENT) {
    return <Navigate to={ROUTES.PARENT_DASHBOARD} replace />;
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => { const n = { ...prev }; delete n[name]; return n; });
    if (submitError) setSubmitError('');
  }

  function handleToggle(name, checked) {
    setForm((prev) => ({ ...prev, [name]: checked }));
    if (errors[name]) setErrors((prev) => { const n = { ...prev }; delete n[name]; return n; });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const validationErrors = validate(form);
    if (Object.keys(validationErrors).length > 0) { setErrors(validationErrors); return; }

    setIsSubmitting(true);
    try {
      const result = await registerParent({
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
      });
      if (!result.ok) { setSubmitError(result.error); return; }
      navigate(result.redirectTo, { replace: true });
    } finally {
      setIsSubmitting(false);
    }
  }
  return (
    <section className="role-login-page" aria-labelledby="parent-register-heading">
      <div className="container role-login-container">
        <div className="role-login-brand">
          <div className="role-login-brand__icon">
            <Users size={36} aria-hidden="true" />
          </div>
          <div>
            <Badge variant="secondary">Parent & Guardian Portal</Badge>
            <h1 id="parent-register-heading" className="auth-card__title" style={{ marginTop: 'var(--space-2)' }}>
              Create Parent Account
            </h1>
            <p className="text-secondary" style={{ marginBottom: 0 }}>
              Register as a parent or guardian to monitor your children's academic progress.
            </p>
          </div>
        </div>

        <Card variant="elevated">
          <div className="auth-card__header" style={{ marginBottom: 'var(--space-5)' }}>
            <Badge variant="secondary">Parent & Guardian Sign-Up</Badge>
            <h2 className="auth-card__title">Join as a Parent</h2>
            <p className="text-secondary" style={{ fontSize: 'var(--text-sm)', marginBottom: 0 }}>
              Already have an account?{' '}
              <Link to={ROUTES.PARENT_LOGIN} style={{ fontWeight: 700 }}>Sign in here →</Link>
            </p>
          </div>

          {submitError && (
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <Alert variant="error" title="Registration Error">{submitError}</Alert>
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label className="form-label" htmlFor="pr-name">Full Name</label>
              <input
                id="pr-name" name="name" type="text"
                className={`form-input ${errors.name ? 'form-input--error' : ''}`.trim()}
                placeholder="e.g., Mrs. Ngozi Adeyemi"
                value={form.name} onChange={handleChange}
                aria-invalid={Boolean(errors.name)}
              />
              {errors.name && <span className="form-error">{errors.name}</span>}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="pr-email">Email Address</label>
              <input
                id="pr-email" name="email" type="email" autoComplete="email"
                className={`form-input ${errors.email ? 'form-input--error' : ''}`.trim()}
                placeholder="e.g., ngozi@example.com"
                value={form.email} onChange={handleChange}
                aria-invalid={Boolean(errors.email)}
              />
              {errors.email && <span className="form-error">{errors.email}</span>}
            </div>

            <div className="two-col-grid" style={{ gap: 'var(--space-3)' }}>
              <div className="form-field">
                <label className="form-label" htmlFor="pr-password">Password</label>
                <div className="auth-password-wrap">
                  <input
                    id="pr-password" name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    className={`form-input ${errors.password ? 'form-input--error' : ''}`.trim()}
                    placeholder="Minimum 8 characters"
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

              <div className="form-field">
                <label className="form-label" htmlFor="pr-confirm-password">Confirm Password</label>
                <div className="auth-password-wrap">
                  <input
                    id="pr-confirm-password" name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    className={`form-input ${errors.confirmPassword ? 'form-input--error' : ''}`.trim()}
                    placeholder="Re-enter password"
                    value={form.confirmPassword} onChange={handleChange}
                    aria-invalid={Boolean(errors.confirmPassword)}
                  />
                  <button type="button" className="auth-password-toggle"
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowConfirmPassword((p) => !p)}>
                    {showConfirmPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                  </button>
                </div>
                {errors.confirmPassword && <span className="form-error">{errors.confirmPassword}</span>}
              </div>
            </div>

            <div className="form-field" style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-2)', marginTop: 'var(--space-2)' }}>
              <input
                id="pr-terms" name="terms" type="checkbox"
                checked={form.terms}
                onChange={(e) => handleToggle('terms', e.target.checked)}
                aria-invalid={Boolean(errors.terms)}
              />
              <label className="form-label" htmlFor="pr-terms" style={{ marginBottom: 0, fontSize: 'var(--text-sm)', fontWeight: 600 }}>
                I accept the <Link to={ROUTES.HOME} style={{ color: 'var(--color-primary)', fontWeight: 700 }}>Terms and Conditions</Link>
              </label>
              {errors.terms && <span className="form-error" style={{ marginTop: 'var(--space-1)' }}>{errors.terms}</span>}
            </div>

            <Button type="submit" variant="secondary" size="lg" fullWidth disabled={isSubmitting}>
              <Users size={18} aria-hidden="true" />
              {isSubmitting ? 'Creating Account…' : 'Create Parent Account'}
            </Button>
          </form>

          <div className="auth-switch-link" style={{ marginTop: 'var(--space-4)' }}>
            <span>Already have an account?</span>
            <Link to={ROUTES.PARENT_LOGIN} style={{ fontWeight: 700 }}>Sign in as Parent →</Link>
          </div>

          <div className="auth-switch-link" style={{ marginTop: 'var(--space-2)' }}>
            <span>Not a parent?</span>{' '}
            <Link to={ROUTES.STUDENT_LOGIN} style={{ fontWeight: 600, color: 'var(--color-text-secondary)' }}>Student login</Link>
            {' · '}
            <Link to={ROUTES.TEACHER_LOGIN} style={{ fontWeight: 600, color: 'var(--color-text-secondary)' }}>Teacher login</Link>
            {' · '}
            <Link to={ROUTES.ADMIN_LOGIN} style={{ fontWeight: 600, color: 'var(--color-text-secondary)' }}>Admin login</Link>
          </div>
        </Card>
      </div>
    </section>
  );
}