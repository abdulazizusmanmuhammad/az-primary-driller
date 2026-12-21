import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, LogIn, ArrowLeft } from 'lucide-react';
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
  if (!values.email.trim()) {
    errors.email = 'Please enter your email address.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  return errors;
}

export default function ForgotPasswordPage() {
  const { forgotPassword } = useAuth();

  const [form, setForm] = useState({ email: '' });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [devResetToken, setDevResetToken] = useState('');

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
      const result = await forgotPassword({ email: form.email });
      if (!result.ok) { setSubmitError(result.error); return; }
      setDevResetToken(result.devResetToken || '');
      setSent(true);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (sent) {
    return (
      <section className="role-login-page" aria-labelledby="forgot-password-heading">
        <div className="container role-login-container">
          <div className="role-login-brand">
            <div className="role-login-brand__icon">
              <Mail size={36} aria-hidden="true" />
            </div>
            <div>
              <Badge variant="secondary">Password Reset</Badge>
              <h1 id="forgot-password-heading" className="auth-card__title" style={{ marginTop: 'var(--space-2)' }}>
                Reset Instructions Sent
              </h1>
              <p className="text-secondary" style={{ marginBottom: 0 }}>
                If an account exists for {form.email}, password reset instructions have been sent.
              </p>
            </div>
          </div>

          <Card variant="elevated">
            <div style={{ textAlign: 'center', padding: 'var(--space-6)' }}>
              {devResetToken && (
                <Alert variant="info" title="Development Mode">
                  Email delivery is not configured. Use the button below to continue resetting your
                  password.
                </Alert>
              )}
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', marginBottom: 'var(--space-4)' }}>
                Check your email inbox for the password reset link. The link expires in 60 minutes.
              </p>
              <div style={{ display: 'flex', gap: 'var(--space-2)', justifyContent: 'center', flexWrap: 'wrap' }}>
                {devResetToken && (
                  <Button
                    to={`${ROUTES.RESET_PASSWORD}?token=${encodeURIComponent(devResetToken)}`}
                    variant="secondary"
                    size="sm"
                  >
                    <ArrowLeft size={14} aria-hidden="true" /> Continue to Reset Password
                  </Button>
                )}
                <Button to={ROUTES.LOGIN} variant="outline" size="sm">
                  <LogIn size={14} aria-hidden="true" /> Back to Sign In
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </section>
    );
  }

  return (
    <section className="role-login-page" aria-labelledby="forgot-password-heading">
      <div className="container role-login-container">
        <div className="role-login-brand">
          <div className="role-login-brand__icon">
            <Mail size={36} aria-hidden="true" />
          </div>
          <div>
            <Badge variant="secondary">Password Reset</Badge>
            <h1 id="forgot-password-heading" className="auth-card__title" style={{ marginTop: 'var(--space-2)' }}>
              Forgot Password
            </h1>
            <p className="text-secondary" style={{ marginBottom: 0 }}>
              Enter your email address and we&apos;ll send you instructions to reset your password.
            </p>
          </div>
        </div>

        <Card variant="elevated">
          <div className="auth-card__header" style={{ marginBottom: 'var(--space-5)' }}>
            <Badge variant="secondary">Reset Your Password</Badge>
            <h2 className="auth-card__title">Forgot Password?</h2>
            <p className="text-secondary" style={{ fontSize: 'var(--text-sm)', marginBottom: 0 }}>
              Don&apos;t worry, it happens. Enter your email to get started.
            </p>
          </div>

          {submitError && (
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <Alert variant="error" title="Reset Error">{submitError}</Alert>
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label className="form-label" htmlFor="fp-email">Email Address</label>
              <input
                id="fp-email" name="email" type="email" autoComplete="email"
                className={`form-input ${errors.email ? 'form-input--error' : ''}`.trim()}
                placeholder="e.g., you@example.com"
                value={form.email} onChange={handleChange}
                aria-invalid={Boolean(errors.email)}
              />
              {errors.email && <span className="form-error">{errors.email}</span>}
            </div>

            <Button type="submit" variant="secondary" size="lg" fullWidth disabled={isSubmitting}>
              <Mail size={18} aria-hidden="true" />
              {isSubmitting ? 'Sending…' : 'Send Reset Instructions'}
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
