import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LogIn, Mail, ArrowLeft } from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/routes';
import '../public/AuthPages.css';
import './RoleLoginPages.css';

function validate(values) {
  const errors = {};
  if (!values.password || values.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }
  if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  return errors;
}

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { resetPassword } = useAuth();

  const token = searchParams.get('token') || '';

  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => { const n = { ...prev }; delete n[name]; return n; });
    if (submitError) setSubmitError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const validationErrors = validate(form);
    if (Object.keys(validationErrors).length > 0) { setErrors(validationErrors); return; }

    setIsSubmitting(true);
    try {
      const result = await resetPassword({ token, password: form.password });
      if (!result.ok) { setSubmitError(result.error); return; }
      navigate(ROUTES.LOGIN);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="role-login-page" aria-labelledby="reset-password-heading">
      <div className="container role-login-container">
        <div className="role-login-brand">
          <div className="role-login-brand__icon">
            <Mail size={36} aria-hidden="true" />
          </div>
          <div>
            <Badge variant="secondary">Password Reset</Badge>
            <h1 id="reset-password-heading" className="auth-card__title" style={{ marginTop: 'var(--space-2)' }}>
              Reset Password
            </h1>
            <p className="text-secondary" style={{ marginBottom: 0 }}>
              Enter your new password below. Your reset token has been pre-filled from the link.
            </p>
          </div>
        </div>

        <Card variant="elevated">
          <div className="auth-card__header" style={{ marginBottom: 'var(--space-5)' }}>
            <Badge variant="secondary">Set New Password</Badge>
            <h2 className="auth-card__title">Create a New Password</h2>
            <p className="text-secondary" style={{ fontSize: 'var(--text-sm)', marginBottom: 0 }}>
              Choose a strong, unique password for your account.
            </p>
          </div>

          {submitError && (
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <Alert variant="error" title="Reset Error">{submitError}</Alert>
            </div>
          )}

          {!token && (
            <Alert variant="info">
              No reset token was provided. Please request a password reset first.
            </Alert>
          )}

          <form className="form-stack" onSubmit={handleSubmit} noValidate disabled={!token}>
            <div className="form-field">
              <label className="form-label" htmlFor="rp-password">New Password</label>
              <input
                id="rp-password" name="password" type="password"
                className={`form-input ${errors.password ? 'form-input--error' : ''}`.trim()}
                placeholder="Minimum 8 characters"
                value={form.password} onChange={handleChange}
                aria-invalid={Boolean(errors.password)}
                disabled={!token}
              />
              {errors.password && <span className="form-error">{errors.password}</span>}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="rp-confirm-password">Confirm Password</label>
              <input
                id="rp-confirm-password" name="confirmPassword" type="password"
                className={`form-input ${errors.confirmPassword ? 'form-input--error' : ''}`.trim()}
                placeholder="Re-enter password"
                value={form.confirmPassword} onChange={handleChange}
                aria-invalid={Boolean(errors.confirmPassword)}
                disabled={!token}
              />
              {errors.confirmPassword && <span className="form-error">{errors.confirmPassword}</span>}
            </div>

            <Button type="submit" variant="secondary" size="lg" fullWidth disabled={isSubmitting || !token}>
              <ArrowLeft size={18} aria-hidden="true" />
              {isSubmitting ? 'Resetting…' : 'Reset Password'}
            </Button>
          </form>

          <div className="auth-switch-link" style={{ marginTop: 'var(--space-4)' }}>
            <span>Remember your password?</span>
            <Link to={ROUTES.LOGIN} style={{ fontWeight: 700 }}>Sign in →</Link>
          </div>
        </Card>
      </div>
    </section>
  );
}
