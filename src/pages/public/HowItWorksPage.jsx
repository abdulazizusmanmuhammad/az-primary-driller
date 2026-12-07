import { useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { ROUTES } from '../../utils/routes';
import './PublicPages.css';

const JOURNEYS = {
  Student: {
    subtitle: 'Simple, encouraging steps designed so even Primary 1 pupils can navigate with ease.',
    steps: [
      {
        title: 'Choose Your Class (Primary 1 – Primary 5)',
        detail: 'Pick your current primary school class to load age-appropriate subjects and topics.',
      },
      {
        title: 'Pick a Subject & Topic',
        detail: 'Select from 10 core subjects such as Mathematics, English, or Verbal Reasoning.',
      },
      {
        title: 'Practise or Take an Examination',
        detail:
          'Use Practice Mode for immediate hints and retries, or try a timed Examination / Mock Exam.',
      },
      {
        title: 'View Corrections & Collect Stars',
        detail:
          'Review every question with explanations, track your daily streak, and unlock badges.',
      },
    ],
  },
  Parent: {
    subtitle: 'Clear visibility into what your child is practising and where extra support helps.',
    steps: [
      {
        title: 'Open the Parent Dashboard',
        detail: 'View your linked children in one clean summary workspace.',
      },
      {
        title: 'Inspect Subject & Topic Charts',
        detail: 'Compare accuracy across subjects and spot topic strengths and weaknesses.',
      },
      {
        title: 'Review Examination History',
        detail: 'Check scores, grades, time used, and completed drills over time.',
      },
      {
        title: 'Guide Home Revision',
        detail: 'Encourage pupils to retry weak topics using untimed Practice Mode.',
      },
    ],
  },
  Teacher: {
    subtitle: 'Organised classroom tools to build drills, assign work, and evaluate pupil progress.',
    steps: [
      {
        title: 'Select Assigned Primary Classes',
        detail: 'Filter pupils and performance by Primary 1 to Primary 5 classes.',
      },
      {
        title: 'Add or Curate Questions',
        detail: 'Author 4-option multiple-choice questions with explanations and difficulty tags.',
      },
      {
        title: 'Create Assignments & Mock Exams',
        detail: 'Combine topics into structured practice assignments or timed assessments.',
      },
      {
        title: 'Analyse Class & Pupil Results',
        detail: 'Review student result tables and pinpoint class-wide learning gaps.',
      },
    ],
  },
  Administrator: {
    subtitle: 'Keep academic structures, user roles, and prototype data clean and well-organised.',
    steps: [
      {
        title: 'Manage All Four User Roles',
        detail: 'Oversee Student, Parent, Teacher, and Administrator profiles.',
      },
      {
        title: 'Maintain Classes, Subjects & Topics',
        detail: 'Ensure every curriculum unit maps cleanly inside the Class → Subject → Topic tree.',
      },
      {
        title: 'Govern the Question Bank & Exams',
        detail: 'Audit question quality, difficulty balance, and published examinations.',
      },
      {
        title: 'Monitor Platform Data & Demo Reset',
        detail: 'Inspect LocalStorage statistics or reset the demo dataset cleanly whenever needed.',
      },
    ],
  },
};

const ROLE_KEYS = Object.keys(JOURNEYS);

export default function HowItWorksPage() {
  const [activeRole, setActiveRole] = useState('Student');
  const current = JOURNEYS[activeRole];

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <Badge variant="accent">Step-by-Step Guide</Badge>
          <h1 className="page-banner__title">How AZ Primary Drill Works</h1>
          <p className="page-banner__subtitle">
            Switch between roles below to see the exact workflow from first visit to measurable
            academic progress.
          </p>
        </div>
      </section>

      <section className="page-section">
        <div className="container">
          <div className="filter-pills" role="tablist" aria-label="Select user role walkthrough">
            {ROLE_KEYS.map((role) => {
              const isSelected = role === activeRole;
              return (
                <button
                  key={role}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`filter-pill ${isSelected ? 'filter-pill--active' : ''}`.trim()}
                  onClick={() => setActiveRole(role)}
                >
                  {role} Journey
                </button>
              );
            })}
          </div>

          <p className="text-secondary" style={{ marginBottom: 'var(--space-6)', fontSize: 'var(--text-lg)' }}>
            {current.subtitle}
          </p>

          <div className="steps-grid" role="tabpanel">
            {current.steps.map((step, index) => (
              <Card key={step.title} className="step-card" variant="elevated">
                <span className="step-number">{index + 1}</span>
                <div>
                  <h2 style={{ fontSize: 'var(--text-lg)' }}>{step.title}</h2>
                  <p className="text-secondary" style={{ fontSize: 'var(--text-sm)', marginBottom: 0 }}>
                    {step.detail}
                  </p>
                </div>
              </Card>
            ))}
          </div>

          <Card style={{ marginTop: 'var(--space-8)' }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 'var(--space-4)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                <CheckCircle2 size={24} color="var(--color-secondary)" aria-hidden="true" />
                <div>
                  <h3 style={{ marginBottom: 'var(--space-1)', fontSize: 'var(--text-lg)' }}>
                    Frontend Prototype Notice
                  </h3>
                  <p className="text-secondary" style={{ marginBottom: 0, fontSize: 'var(--text-sm)' }}>
                    Interactive demo login, role portals, and examination engine are implemented
                    incrementally in Phases 3–11 using browser LocalStorage.
                  </p>
                </div>
              </div>
              <Button to={ROUTES.CONTACT} variant="primary">
                Send Us a Note
                <ArrowRight size={16} aria-hidden="true" />
              </Button>
            </div>
          </Card>
        </div>
      </section>
    </>
  );
}
