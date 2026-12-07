import './Badge.css';

export default function Badge({ children, variant = 'primary', className = '' }) {
  return <span className={`ui-badge ui-badge--${variant} ${className}`.trim()}>{children}</span>;
}
