import { useState } from 'react';
import { Mail, MapPin, Send } from 'lucide-react';
import { api } from '../../api/client';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import './PublicPages.css';

function validateContactForm(values) {
  const errors = {};
  if (!values.name.trim() || values.name.trim().length < 2) {
    errors.name = 'Please enter your full name (at least 2 characters).';
  }
  if (!values.email.trim()) {
    errors.email = 'Please enter an email address.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!values.role) {
    errors.role = 'Please choose who is contacting us.';
  }
  if (!values.message.trim() || values.message.trim().length < 10) {
    errors.message = 'Please write a message of at least 10 characters.';
  }
  return errors;
}

export default function ContactPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    role: 'Parent / Guardian',
    message: '',
  });
  const [errors, setErrors] = useState({});
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    if (submittedSuccess) {
      setSubmittedSuccess(false);
    }
    if (submitError) {
      setSubmitError('');
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validateContactForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');
    setSubmittedSuccess(false);
    try {
      await api.post('/api/contact', {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        role: form.role,
        message: form.message.trim(),
      });
      setSubmittedSuccess(true);
      setErrors({});
      setForm({
        name: '',
        email: '',
        role: 'Parent / Guardian',
        message: '',
      });
    } catch (error) {
      setSubmitError(
        error?.message || 'Could not send your message right now. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <Badge variant="primary">Contact &amp; Feedback</Badge>
          <h1 className="page-banner__title">Get in Touch with AZ Primary Drill</h1>
          <p className="page-banner__subtitle">
            Have curriculum suggestions, school onboarding questions, or feedback for Primary 1–5
            topics? Send a message below.
          </p>
        </div>
      </section>

      <section className="page-section">
        <div className="container contact-grid">
          <Card variant="elevated">
            <h2 style={{ fontSize: 'var(--text-xl)' }}>Send a Message</h2>
            <p className="text-secondary" style={{ fontSize: 'var(--text-sm)' }}>
              Share your question or feedback and our team will review it. Please provide a valid
              email address if you would like a reply.
            </p>

            {submittedSuccess && (
              <div style={{ marginBottom: 'var(--space-4)' }}>
                <Alert variant="success" title="Message Sent">
                  Thank you! Your message has been received. For urgent support, email{' '}
                  <a href="mailto:abdulazizusmanaum01@gmail.com">abdulazizusmanaum01@gmail.com</a>.
                </Alert>
              </div>
            )}

            {submitError && (
              <div style={{ marginBottom: 'var(--space-4)' }}>
                <Alert variant="error" title="Message Not Sent">
                  {submitError}
                </Alert>
              </div>
            )}

            <form className="form-stack" onSubmit={handleSubmit} noValidate>
              <div className="form-field">
                <label className="form-label" htmlFor="contact-name">
                  Full Name
                </label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  className={`form-input ${errors.name ? 'form-input--error' : ''}`.trim()}
                  placeholder="e.g., Amina Bello"
                  value={form.name}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'contact-name-error' : undefined}
                />
                {errors.name && (
                  <span id="contact-name-error" className="form-error">
                    {errors.name}
                  </span>
                )}
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="contact-email">
                  Email Address
                </label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  className={`form-input ${errors.email ? 'form-input--error' : ''}`.trim()}
                  placeholder="e.g., amina@example.com"
                  value={form.email}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'contact-email-error' : undefined}
                />
                {errors.email && (
                  <span id="contact-email-error" className="form-error">
                    {errors.email}
                  </span>
                )}
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="contact-role">
                  Your Role
                </label>
                <select
                  id="contact-role"
                  name="role"
                  className={`form-select ${errors.role ? 'form-select--error' : ''}`.trim()}
                  value={form.role}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.role)}
                >
                  <option value="Parent / Guardian">Parent / Guardian</option>
                  <option value="Primary School Teacher">Primary School Teacher</option>
                  <option value="School Administrator">School Administrator</option>
                  <option value="Curriculum Contributor">Curriculum Contributor</option>
                </select>
                {errors.role && <span className="form-error">{errors.role}</span>}
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="contact-message">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={4}
                  className={`form-textarea ${errors.message ? 'form-textarea--error' : ''}`.trim()}
                  placeholder="Tell us how we can support your pupils or school..."
                  value={form.message}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? 'contact-message-error' : undefined}
                />
                {errors.message && (
                  <span id="contact-message-error" className="form-error">
                    {errors.message}
                  </span>
                )}
              </div>

              <div>
                <Button type="submit" variant="primary" disabled={isSubmitting}>
                  <Send size={16} aria-hidden="true" />
                  {isSubmitting ? 'Sending…' : 'Submit Message'}
                </Button>
              </div>
            </form>
          </Card>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
            <Card>
              <h2 style={{ fontSize: 'var(--text-lg)' }}>Platform Support Info</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                  <Mail size={18} color="var(--color-primary)" aria-hidden="true" />
                  <a
                    href="mailto:abdulazizusmanaum01@gmail.com"
                    style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}
                  >
                    abdulazizusmanaum01@gmail.com
                  </a>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                  <MapPin size={18} color="var(--color-secondary)" aria-hidden="true" />
                  <span className="text-secondary" style={{ fontSize: 'var(--text-sm)' }}>
                    Serving Nigerian Primary Schools (Primary 1 – Primary 5)
                  </span>
                </div>
              </div>
            </Card>

            <Card>
              <h2 style={{ fontSize: 'var(--text-lg)' }}>Before You Send</h2>
              <p
                className="text-secondary"
                style={{ fontSize: 'var(--text-sm)', marginBottom: 0 }}
              >
                Include the pupil&apos;s class level and subject when asking about curriculum
                content. Do not include passwords or other sensitive account details in your
                message.
              </p>
            </Card>
          </div>
        </div>
      </section>
    </>
  );
}
