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

const ROLE_OPTIONS = [
  {
    value: USER_ROLES.STUDENT,
    title: 'Student (Pupil)',
    desc: 'Primary 1–5 practice & badges',
  },
  {
    value: USER_ROLES.PARENT,
    title: 'Parent / Guardian',
    desc: 'Monitor linked child progress',
  },
  {
    value: USER_ROLES.TEACHER,
    title: 'Teacher',
    desc: 'Manage classes & questions',
  },
  {
    value: USER_ROLES.ADMIN,
    title: 'Administrator',
    desc: 'Oversee users & curriculum',
  },
];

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
  if (!values.role) {
    errors.role = 'Please select an account role.';
  }
  if (values.role === USER_ROLES.STUDENT && !values.classId) {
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
  const { currentUser, register, loginAsDemoRole } = useAuth();

  const [form, setForm] = useState({
    name: '',
    email: '',
    role: USER_ROLES.STUDENT,
    classId: PRIMARY_CLASSES[0].id,
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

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
    if (submitError) setSubmitError('');
  }

  function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validateRegistration(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const result = register(form);
    if (!result.ok) {
      setSubmitError(result.error);
      return;
    }

    navigate(result.redirectTo, { replace: true });
  }

  return (
    <section className="auth-page" aria-labelledby="register-heading">
      <div className="container auth-grid">
        <Card variant="elevated">
          <div className="auth-card__header">
            <Badge variant="secondary">Create Prototype Account</Badge>
            <h1 id="register-heading" className="auth-card__title">
              Join AZ Primary Drill
            </h1>
            <p className="text-secondary" style={{ marginBottom: 0, fontSize: 'var(--text-sm)' }}>
              Register a local demo profile for a Student, Parent, Teacher, or Administrator.
            </p>
          </div>

          {currentUser && (
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <Alert variant="info" title={`Currently signed in as ${currentUser.name}`}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', alignItems: 'center', marginTop: 'var(--space-2)' }}>
                  <span>Role: {ROLE_LABELS[currentUser.role]}</span>
                  <Button to={ROLE_HOME_ROUTES[currentUser.role]} variant="outline" size="sm">
                    Go to Portal
                  </Button>
                </div>
              </Alert>
            </div>
          )}

          {submitError && (
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <Alert variant="error" title="Registration Error">
                {submitError}
              </Alert>
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label className="form-label" htmlFor="reg-name">
                Full Name
              </label>
              <input
                id="reg-name"
                name="name"
                type="text"
                className={`form-input ${errors.name ? 'form-input--error' : ''}`.trim()}
                placeholder="e.g., Chinedu Okafor"
                value={form.name}
                onChange={handleChange}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'reg-name-error' : undefined}
              />
              {errors.name && (
                <span id="reg-name-error" className="form-error">
                  {errors.name}
                </span>
              )}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="reg-email">
                Email Address
              </label>
              <input
                id="reg-email"
                name="email"
                type="email"
                className={`form-input ${errors.email ? 'form-input--error' : ''}`.trim()}
                placeholder="e.g., chinedu@example.com"
                value={form.email}
                onChange={handleChange}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'reg-email-error' : undefined}
              />
              {errors.email && (
                <span id="reg-email-error" className="form-error">
                  {errors.email}
                </span>
              )}
            </div>

            <div className="form-field">
              <span className="form-label" id="reg-role-label">
                Choose Account Role
              </span>
              <div className="role-choice-grid" role="radiogroup" aria-labelledby="reg-role-label">
                {ROLE_OPTIONS.map((option) => {
                  const selected = form.role === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      className={`role-choice-btn ${selected ? 'role-choice-btn--active' : ''}`.trim()}
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          role: option.value,
                        }))
                      }
                    >
                      <span className="role-choice-btn__title">{option.title}</span>
                      <span className="role-choice-btn__desc">{option.desc}</span>
                    </button>
                  );
                })}
              </div>
              {errors.role && <span className="form-error">{errors.role}</span>}
            </div>

            {form.role === USER_ROLES.STUDENT && (
              <div className="form-field">
                <label className="form-label" htmlFor="reg-class">
                  Primary Class
                </label>
                <select
                  id="reg-class"
                  name="classId"
                  className={`form-select ${errors.classId ? 'form-select--error' : ''}`.trim()}
                  value={form.classId}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.classId)}
                >
                  {PRIMARY_CLASSES.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name} ({cls.ageRange})
                    </option>
                  ))}
                </select>
                {errors.classId && <span className="form-error">{errors.classId}</span>}
              </div>
            )}

            <div className="two-col-grid" style={{ gap: 'var(--space-3)' }}>
              <div className="form-field">
                <label className="form-label" htmlFor="reg-password">
                  Password
                </label>
                <div className="auth-password-wrap">
                  <input
                    id="reg-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    className={`form-input ${errors.password ? 'form-input--error' : ''}`.trim()}
                    placeholder="Minimum 6 characters"
                    value={form.password}
                    onChange={handleChange}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? 'reg-password-error' : undefined}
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
                  <span id="reg-password-error" className="form-error">
                    {errors.password}
                  </span>
                )}
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="reg-confirm-password">
                  Confirm Password
                </label>
                <input
                  id="reg-confirm-password"
                  name="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  className={`form-input ${errors.confirmPassword ? 'form-input--error' : ''}`.trim()}
                  placeholder="Re-enter password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={errors.confirmPassword ? 'reg-confirm-error' : undefined}
                />
                {errors.confirmPassword && (
                  <span id="reg-confirm-error" className="form-error">
                    {errors.confirmPassword}
                  </span>
                )}
              </div>
            </div>

            <Button type="submit" variant="secondary" size="lg" fullWidth>
              <UserPlus size={18} aria-hidden="true" />
              Create Account &amp; Continue
            </Button>
          </form>

          <div className="auth-switch-link">
            <span>Already have an account?</span>
            <Link to={ROUTES.LOGIN} style={{ fontWeight: 700 }}>
              Sign in here →
            </Link>
          </div>
        </Card>

        <div className="demo-panel">
          <Card>
            <Badge variant="primary">Prototype Privacy Notice</Badge>
            <h2 style={{ fontSize: 'var(--text-xl)', marginTop: 'var(--space-3)' }}>
              Safe Browser-Only Storage
            </h2>
            <p className="text-secondary" style={{ fontSize: 'var(--text-sm)' }}>
              AZ Primary Drill is a frontend prototype. Accounts created here are stored solely in
              your browser&apos;s LocalStorage and can be reset at any time. Please use fictional
              demo details rather than sensitive personal records.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', fontSize: 'var(--text-sm)', color: 'var(--color-secondary-hover)', fontWeight: 700 }}>
              <ShieldCheck size={18} aria-hidden="true" />
              No external servers or real pupil records are used.
            </div>
          </Card>

          <Card>
            <Badge variant="accent">Skip Registration</Badge>
            <h3 style={{ fontSize: 'var(--text-lg)', marginTop: 'var(--space-3)' }}>
              Try a Pre-Seeded Demo Role Instead
            </h3>
            <p className="text-secondary" style={{ fontSize: 'var(--text-sm)' }}>
              Jump directly into any role portal without filling out the form:
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 'var(--space-2)' }}>
              {ROLE_OPTIONS.map((opt) => (
                <Button
                  key={opt.value}
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const res = loginAsDemoRole(opt.value);
                    if (res.ok) navigate(res.redirectTo, { replace: true });
                  }}
                >
                  {ROLE_LABELS[opt.value]} Demo
                </Button>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}
