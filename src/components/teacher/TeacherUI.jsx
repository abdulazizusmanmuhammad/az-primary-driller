/* eslint-disable react-refresh/only-export-components */
import { API_BASE_URL } from '../../api/client';
import Alert from '../ui/Alert';
import Badge from '../ui/Badge';
import Card from '../ui/Card';
import StateDisplay from '../ui/StateDisplay';
import './TeacherUI.css';

export function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <header className="teacher-page-header">
      <div>
        {eyebrow && <Badge variant="primary">{eyebrow}</Badge>}
        <h1>{title}</h1>
        {description && <p className="text-secondary">{description}</p>}
      </div>
      {actions && <div className="teacher-page-header__actions">{actions}</div>}
    </header>
  );
}

export function StatCard({ label, value, hint, tone = 'primary', icon: Icon }) {
  return (
    <Card className={`teacher-stat teacher-stat--${tone}`}>
      <div className="teacher-stat__top">
        <span>{label}</span>
        {Icon && <Icon size={20} aria-hidden="true" />}
      </div>
      <strong>{value}</strong>
      {hint && <span className="teacher-stat__hint">{hint}</span>}
    </Card>
  );
}

const STATUS_VARIANTS = {
  published: 'secondary',
  scheduled: 'info',
  draft: 'neutral',
  closed: 'danger',
  submitted: 'info',
  late: 'warning',
  in_progress: 'neutral',
  not_started: 'neutral',
  under_review: 'warning',
  graded: 'secondary',
  returned_for_correction: 'danger',
  present: 'secondary',
  absent: 'danger',
  completed: 'secondary',
  cancelled: 'danger',
  online: 'info',
  physical: 'neutral',
  exam: 'warning',
};

export function StatusBadge({ status }) {
  if (!status) return <Badge variant="neutral">Not recorded</Badge>;
  const normalized = String(status).toLowerCase();
  return (
    <Badge variant={STATUS_VARIANTS[normalized] || 'neutral'}>
      {normalized.replaceAll('_', ' ')}
    </Badge>
  );
}

export function QueryState({ isLoading, error, isEmpty, emptyTitle, emptyMessage, children }) {
  if (isLoading) {
    return <StateDisplay type="loading" title="Loading classroom data…" />;
  }

  if (error) {
    const isAuthError = error.status === 401 || error.status === 403;
    return (
      <Alert variant="error" title={isAuthError ? 'Backend sign-in required' : 'Could not load data'}>
        {isAuthError
          ? 'Your browser session is not connected to the classroom API. Sign out and sign in again with the teacher demo account.'
          : error.message || 'Please try again.'}
      </Alert>
    );
  }

  if (isEmpty) {
    return <StateDisplay type="empty" title={emptyTitle || 'Nothing here yet'} message={emptyMessage} />;
  }

  return children;
}

export function formatDate(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}

export function formatDateTime(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
}

export function formatTime(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-NG', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
}

export function toDateTimeInput(value) {
  if (!value) return '';
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function toIsoOrNull(value) {
  return value ? new Date(value).toISOString() : null;
}

export function fileSize(bytes) {
  if (!bytes && bytes !== 0) return '—';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function apiFileUrl(path) {
  return `${API_BASE_URL}${path}`;
}

export function FileLinks({ files, urlFor, kind = 'file' }) {
  if (!files?.length) return <span className="text-secondary">No files</span>;

  return (
    <div className="teacher-file-links">
      {files.map((file) => (
        <a key={file.id} href={urlFor(file)} target="_blank" rel="noreferrer">
          {file.fileName || file.title || kind} <span>({fileSize(file.sizeBytes)})</span>
        </a>
      ))}
    </div>
  );
}
