import Badge from './Badge';
import './SectionHeading.css';

export default function SectionHeading({
  eyebrow,
  eyebrowVariant = 'primary',
  title,
  subtitle,
  align = 'left',
  id,
}) {
  return (
    <div
      className={`ui-section-heading ${
        align === 'center' ? 'ui-section-heading--center' : ''
      }`.trim()}
    >
      {eyebrow && <Badge variant={eyebrowVariant}>{eyebrow}</Badge>}
      <h2 id={id} className="ui-section-heading__title">
        {title}
      </h2>
      {subtitle && <p className="ui-section-heading__subtitle">{subtitle}</p>}
    </div>
  );
}
