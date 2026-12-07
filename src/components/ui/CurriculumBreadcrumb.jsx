import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export default function CurriculumBreadcrumb({ items = [] }) {
  return (
    <nav className="curriculum-breadcrumb" aria-label="Curriculum breadcrumb">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <Fragment key={item.label}>
            {isLast || !item.to ? (
              <span className="curriculum-breadcrumb__current" aria-current={isLast ? 'page' : undefined}>
                {item.label}
              </span>
            ) : (
              <Link to={item.to} className="curriculum-breadcrumb__link">
                {item.label}
              </Link>
            )}
            {!isLast && <ChevronRight size={15} color="var(--color-text-muted)" aria-hidden="true" />}
          </Fragment>
        );
      })}
    </nav>
  );
}
