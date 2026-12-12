import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Send,
} from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { PRIMARY_CLASSES } from '../../data/curriculumPreview';
import { SUBJECT_CATALOG } from '../../data/curriculumPreview';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/routes';
import '../public/AuthPages.css';
import './RoleLoginPages.css';

const EXPERIENCE_OPTIONS = [
  'Less than 1 year',
  '1–3 years',
  '3–5 years',
  '5–10 years',
  'More than 10 years',
];

function validate(values) {
  const errors = {};
  if (!values.name.trim() || values.name.trim().length < 2) {
    errors.name = 'Please enter your full name (at least 2 characters).';
  }
  if (!values.email.trim()) {
    errors.email = 'Please enter your email address.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!values.phone.trim() || values.phone.trim().length < 7) {
    errors.phone = 'Please enter a valid phone number.';
  }
  if (!values.schoolName.trim() || values.schoolName.trim().length < 2) {
    errors.schoolName = 'Please enter your school name.';
  }
  if (!values.experience) {
    errors.experience = 'Please select your teaching experience.';
  }
  if (values.subjectsTaught.length === 0) {
    errors.subjectsTaught = 'Please select at least one subject you teach.';
  }
  if (values.classLevels.length === 0) {
    errors.classLevels = 'Please select at least one class level.';
  }
  if (!values.password || values.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }
  if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  return errors;
}

