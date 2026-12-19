import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck, UserPlus, Users, Mail } from 'lucide-react';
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

function validateRegistration(values, role) {
  const errors = {};
  if (!values.name.trim() || values.name.trim().length < 2) {
    errors.name = 'Please enter a full name (at least 2 characters).';
  }
  if (!values.email.trim()) {
    errors.email = 'Please enter an email address.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (role === USER_ROLES.STUDENT && !values.classId) {
    errors.classId = 'Please select a primary class (Primary 1 – Primary 5).';
  }
  if (role === USER_ROLES.PARENT && !values.phone.trim()) {
    errors.phone = 'Please enter a phone number.';
  }
  if (values.password && values.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }
  if (role === USER_ROLES.PARENT && values.password && values.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }
  if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  if (role === USER_ROLES.PARENT && !values.terms) {
    errors.terms = 'You must accept the terms and conditions to continue.';
  }
  return errors;
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const { currentUser, registerStudent, registerParent } = useAuth();

  const [role, setRole] = useState(USER_ROLES.STUDENT);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    classId: PRIMARY_CLASSES[0].id,
    password: '',
    confirmPassword: '',
    terms: false,
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const ROLE_OPTIONS = [
    {
      value: USER_ROLES.STUDENT,
      label: 'Student',
      desc: 'Primary 1–5 pupils — practise, earn badges, and track progress.',
      icon: null,
    },
    {
      value: USER_ROLES.PARENT,
      label: 'Parent',
      desc: "Parents and guardians — monitor your children's progress.",
      icon: null,
    },
    {
      value: USER_ROLES.TEACHER,
      label: 'Teacher',
      desc: 'Apply separately — requires admin approval.',
      icon: null,
    },
  ];

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => { const next = { ...prev }; delete next[name]; return next; });
    }
    if (submitError) setSubmitError('');
  }

  function handleRoleSelect(value) {
    setRole(value);
    setForm((prev) => ({ ...prev, name: '', email: '', phone: '', password: '', confirmPassword: '', terms: false }));
    setErrors({});
    setSubmitError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validateRegistration(form, role);
    if (Object.keys(validationErrors).length > 0) { setErrors(validationErrors); return; }

    setIsSubmitting(true);
    try {
      if (role === USER_ROLES.STUDENT) {
        const result = await registerStudent({
          name: form.name,
          email: form.email,
          classId: form.classId,
          password: form.password,
        });
        if (!result.ok) { setSubmitError(result.error); return; }
        navigate(result.redirectTo, { replace: true });
      } else if (role === USER_ROLES.PARENT) {
        const result = await registerParent({
          name: form.name,
          email: form.email,
          phone: form.phone,
          password: form.password,
        });
        if (!result.ok) { setSubmitError(result.error); return; }
        navigate(result.redirectTo, { replace: true });
      } else if (role === USER_ROLES.TEACHER) {
        navigate(ROUTES.TEACHER_REGISTER, { replace: true });
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const submitLabel = role === USER_ROLES.PARENT ? 'Create Parent Account' : role === USER_ROLES.TEACHER ? 'Continue to Teacher Application' : 'Create Student Account';

  return (
    <section className="auth-page" aria-labelledby="register-heading">
      <div className="container auth-grid">
        <Card variant="elevated">
          <div className="auth-card__header">
            <Badge variant="accent">Create Account</Badge>
            <h1 id="register-heading" className="auth-card__title">
              Join AZ Primary Drill
            </h1>
            <p className="text-secondary" style={{ marginBottom: 0, fontSize: 'var(--text-sm)' }}>
              Students and parents can register here. Teachers apply separately and require admin approval. Administrator accounts are not publicly registered.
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

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}>
            {ROLE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleRoleSelect(opt.value)}
                className={`form-input ${role === opt.value ? '' : ''}`.trim()}
                style={{
                  padding: 'var(--space-3)',
                  textAlign: 'left',
                  border: role === opt.value ? '2px solid var(--color-primary)' : '1px solid var(--color-border)',
                  background: role === opt.value ? 'var(--color-primary-soft)' : 'var(--color-surface)',
                  cursor: 'pointer',
                  borderRadius: 'var(--radius-md)',
                }}
                aria-pressed={role === opt.value}
              >
                <div style={{ fontWeight: 700, fontSize: 'var(--text-sm)' }}>{opt.label}</div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>{opt.desc}</div>
              </button>
            ))}
          </div>

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label className="form-label" htmlFor="reg-name">Full Name</label>
              <input
                id="reg-name" name="name" type="text"
                className={`form-input ${errors.name ? 'form-input--error' : ''}`.trim()}
                placeholder={role === USER_ROLES.PARENT ? 'e.g., Mrs. Ngozi Adeyemi' : 'e.g., Chinedu Okafor'}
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
                placeholder="e.g., name@example.com"
                value={form.email} onChange={handleChange}
                aria-invalid={Boolean(errors.email)}
              />
              {errors.email && <span className="form-error">{errors.email}</span>}
            </div>

            {role === USER_ROLES.PARENT && (
              <div className="form-field">
                <label className="form-label" htmlFor="reg-phone">Phone Number</label>
                <input
                  id="reg-phone" name="phone" type="tel"
                  className={`form-input ${errors.phone ? 'form-input--error' : ''}`.trim()}
                  placeholder="e.g., +234 801 234 5678"
                  value={form.phone} onChange={handleChange}
                  aria-invalid={Boolean(errors.phone)}
                />
                {errors.phone && <span className="form-error">{errors.phone}</span>}
              </div>
            )}

            {role === USER_ROLES.STUDENT && (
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
            )}

            {role !== USER_ROLES.TEACHER && (
              <div className="two-col-grid" style={{ gap: 'var(--space-3)' }}>
                <div className="form-field">
                  <label className="form-label" htmlFor="reg-password">Password</label>
                  <div className="auth-password-wrap">
                    <input
                      id="reg-password" name="password"
                      type={showPassword ? 'text' : 'password'}
                      className={`form-input ${errors.password ? 'form-input--error' : ''}`.trim()}
                      placeholder={role === USER_ROLES.PARENT ? 'Minimum 8 characters' : 'Minimum 6 characters'}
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
            )}

            {role === USER_ROLES.PARENT && (
              <label style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'flex-start', fontSize: 'var(--text-sm)' }}>
                <input type="checkbox" name="terms" checked={form.terms} onChange={(e) => { setForm((p) => ({...p, terms: e.target.checked})); if (errors.terms) setErrors((p)=>{const n={...p}; delete n.terms; return n;}); }} />
                <span>I agree to the platform terms and will use this account responsibly.</span>
              </label>
            )}
            {errors.terms && <span className="form-error">{errors.terms}</span>}

            {role === USER_ROLES.TEACHER && (
              <Alert variant="info" title="Teacher applications are reviewed">
                Teachers must submit a full application and be approved by an administrator before accessing the teacher dashboard.
              </Alert>
            )}

            <Button type="submit" variant="accent" size="lg" fullWidth disabled={isSubmitting}>
              <UserPlus size={18} aria-hidden="true" />
              {isSubmitting ? 'Please wait…' : submitLabel}
            </Button>
          </form>

          <div className="auth-switch-link">
            <span>Already have an account?</span>
            <Link to={ROUTES.LOGIN} style={{ fontWeight: 700 }}>Sign in here →</Link>
          </div>
        </Card>

        <div className="demo-panel">
          <Card>
            <Badge variant="primary">Secure Account</Badge>
            <h2 style={{ fontSize: 'var(--text-xl)', marginTop: 'var(--space-3)' }}>
              Server-backed authentication
            </h2>
            <p className="text-secondary" style={{ fontSize: 'var(--text-sm)' }}>
              Accounts are created on the AZ Primary Driller server. Passwords are hashed and sessions are managed securely with server-side cookies.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', fontSize: 'var(--text-sm)', color: 'var(--color-secondary-hover)', fontWeight: 700 }}>
              <ShieldCheck size={18} aria-hidden="true" />
              Administrator accounts are created by authorized admins only.
            </div>
          </Card>

          <Card>
            <Badge variant="accent">Other Portals</Badge>
            <h3 style={{ fontSize: 'var(--text-lg)', marginTop: 'var(--space-3)' }}>
              Need a different portal?
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', marginTop: 'var(--space-3)' }}>
              <Button to={ROUTES.TEACHER_REGISTER} variant="outline" fullWidth>Apply as a Teacher</Button>
              <Button to={ROUTES.PARENT_LOGIN} variant="outline" fullWidth>Parent Login</Button>
              <Button to={ROUTES.ADMIN_LOGIN} variant="outline" fullWidth>Administrator Login</Button>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}
