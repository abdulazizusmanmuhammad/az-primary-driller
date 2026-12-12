import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck, UserPlus } from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { PRIMARY_CLASSES } from '../../data/curriculumPreview';
import { ROLE_HOME_ROUTES, ROLE_LABELS, USER_ROLES } from '../../data/demoUsers';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/routes';
import './PublicPages.css';
import './AuthPages.css';

function validateRegistration(values) {
  const errors = {};
  if (!values.name.trim() || values.name.trim().length < 2) {
    errors.name = 'Please enter a full name (at least 2 characters).';
  }
  if (!values.email.trim()) {
    errors.email = 'Please enter an email address.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!values.classId) {
    errors.classId = 'Please select a primary class (Primary 1 – Primary 5).';
  }
  if (!values.password || values.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }
  if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  return errors;
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const { currentUser, registerStudent, loginAsDemoRole } = useAuth();

  const [form, setForm] = useState({
    name: '',
    email: '',
    classId: PRIMARY_CLASSES[0].id,
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => { const next = { ...prev }; delete next[name]; return next; });
    }
    if (submitError) setSubmitError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validateRegistration(form);
    if (Object.keys(validationErrors).length > 0) { setErrors(validationErrors); return; }

    setIsSubmitting(true);
    try {
      const result = await registerStudent(form);
      if (!result.ok) { setSubmitError(result.error); return; }
      navigate(result.redirectTo, { replace: true });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="auth-page" aria-labelledby="register-heading">
      <div className="container auth-grid">
        <Card variant="elevated">
          <div className="auth-card__header">
            <Badge variant="accent">Create Student Account</Badge>
            <h1 id="register-heading" className="auth-card__title">
              Join AZ Primary Drill as a Student
            </h1>
            <p className="text-secondary" style={{ marginBottom: 0, fontSize: 'var(--text-sm)' }}>
              Students can self-register for free. Teachers must{' '}
              <Link to={ROUTES.TEACHER_REGISTER}>apply separately</Link> and await admin approval.
            </p>
          </div>

          {currentUser && (
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <Alert variant="info" title={`Already signed in as ${currentUser.name}`}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', alignItems: 'center', marginTop: 'var(--space-2)' }}>
                  <span>Role: {ROLE_LABELS[currentUser.role]}</span>
                  <Button to={ROLE_HOME_ROUTES[currentUser.role]} variant="outline" size="sm">
                    Go to My Portal
                  </Button>
                </div>
              </Alert>
            </div>
          )}

          {submitError && (
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <Alert variant="error" title="Registration Error">{submitError}</Alert>
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label className="form-label" htmlFor="reg-name">Full Name</label>
              <input
                id="reg-name" name="name" type="text"
                className={`form-input ${errors.name ? 'form-input--error' : ''}`.trim()}
                placeholder="e.g., Chinedu Okafor"
                value={form.name} onChange={handleChange}
                aria-invalid={Boolean(errors.name)}
              />
              {errors.name && <span className="form-error">{errors.name}</span>}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="reg-email">Email Address</label>
              <input
                id="reg-email" name="email" type="email"
                className={`form-input ${errors.email ? 'form-input--error' : ''}`.trim()}
                placeholder="e.g., chinedu@example.com"
                value={form.email} onChange={handleChange}
                aria-invalid={Boolean(errors.email)}
              />
              {errors.email && <span className="form-error">{errors.email}</span>}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="reg-class">Your Primary Class</label>
              <select
                id="reg-class" name="classId"
                className={`form-select ${errors.classId ? 'form-select--error' : ''}`.trim()}
                value={form.classId} onChange={handleChange}
              >
                {PRIMARY_CLASSES.map((cls) => (
                  <option key={cls.id} value={cls.id}>{cls.name} ({cls.ageRange})</option>
                ))}
              </select>
              {errors.classId && <span className="form-error">{errors.classId}</span>}
            </div>

            <div className="two-col-grid" style={{ gap: 'var(--space-3)' }}>
              <div className="form-field">
                <label className="form-label" htmlFor="reg-password">Password</label>
                <div className="auth-password-wrap">
                  <input
                    id="reg-password" name="password"
                    type={showPassword ? 'text' : 'password'}
                    className={`form-input ${errors.password ? 'form-input--error' : ''}`.trim()}
                    placeholder="Minimum 6 characters"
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
                <label className="form-label" htmlFor="reg-confirm-password">Confirm Password</label>
                <input
                  id="reg-confirm-password" name="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  className={`form-input ${errors.confirmPassword ? 'form-input--error' : ''}`.trim()}
                  placeholder="Re-enter password"
                  value={form.confirmPassword} onChange={handleChange}
                  aria-invalid={Boolean(errors.confirmPassword)}
                />
                {errors.confirmPassword && <span className="form-error">{errors.confirmPassword}</span>}
              </div>
            </div>

            <Button type="submit" variant="accent" size="lg" fullWidth disabled={isSubmitting}>
              <UserPlus size={18} aria-hidden="true" />
              {isSubmitting ? 'Creating Account…' : 'Create Student Account'}
            </Button>
          </form>

          <div className="auth-switch-link">
            <span>Already have an account?</span>
            <Link to={ROUTES.STUDENT_LOGIN} style={{ fontWeight: 700 }}>Sign in here →</Link>
          </div>
        </Card>

        <div className="demo-panel">
          <Card>
            <Badge variant="primary">Prototype Privacy Notice</Badge>
            <h2 style={{ fontSize: 'var(--text-xl)', marginTop: 'var(--space-3)' }}>
              Safe Browser-Only Storage
            </h2>
            <p className="text-secondary" style={{ fontSize: 'var(--text-sm)' }}>
              Accounts created here are stored solely in your browser&apos;s LocalStorage. Use
              fictional demo details rather than sensitive personal records.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', fontSize: 'var(--text-sm)', color: 'var(--color-secondary-hover)', fontWeight: 700 }}>
              <ShieldCheck size={18} aria-hidden="true" />
              No external servers or real pupil records are used.
            </div>
          </Card>

          <Card>
            <Badge variant="accent">Other Portals</Badge>
            <h3 style={{ fontSize: 'var(--text-lg)', marginTop: 'var(--space-3)' }}>
              Not a student?
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', marginTop: 'var(--space-3)' }}>
              <Button to={ROUTES.TEACHER_REGISTER} variant="outline" fullWidth>
                Apply as a Teacher
              </Button>
              <Button to={ROUTES.TEACHER_LOGIN} variant="outline" fullWidth>
                Teacher Login
              </Button>
              <Button to={ROUTES.ADMIN_LOGIN} variant="outline" fullWidth>
                Administrator Login
              </Button>
            </div>
          </Card>

          <Card>
            <Badge variant="secondary">Quick Demo Access</Badge>
            <h3 style={{ fontSize: 'var(--text-lg)', marginTop: 'var(--space-3)' }}>
              Try the Student Demo
            </h3>
            <p className="text-secondary" style={{ fontSize: 'var(--text-sm)' }}>
              Jump straight in without registering:
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                const res = await loginAsDemoRole(USER_ROLES.STUDENT);
                if (res.ok) navigate(res.redirectTo, { replace: true });
              }}
            >
              {ROLE_LABELS[USER_ROLES.STUDENT]} Demo
            </Button>
          </Card>
        </div>
      </div>
    </section>
  );
}