export default function TeacherRegisterPage() {
  const { applyAsTeacher } = useAuth();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    schoolName: '',
    experience: '',
    subjectsTaught: [],
    classLevels: [],
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => { const n = { ...prev }; delete n[name]; return n; });
    if (submitError) setSubmitError('');
  }

  function toggleArrayField(fieldName, value) {
    setForm((prev) => {
      const current = prev[fieldName];
      const next = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
      return { ...prev, [fieldName]: next };
    });
    if (errors[fieldName]) setErrors((prev) => { const n = { ...prev }; delete n[fieldName]; return n; });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const validationErrors = validate(form);
    if (Object.keys(validationErrors).length > 0) { setErrors(validationErrors); return; }

    const result = await applyAsTeacher(form);
    if (!result.ok) { setSubmitError(result.error); return; }
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <section className="role-login-page role-login-page--teacher" aria-label="Application submitted">
        <div className="container role-login-container">
          <Card variant="elevated" style={{ width: '100%', textAlign: 'center' }}>
            <div style={{ display: 'inline-flex', marginBottom: 'var(--space-4)' }}>
              <Clock size={48} color="var(--color-warning)" aria-hidden="true" />
            </div>
            <Badge variant="primary">Application Submitted</Badge>
            <h1 style={{ marginTop: 'var(--space-3)', fontSize: 'var(--text-2xl)' }}>
              Thank You! Your Application is Pending Review
            </h1>
            <p className="text-secondary">
              Your teacher application has been submitted successfully. An administrator will review
              your application and you will be notified of the decision.
            </p>
            <p className="text-secondary" style={{ fontSize: 'var(--text-sm)' }}>
              You can sign in to check your application status at any time. You will not be able to
              access the Teacher Dashboard until your application is approved.
            </p>
            <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'center', flexWrap: 'wrap', marginTop: 'var(--space-4)' }}>
              <Button to={ROUTES.TEACHER_LOGIN} variant="primary">
                Go to Teacher Login
              </Button>
              <Button to={ROUTES.HOME} variant="outline">
                Return to Home
              </Button>
            </div>
          </Card>
        </div>
      </section>
    );
  }

  return (
    <section className="role-login-page role-login-page--teacher" aria-labelledby="teacher-reg-heading">
      <div className="container" style={{ maxWidth: '720px', marginInline: 'auto', paddingBlock: 'var(--space-10)' }}>
        <div className="role-login-brand" style={{ marginBottom: 'var(--space-6)' }}>
          <div className="role-login-brand__icon role-login-brand__icon--teacher">
            <BookOpen size={36} aria-hidden="true" />
          </div>
          <div>
            <h1 id="teacher-reg-heading" className="role-login-brand__title">
              Teacher Application
            </h1>
            <p className="role-login-brand__subtitle">
              Apply to join AZ Primary Drill as an approved teacher
            </p>
          </div>
        </div>

        <Alert variant="info" title="Application Review Process" style={{ marginBottom: 'var(--space-6)' }}>
          After submitting, an administrator will review your application. You will be able to sign
          in and check your status at <Link to={ROUTES.TEACHER_LOGIN}>Teacher Login</Link>. Access
          to the Teacher Dashboard requires administrator approval.
        </Alert>

        <Card variant="elevated">
          {submitError && (
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <Alert variant="error" title="Submission Error">{submitError}</Alert>
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            {/* Personal Information */}
            <h2 style={{ fontSize: 'var(--text-lg)', marginBottom: 'var(--space-1)' }}>Personal Information</h2>

            <div className="two-col-grid" style={{ gap: 'var(--space-3)' }}>
              <div className="form-field">
                <label className="form-label" htmlFor="tr-name">Full Name</label>
                <input
                  id="tr-name" name="name" type="text"
                  className={`form-input ${errors.name ? 'form-input--error' : ''}`.trim()}
                  placeholder="e.g., Amaka Eze"
                  value={form.name} onChange={handleChange}
                />
                {errors.name && <span className="form-error">{errors.name}</span>}
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="tr-phone">Phone Number</label>
                <input
                  id="tr-phone" name="phone" type="tel"
                  className={`form-input ${errors.phone ? 'form-input--error' : ''}`.trim()}
                  placeholder="e.g., 08012345678"
                  value={form.phone} onChange={handleChange}
                />
                {errors.phone && <span className="form-error">{errors.phone}</span>}
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="tr-email">Email Address</label>
              <input
                id="tr-email" name="email" type="email"
                className={`form-input ${errors.email ? 'form-input--error' : ''}`.trim()}
                placeholder="e.g., amaka@example.com"
                value={form.email} onChange={handleChange}
              />
              {errors.email && <span className="form-error">{errors.email}</span>}
            </div>

            {/* Professional Information */}
            <h2 style={{ fontSize: 'var(--text-lg)', marginTop: 'var(--space-2)', marginBottom: 'var(--space-1)' }}>
              Professional Information
            </h2>

            <div className="form-field">
              <label className="form-label" htmlFor="tr-school">School Name</label>
              <input
                id="tr-school" name="schoolName" type="text"
                className={`form-input ${errors.schoolName ? 'form-input--error' : ''}`.trim()}
                placeholder="e.g., Bright Future Primary School"
                value={form.schoolName} onChange={handleChange}
              />
              {errors.schoolName && <span className="form-error">{errors.schoolName}</span>}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="tr-experience">Teaching Experience</label>
              <select
                id="tr-experience" name="experience"
                className={`form-select ${errors.experience ? 'form-select--error' : ''}`.trim()}
                value={form.experience} onChange={handleChange}
              >
                <option value="">— Select experience —</option>
                {EXPERIENCE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
              {errors.experience && <span className="form-error">{errors.experience}</span>}
            </div>

            {/* Subjects Taught */}
            <div className="form-field">
              <span className="form-label">Subjects You Teach</span>
              <p className="text-secondary" style={{ fontSize: 'var(--text-xs)', marginBottom: 'var(--space-2)' }}>
                Select all that apply.
              </p>
              <div className="role-choice-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))' }}>
                {SUBJECT_CATALOG.map((subj) => {
                  const selected = form.subjectsTaught.includes(subj.id);
                  return (
                    <button
                      key={subj.id} type="button"
                      className={`role-choice-btn ${selected ? 'role-choice-btn--active' : ''}`.trim()}
                      onClick={() => toggleArrayField('subjectsTaught', subj.id)}
                      aria-pressed={selected}
                    >
                      <span className="role-choice-btn__title">{subj.name}</span>
                    </button>
                  );
                })}
              </div>
              {errors.subjectsTaught && <span className="form-error">{errors.subjectsTaught}</span>}
            </div>

            {/* Class Levels */}
            <div className="form-field">
              <span className="form-label">Classes / Primary Levels Taught</span>
              <p className="text-secondary" style={{ fontSize: 'var(--text-xs)', marginBottom: 'var(--space-2)' }}>
                Select all classes you are qualified to teach.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                {PRIMARY_CLASSES.map((cls) => {
                  const selected = form.classLevels.includes(cls.id);
                  return (
                    <button
                      key={cls.id} type="button"
                      className={`role-choice-btn ${selected ? 'role-choice-btn--active' : ''}`.trim()}
                      style={{ flex: '0 0 auto', minWidth: '120px' }}
                      onClick={() => toggleArrayField('classLevels', cls.id)}
                      aria-pressed={selected}
                    >
                      <span className="role-choice-btn__title">{cls.name}</span>
                      <span className="role-choice-btn__desc">{cls.ageRange}</span>
                    </button>
                  );
                })}
              </div>
              {errors.classLevels && <span className="form-error">{errors.classLevels}</span>}
            </div>

            {/* Account Credentials */}
            <h2 style={{ fontSize: 'var(--text-lg)', marginTop: 'var(--space-2)', marginBottom: 'var(--space-1)' }}>
              Account Credentials
            </h2>

            <div className="two-col-grid" style={{ gap: 'var(--space-3)' }}>
              <div className="form-field">
                <label className="form-label" htmlFor="tr-password">Password</label>
                <div className="auth-password-wrap">
                  <input
                    id="tr-password" name="password"
                    type={showPassword ? 'text' : 'password'}
                    className={`form-input ${errors.password ? 'form-input--error' : ''}`.trim()}
                    placeholder="Minimum 8 characters"
                    value={form.password} onChange={handleChange}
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
                <label className="form-label" htmlFor="tr-confirm-password">Confirm Password</label>
                <input
                  id="tr-confirm-password" name="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  className={`form-input ${errors.confirmPassword ? 'form-input--error' : ''}`.trim()}
                  placeholder="Re-enter password"
                  value={form.confirmPassword} onChange={handleChange}
                />
                {errors.confirmPassword && <span className="form-error">{errors.confirmPassword}</span>}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-2)', padding: 'var(--space-3)', backgroundColor: 'var(--color-info-soft)', borderRadius: 'var(--radius-md)', fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>
              <CheckCircle2 size={16} color="var(--color-info)" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
              <span>
                Your application will be reviewed by an administrator. You will receive a pending
                status immediately and be notified when a decision is made.
              </span>
            </div>

            <Button type="submit" variant="primary" size="lg" fullWidth>
              <Send size={18} aria-hidden="true" />
              Submit Teacher Application
            </Button>
          </form>
        </Card>

        <p style={{ textAlign: 'center', fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', marginTop: 'var(--space-4)' }}>
          Already applied?{' '}
          <Link to={ROUTES.TEACHER_LOGIN} style={{ fontWeight: 700, color: 'var(--color-primary)' }}>
            Sign in to check your status →
          </Link>
        </p>
      </div>
    </section>
  );
}
