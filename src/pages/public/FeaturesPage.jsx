import { useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileSpreadsheet,
  FolderTree,
  Layers,
  Shield,
  Star,
  Target,
} from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import StateDisplay from '../../components/ui/StateDisplay';
import { ROUTES } from '../../utils/routes';
import './PublicPages.css';

const ROLE_FILTERS = ['All', 'Student', 'Parent', 'Teacher', 'Administrator'];

const FEATURE_ITEMS = [
  {
    title: 'Class → Subject → Topic Drill Flow',
    role: 'Student',
    badge: 'Student Learning',
    icon: Layers,
    description:
      'Simple navigation tailored for young pupils: pick Primary 1–5, choose from 10 subjects, and practise specific topics.',
  },
  {
    title: 'Practice & Timed Exam Modes',
    role: 'Student',
    badge: 'Exam Engine',
    icon: Clock,
    description:
      'Switch between untimed Practice Mode (instant explanations & retries), Timed Exams, Topic Challenges, and Multi-Topic Mock Exams.',
  },
  {
    title: 'Stars, Badges, Streaks & Goals',
    role: 'Student',
    badge: 'Gamification',
    icon: Star,
    description:
      'Encouraging educational rewards including daily learning goals, study streaks, learning points, and subject milestones.',
  },
  {
    title: 'Question-by-Question Corrections',
    role: 'Student',
    badge: 'Results Review',
    icon: CheckCircle2,
    description:
      'After every quiz, pupils see percentage score, grade, time used, unanswered items, and clear explanations for every question.',
  },
  {
    title: 'Linked Children & Oversight',
    role: 'Parent',
    badge: 'Parent Portal',
    icon: Target,
    description:
      'Monitor one or more linked children in a clean, professional dashboard without cluttering the child’s study space.',
  },
  {
    title: 'Visual Progress & Subject Charts',
    role: 'Parent',
    badge: 'Analytics',
    icon: BarChart3,
    description:
      'Review subject performance, examination history, improvement over time, and topic strengths vs weaknesses.',
  },
  {
    title: 'Structured Progress Reports',
    role: 'Parent',
    badge: 'Reports',
    icon: FileSpreadsheet,
    description:
      'Readable summaries of recent drills, accuracy trends, and recommended topics for home revision.',
  },
  {
    title: 'Question & Assignment Creation',
    role: 'Teacher',
    badge: 'Teacher Tools',
    icon: BookOpen,
    description:
      'Manage topic questions with difficulty levels, explanations, and assign focused class drills or mock tests.',
  },
  {
    title: 'Class & Student Performance Tables',
    role: 'Teacher',
    badge: 'Class Insights',
    icon: ClipboardCheck,
    description:
      'Organised tables for My Classes, Student Lists, Examination Management, and individual pupil result breakdowns.',
  },
  {
    title: 'User & Role Directory Control',
    role: 'Administrator',
    badge: 'Admin Portal',
    icon: Shield,
    description:
      'Manage Students, Parents, Teachers, and Administrators cleanly from a dedicated management dashboard.',
  },
  {
    title: 'Curriculum & Question Bank CRUD',
    role: 'Administrator',
    badge: 'Catalog Control',
    icon: FolderTree,
    description:
      'Organise Primary 1–5 classes, subjects, topics, examinations, and full question bank entries.',
  },
  {
    title: 'Platform Statistics & Demo Reset',
    role: 'Administrator',
    badge: 'Prototype Control',
    icon: Award,
    description:
      'Inspect live LocalStorage platform counts and restore clean demo seed data anytime with one click.',
  },
];

export default function FeaturesPage() {
  const [selectedRole, setSelectedRole] = useState('All');

  const visibleFeatures =
    selectedRole === 'All'
      ? FEATURE_ITEMS
      : FEATURE_ITEMS.filter((item) => item.role === selectedRole);

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <Badge variant="secondary">Platform Features</Badge>
          <h1 className="page-banner__title">Everything Needed for Primary 1–5 Mastery</h1>
          <p className="page-banner__subtitle">
            Filter platform capabilities by role to see how AZ Primary Drill supports pupils,
            parents, teachers, and school administrators.
          </p>
        </div>
      </section>

      <section className="page-section">
        <div className="container">
          <div className="filter-pills" role="tablist" aria-label="Filter features by role">
            {ROLE_FILTERS.map((role) => {
              const active = role === selectedRole;
              return (
                <button
                  key={role}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`filter-pill ${active ? 'filter-pill--active' : ''}`.trim()}
                  onClick={() => setSelectedRole(role)}
                >
                  {role === 'All' ? 'All Roles' : role}
                </button>
              );
            })}
          </div>

          {visibleFeatures.length === 0 ? (
            <StateDisplay
              type="empty"
              title="No matching features"
              message="Select another role tab to view features."
              actionLabel="Show All Features"
              onAction={() => setSelectedRole('All')}
            />
          ) : (
            <div className="three-col-grid">
              {visibleFeatures.map((feature) => {
                const Icon = feature.icon;
                return (
                  <Card key={feature.title} interactive>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: 'var(--space-3)',
                      }}
                    >
                      <Badge variant="primary">{feature.badge}</Badge>
                      <Icon size={20} color="var(--color-primary)" aria-hidden="true" />
                    </div>
                    <h2 style={{ fontSize: 'var(--text-lg)' }}>{feature.title}</h2>
                    <p className="text-secondary" style={{ fontSize: 'var(--text-sm)', marginBottom: 0 }}>
                      {feature.description}
                    </p>
                  </Card>
                );
              })}
            </div>
          )}

          <div style={{ marginTop: 'var(--space-8)', display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
            <Button to={ROUTES.HOW_IT_WORKS} variant="primary">
              See How It Works
            </Button>
            <Button to={ROUTES.CONTACT} variant="outline">
              Ask a Question
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
