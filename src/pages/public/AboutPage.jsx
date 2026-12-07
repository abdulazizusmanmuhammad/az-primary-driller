import { ArrowRight, BookOpen, Heart, Lock, ShieldCheck, Sparkles, Users } from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { ROUTES } from '../../utils/routes';
import './PublicPages.css';

const HIERARCHY_STEPS = ['Class (Primary 1–5)', 'Subject (10 Core)', 'Topic', 'Question & Explanation'];

export default function AboutPage() {
  return (
    <>
      <section className="page-banner">
        <div className="container">
          <Badge variant="primary">About AZ Primary Drill</Badge>
          <h1 className="page-banner__title">
            Helping Every Nigerian Primary Pupil Learn with Confidence
          </h1>
          <p className="page-banner__subtitle">
            AZ Primary Drill is a free educational platform built to make daily study engaging for
            Primary 1 to Primary 5 pupils while equipping parents and teachers with clear insight into
            academic progress.
          </p>
        </div>
      </section>

      <section className="page-section">
        <div className="container">
          <div className="two-col-grid">
            <Card variant="playful">
              <Badge variant="accent">Our Mission</Badge>
              <h2 style={{ marginTop: 'var(--space-3)' }}>Accessible, Encouraging Daily Revision</h2>
              <p className="text-secondary">
                Young learners thrive when practice feels safe, colourful, and rewarding. Rather than
                overwhelming pupils with dense text, AZ Primary Drill breaks subjects into clear
                topics with instant explanations and gentle encouragement.
              </p>
              <p className="text-secondary" style={{ marginBottom: 0 }}>
                Whether revising Mathematics fractions in Primary 3 or preparing for Primary 5 Common
                Entrance reasoning papers, pupils can practise at their own pace or try timed mock
                examinations.
              </p>
            </Card>

            <Card>
              <Badge variant="secondary">Structured Curriculum</Badge>
              <h2 style={{ marginTop: 'var(--space-3)' }}>Class → Subject → Topic → Question</h2>
              <p className="text-secondary">
                Every question on AZ Primary Drill belongs to a clear academic hierarchy so teachers
                and parents can pinpoint exact strengths and revision needs.
              </p>
              <div className="hierarchy-flow" aria-label="Academic question hierarchy">
                {HIERARCHY_STEPS.map((step, idx) => (
                  <div key={step} style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    <span className="hierarchy-node">{step}</span>
                    {idx < HIERARCHY_STEPS.length - 1 && (
                      <ArrowRight size={16} color="var(--color-text-secondary)" aria-hidden="true" />
                    )}
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <div className="three-col-grid" style={{ marginTop: 'var(--space-8)' }}>
            <Card>
              <Sparkles size={24} color="var(--color-primary)" aria-hidden="true" />
              <h3 style={{ marginTop: 'var(--space-3)' }}>Child-Friendly Hybrid UI</h3>
              <p className="text-secondary" style={{ marginBottom: 0 }}>
                Pupils experience big, friendly controls, stars, and milestone badges, while parents,
                teachers, and administrators use crisp, distraction-free dashboards.
              </p>
            </Card>

            <Card>
              <Users size={24} color="var(--color-secondary)" aria-hidden="true" />
              <h3 style={{ marginTop: 'var(--space-3)' }}>Built for Families &amp; Schools</h3>
              <p className="text-secondary" style={{ marginBottom: 0 }}>
                Four dedicated roles—Student, Parent, Teacher, and Administrator—work together on one
                consistent academic catalog.
              </p>
            </Card>

            <Card>
              <Heart size={24} color="#EC4899" aria-hidden="true" />
              <h3 style={{ marginTop: 'var(--space-3)' }}>100% Free Educational Focus</h3>
              <p className="text-secondary" style={{ marginBottom: 0 }}>
                Designed as a free study companion covering Mathematics, English, Science, Civic,
                Reasoning, Computing, CRS/IRS, and Nigerian Languages.
              </p>
            </Card>
          </div>

          <div style={{ marginTop: 'var(--space-8)' }}>
            <Alert variant="info" title="Prototype Privacy & Examination Notice">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                <span>
                  <Lock size={14} style={{ display: 'inline', marginRight: 6 }} aria-hidden="true" />
                  AZ Primary Drill runs strictly in your browser using LocalStorage for demonstration
                  data. No sensitive personal information or real children&apos;s private records are
                  collected or transmitted to external servers.
                </span>
                <span>
                  <ShieldCheck size={14} style={{ display: 'inline', marginRight: 6 }} aria-hidden="true" />
                  Answer validation and examination scoring are client-side learning demonstrations,
                  not secure official school or national examinations.
                </span>
              </div>
            </Alert>
          </div>

          <div style={{ marginTop: 'var(--space-8)', display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
            <Button to={ROUTES.FEATURES} variant="primary">
              <BookOpen size={16} aria-hidden="true" />
              Explore Features
            </Button>
            <Button to={ROUTES.CONTACT} variant="outline">
              Send Feedback
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
