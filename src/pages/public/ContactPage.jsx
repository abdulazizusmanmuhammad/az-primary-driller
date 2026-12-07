import { useState } from 'react';
import { Mail, MapPin, Send, Trash2 } from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { STORAGE_KEYS } from '../../utils/storage';
import './PublicPages.css';

const ENQUIRY_STORAGE_KEY = STORAGE_KEYS.CONTACT_ENQUIRIES;

function loadSavedEnquiries() {
  try {
    const raw = localStorage.getItem(ENQUIRY_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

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
  const [enquiries, setEnquiries] = useState(loadSavedEnquiries);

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
  }

  function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validateContactForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const entry = {
      id: `${Date.now()}`,
      name: form.name.trim(),
      email: form.email.trim(),
      role: form.role,
      message: form.message.trim(),
      createdAt: new Date().toLocaleString(),
    };

    const updated = [entry, ...enquiries].slice(0, 5);
    setEnquiries(updated);
    try {
      localStorage.setItem(ENQUIRY_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota errors in restricted browser modes
    }

    setSubmittedSuccess(true);
    setErrors({});
    setForm({
      name: '',
      email: '',
      role: 'Parent / Guardian',
      message: '',
    });
  }

  function handleClearEnquiries() {
    setEnquiries([]);
    try {
      localStorage.removeItem(ENQUIRY_STORAGE_KEY);
    } catch {
      // Ignore storage errors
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
              All fields are validated on the frontend. Submitted messages are saved locally in your
              browser&apos;s LocalStorage for prototype demonstration.
            </p>

            {submittedSuccess && (
              <div style={{ marginBottom: 'var(--space-4)' }}>
                <Alert variant="success" title="Message Recorded">
                  Thank you! Your message has been saved. For direct support, email{' '}
                  <a href="mailto:abdulazizusmanaum01@gmail.com">abdulazizusmanaum01@gmail.com</a>.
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
                <Button type="submit" variant="primary">
                  <Send size={16} aria-hidden="true" />
                  Submit Message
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
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 'var(--space-2)',
                }}
              >
                <h2 style={{ fontSize: 'var(--text-lg)', marginBottom: 0 }}>
                  Saved Local Messages ({enquiries.length})
                </h2>
                {enquiries.length > 0 && (
                  <Button variant="ghost" size="sm" onClick={handleClearEnquiries}>
                    <Trash2 size={14} aria-hidden="true" />
                    Clear
                  </Button>
                )}
              </div>

              {enquiries.length === 0 ? (
                <p
                  className="text-secondary"
                  style={{ fontSize: 'var(--text-sm)', marginTop: 'var(--space-3)', marginBottom: 0 }}
                >
                  No messages submitted in this browser yet. Submit the form to test LocalStorage
                  persistence.
                </p>
              ) : (
                <div className="saved-enquiries-list">
                  {enquiries.map((item) => (
                    <div key={item.id} className="saved-enquiry-item">
                      <div style={{ fontWeight: 700 }}>
                        {item.name} <span className="text-secondary">({item.role})</span>
                      </div>
                      <div className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
                        {item.email} · {item.createdAt}
                      </div>
                      <p style={{ marginTop: 'var(--space-2)', marginBottom: 0 }}>{item.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      </section>
    </>
  );
}
