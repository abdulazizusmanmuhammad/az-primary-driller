import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Shield, UserPlus } from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { USER_ROLES } from '../../data/demoUsers';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/routes';
import '../public/AuthPages.css';
import '../../pages/auth/RoleLoginPages.css';

function validate(values) {
  const errors = {};
  if (!values.name.trim()) {
    errors.name = 'Please enter the administrator\'s full name.';
  } else if (values.name.trim().length < 2) {
    errors.name = 'Name must be at least 2 characters.';
  }
  if (!values.email.trim()) {
    errors.email = 'Please enter an email address.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!values.password) {
    errors.password = 'Please enter a password.';
  } else if (values.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }
  if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  return errors;
}

export default function CreateAdminPage() {
  const navigate = useNavigate();
  const { currentUser, createAdmin } = useAuth();

  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!currentUser || currentUser.role !== USER_ROLES.ADMIN) {
    navigate(ROUTES.ADMIN_LOGIN, { replace: true });
    return null;
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => { const n = { ...prev }; delete n[name]; return n; });
    }
    if (submitError) setSubmitError('');
    if (submitSuccess) setSubmitSuccess('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const validationErrors = validate(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setIsSubmitting(true);
    setSubmitError('');
    setSubmitSuccess('');
    try {
      const result = await createAdmin({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });
      if (!result.ok) {
        setSubmitError(result.error || 'Failed to create administrator account.');
        setIsSubmitting(false);
        return;
      }
      setSubmitSuccess(`Administrator account created for ${result.user.email}.`);
      setForm({ name: '', email: '', password: '', confirmPassword: '' });
      setErrors({});
    } catch {
      setSubmitError('An unexpected error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="role-login-page role-login-page--admin" aria-labelledby="create-admin-heading">
      <div className="container role-login-container">
        <div className="role-login-brand">
          <div className="role-login-brand__icon role-login-brand__icon--admin">
            <Shield size={36} aria-hidden="true" />
          </div>
          <div>
            <h1 id="create-admin-heading" className="role-login-brand__title">
              Create Administrator Account
            </h1>
            <p className="role-login-brand__subtitle">
              Restricted — authorised administrators only
            </p>
          </div>
        </div>

        <Card variant="elevated" className="role-login-card">
          <div className="auth-card__header">
            <Badge variant="neutral">
              <Lock size={13} aria-hidden="true" />
              New Administrator
            </Badge>
            <h2 className="auth-card__title">Create Admin Account</h2>
            <p className="text-secondary" style={{ fontSize: 'var(--text-sm)', marginBottom: 0 }}>
              Creating this account grants full Administrator access to the platform. Only share
              credentials with authorised personnel.
            </p>
          </div>

          {currentUser && (
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <Alert variant="info" title="Signed in as administrator">
                {currentUser.name} ({currentUser.email})
              </Alert>
            </div>
          )}

          {submitError && (
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <Alert variant="error" title="Account Creation Failed">{submitError}</Alert>
            </div>
          )}

          {submitSuccess && (
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <Alert variant="success" title="Account Created">{submitSuccess}</Alert>
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label className="form-label" htmlFor="ca-name">Full Name</label>
              <input
                id="ca-name" name="name" type="text"
                className={`form-input ${errors.name ? 'form-input--error' : ''}`.trim()}
                placeholder="e.g., Dr. Funke Okafor"
                value={form.name} onChange={handleChange}
                aria-invalid={Boolean(errors.name)}
              />
              {errors.name && <span className="form-error">{errors.name}</span>}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="ca-email">Administrator Email</label>
              <input
                id="ca-email" name="email" type="email" autoComplete="email"
                className={`form-input ${errors.email ? 'form-input--error' : ''}`.trim()}
                placeholder="e.g., admin@azprimary.demo"
                value={form.email} onChange={handleChange}
                aria-invalid={Boolean(errors.email)}
              />
              {errors.email && <span className="form-error">{errors.email}</span>}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="ca-password">Password</label>
              <div className="auth-password-wrap">
                <input
                  id="ca-password" name="password"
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
              <label className="form-label" htmlFor="ca-confirm-password">Confirm Password</label>
              <div className="auth-password-wrap">
                <input
                  id="ca-confirm-password" name="confirmPassword"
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

            <Button type="submit" variant="primary" size="lg" fullWidth disabled={isSubmitting}>
              <UserPlus size={18} aria-hidden="true" />
              {isSubmitting ? 'Creating Account…' : 'Create Administrator Account'}
            </Button>
          </form>

          <div style={{ marginTop: 'var(--space-4)' }}>
            <Button to={ROUTES.ADMIN_DASHBOARD} variant="outline" size="sm" fullWidth>
              ← Return to Dashboard
            </Button>
          </div>
        </Card>
      </div>
    </section>
  );
}