import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';
import Button from './Button';
import './StateDisplay.css';

/**
 * Reusable loading, empty, and error state presenter for consistent UX across pages.
 */
export default function StateDisplay({
  type = 'empty',
  title,
  message,
  actionLabel,
  onAction,
}) {
  const isLoading = type === 'loading';
  const isError = type === 'error';

  const Icon = isLoading ? Loader2 : isError ? AlertTriangle : Inbox;

  return (
    <div
      className="ui-state"
      role={isError ? 'alert' : 'status'}
      aria-live="polite"
    >
      <div className={`ui-state__icon ${isError ? 'ui-state__icon--error' : ''}`.trim()}>
        <Icon size={26} className={isLoading ? 'ui-state__spin' : ''} aria-hidden="true" />
      </div>
      <h3 className="ui-state__title">{title}</h3>
      {message && <p className="ui-state__message">{message}</p>}
      {actionLabel && onAction && (
        <Button variant={isError ? 'primary' : 'outline'} size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
