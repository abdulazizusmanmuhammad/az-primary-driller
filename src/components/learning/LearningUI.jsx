import Badge from '../ui/Badge';
import StateDisplay from '../ui/StateDisplay';

export function LearningPageHeader({ eyebrow, title, description, actions }) {
  return (
    <header className="learning-header">
      <div>
        {eyebrow && <Badge variant="primary">{eyebrow}</Badge>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="learning-actions">{actions}</div>}
    </header>
  );
}

export function LearningEmpty({ title, message }) {
  return (
    <div className="learning-empty">
      <StateDisplay type="empty" title={title} message={message} />
    </div>
  );
}
