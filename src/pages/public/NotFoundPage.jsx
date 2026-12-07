import { ArrowLeft, SearchX } from 'lucide-react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { ROUTES } from '../../utils/routes';

export default function NotFoundPage() {
  return (
    <section className="page-section">
      <div className="container" style={{ maxWidth: '560px' }}>
        <Card variant="playful" style={{ textAlign: 'center' }}>
          <div style={{ display: 'inline-flex', marginBottom: 'var(--space-3)' }}>
            <SearchX size={42} color="var(--color-primary)" aria-hidden="true" />
          </div>
          <h1>Page Not Found</h1>
          <p className="text-secondary">
            The page you tried to visit does not exist or the web address is incorrect.
          </p>
          <Button to={ROUTES.HOME} variant="primary">
            <ArrowLeft size={16} aria-hidden="true" />
            Return Home
          </Button>
        </Card>
      </div>
    </section>
  );
}
