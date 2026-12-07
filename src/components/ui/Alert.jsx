import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import './Alert.css';

const ALERT_ICONS = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: AlertCircle,
};

export default function Alert({ variant = 'info', title, children, className = '' }) {
  const Icon = ALERT_ICONS[variant] || Info;
  const role = variant === 'error' ? 'alert' : 'status';

  return (
    <div role={role} className={`ui-alert ui-alert--${variant} ${className}`.trim()}>
      <Icon size={18} className="ui-alert__icon" aria-hidden="true" />
      <div className="ui-alert__content">
        {title && <div className="ui-alert__title">{title}</div>}
        <div>{children}</div>
      </div>
    </div>
  );
}
