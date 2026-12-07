import './Card.css';

/**
 * Reusable surface container supporting standard, playful, elevated, and interactive variants.
 */
export default function Card({
  as: Component = 'div',
  variant = 'default',
  interactive = false,
  compact = false,
  className = '',
  children,
  ...rest
}) {
  const classes = [
    'ui-card',
    variant !== 'default' ? `ui-card--${variant}` : '',
    interactive ? 'ui-card--interactive' : '',
    compact ? 'ui-card--compact' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Component className={classes} {...rest}>
      {children}
    </Component>
  );
}
