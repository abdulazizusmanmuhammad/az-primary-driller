import './ProgressBar.css';

export default function ProgressBar({
  value = 0,
  max = 100,
  label,
  valueText,
  color = 'var(--color-primary)',
  size = 'md',
}) {
  const safeMax = max > 0 ? max : 100;
  const pct = Math.min(100, Math.max(0, Math.round((value / safeMax) * 100)));

  return (
    <div className="ui-progress">
      {(label || valueText) && (
        <div className="ui-progress__header">
          <span>{label}</span>
          <span>{valueText ?? `${pct}%`}</span>
        </div>
      )}
      <div
        className={`ui-progress__track ${size === 'lg' ? 'ui-progress__track--lg' : ''}`.trim()}
        role="progressbar"
        aria-label={label || 'Progress'}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="ui-progress__fill"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
