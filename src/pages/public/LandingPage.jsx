import { useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  Compass,
  GraduationCap,
  Layers,
  Shield,
  Sparkles,
  Star,
  Target,
  Users,
} from 'lucide-react';
import HeroIllustration from '../../components/illustrations/HeroIllustration';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import SectionHeading from '../../components/ui/SectionHeading';
import SubjectIcon from '../../components/ui/SubjectIcon';
import { PRIMARY_CLASSES, SUBJECT_CATALOG } from '../../data/curriculumPreview';
import { ROUTES } from '../../utils/routes';
import './LandingPage.css';

const PLATFORM_FACTS = [
  { value: 'P1 – P5', label: 'Primary Classes' },
  { value: '10', label: 'Core Subjects' },
  { value: '4', label: 'Quiz & Exam Modes' },
  { value: '4', label: 'User Portals' },
];

const LEARNING_MODES = [
  {
    title: 'Practice Mode',
    description:
      'Untimed topic practice with instant answer feedback, child-friendly explanations, and unlimited retries.',
    icon: Sparkles,
    color: '#2563EB',
    bg: '#EFF6FF',
    badge: 'No Time Limit',
  },
  {
    title: 'Examination Mode',
    description:
      'Timed quizzes with question number indicators, countdown timer, review confirmation, and automatic submission.',
    icon: Clock,
    color: '#10B981',
    bg: '#ECFDF5',
    badge: 'Timed Exam',
  },
  {
    title: 'Topic Challenge',
    description:
      'Pick any individual topic inside a subject to build mastery and unlock milestone badges.',
    icon: Target,
    color: '#D97706',
    bg: '#FEFCE8',
    badge: 'Focused Drill',
  },
  {
    title: 'Mock Examination',
    description:
      'Randomized questions combined across multiple topics with configurable settings for term prep.',
    icon: BookOpenCheck,
    color: '#8B5CF6',
    bg: '#F5F3FF',
    badge: 'Multi-Topic',
  },
];

const ROLE_HIGHLIGHTS = [
  {
    role: 'For Pupils (Playful UI)',
    badge: 'Student Portal',
    badgeVariant: 'accent',
    icon: Star,
    summary:
      'Colourful cards, large buttons, stars, streaks, and encouraging feedback built for young learners.',
    bullets: [
      'Simple Primary 1–5 class & subject selection',
      'Earn stars, learning points, and achievement badges',
      'Review step-by-step explanations after every quiz',
    ],
  },
  {
    role: 'For Parents & Teachers',
    badge: 'Analytics & Oversight',
    badgeVariant: 'secondary',
    icon: BarChart3,
    summary:
      'Clean dashboards with visual charts, topic strengths & weaknesses, and organised progress tables.',
    bullets: [
      'Track linked children and exam history trends',
      'Create custom questions, assignments & mock exams',
      'Identify weak topics early for guided revision',
    ],
  },
  {
    role: 'For Administrators',
    badge: 'Platform Control',
    badgeVariant: 'primary',
    icon: Shield,
    summary:
      'Structured management tools to keep classes, subjects, topics, question banks, and demo users organised.',
    bullets: [
      'Manage Student, Parent, Teacher & Admin accounts',
      'Curate Class → Subject → Topic → Question hierarchy',
      'Inspect platform-wide usage and reset demo data cleanly',
    ],
  },
];

export default function LandingPage() {
  const [selectedClassId, setSelectedClassId] = useState(PRIMARY_CLASSES[0].id);
  const activeClass =
    PRIMARY_CLASSES.find((cls) => cls.id === selectedClassId) || PRIMARY_CLASSES[0];

  return (
    <>
      {/* Hero Section */}
      <section className="hero-section" aria-labelledby="hero-heading">
        <div className="container hero-grid">
          <div>
            <Badge variant="accent">
              <Sparkles size={14} aria-hidden="true" />
              Free Platform for Nigerian Primary Pupils
            </Badge>
            <h1 id="hero-heading" className="hero-title">
              Smart Daily Practice for{' '}
              <span className="hero-title__highlight">Primary 1 to Primary 5</span>
            </h1>
            <p className="hero-subtitle">
              AZ Primary Drill helps pupils master Nigerian primary school subjects through
              interactive quizzes, timed mock examinations, and motivating rewards — while giving
              parents and teachers clear progress insights.
            </p>
            <div className="hero-actions">
              <Button to={ROUTES.FEATURES} variant="primary" size="lg">
                Explore Platform Features
                <ArrowRight size={18} aria-hidden="true" />
              </Button>
              <Button to={ROUTES.HOW_IT_WORKS} variant="outline" size="lg">
                <Compass size={18} aria-hidden="true" />
                See How It Works
              </Button>
            </div>

            <div className="hero-facts" aria-label="Platform structure summary">
              {PLATFORM_FACTS.map((fact) => (
                <div key={fact.label} className="hero-fact-pill">
                  <span className="hero-fact-pill__value">{fact.value}</span>
                  <span className="hero-fact-pill__label">{fact.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="hero-visual">
            <HeroIllustration />
          </div>
        </div>
      </section>

      {/* Interactive Class Selector Preview */}
      <section className="landing-section" aria-labelledby="classes-heading">
        <div className="container">
          <SectionHeading
            id="classes-heading"
            eyebrow="Academic Levels"
            eyebrowVariant="primary"
            title="Built for Every Stage from Primary 1 to Primary 5"
            subtitle="Select a class level below to preview its learning focus and sample curriculum topics."
            align="center"
          />

          <div className="class-tabs" role="tablist" aria-label="Primary school classes">
            {PRIMARY_CLASSES.map((cls) => {
              const isSelected = cls.id === activeClass.id;
              return (
                <button
                  key={cls.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`class-tab-btn ${isSelected ? 'class-tab-btn--active' : ''}`.trim()}
                  onClick={() => setSelectedClassId(cls.id)}
                >
                  <GraduationCap size={17} aria-hidden="true" />
                  {cls.name}
                </button>
              );
            })}
          </div>

          <Card variant="playful" className="class-preview-card" role="tabpanel">
            <div>
              <Badge variant="secondary">{activeClass.ageRange}</Badge>
              <h3 style={{ fontSize: 'var(--text-2xl)', marginTop: 'var(--space-3)' }}>
                {activeClass.name} Focus Areas
              </h3>
              <p className="text-secondary" style={{ marginBottom: 'var(--space-4)' }}>
                {activeClass.focus}
              </p>
              <Button to={ROUTES.HOW_IT_WORKS} variant="outline" size="sm">
                <Layers size={15} aria-hidden="true" />
                See Class → Topic Flow
              </Button>
            </div>

            <div>
              <h4 style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>
                Sample Topics Covered
              </h4>
              <div className="class-topics-list">
                {activeClass.sampleTopics.map((topic) => (
                  <div key={topic} className="class-topic-chip">
                    <CheckCircle2 size={16} color="var(--color-secondary)" aria-hidden="true" />
                    <span>{topic}</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* 10 Core Subjects Grid */}
      <section className="landing-section landing-section--alt" aria-labelledby="subjects-heading">
        <div className="container">
          <SectionHeading
            id="subjects-heading"
            eyebrow="10 Core Subjects"
            eyebrowVariant="secondary"
            title="Complete Nigerian Primary Subject Coverage"
            subtitle="Every question is structured cleanly by Class → Subject → Topic → Question with step-by-step explanations."
            align="center"
          />

          <div className="subjects-grid">
            {SUBJECT_CATALOG.map((subject) => (
              <Card key={subject.id} interactive compact className="subject-card">
                <div
                  className="subject-card__icon"
                  style={{ backgroundColor: subject.bg, color: subject.color }}
                >
                  <SubjectIcon iconName={subject.iconName} size={24} color={subject.color} />
                </div>
                <h3 className="subject-card__title">{subject.name}</h3>
                <p className="subject-card__desc">{subject.shortDesc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Four Quiz & Exam Modes */}
      <section className="landing-section" aria-labelledby="modes-heading">
        <div className="container">
          <SectionHeading
            id="modes-heading"
            eyebrow="Interactive Exam Engine"
            eyebrowVariant="accent"
            title="Four Ways Pupils Practise and Test Readiness"
            subtitle="From stress-free untimed learning to realistic countdown mock examinations."
            align="center"
          />

          <div className="modes-grid">
            {LEARNING_MODES.map((mode) => {
              const Icon = mode.icon;
              return (
                <Card key={mode.title} interactive>
                  <div
                    className="mode-card__icon"
                    style={{ backgroundColor: mode.bg, color: mode.color }}
                  >
                    <Icon size={24} aria-hidden="true" />
                  </div>
                  <Badge variant="neutral">{mode.badge}</Badge>
                  <h3 style={{ fontSize: 'var(--text-lg)', marginTop: 'var(--space-3)' }}>
                    {mode.title}
                  </h3>
                  <p className="text-secondary" style={{ fontSize: 'var(--text-sm)', marginBottom: 0 }}>
                    {mode.description}
                  </p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Hybrid Design System for 4 Roles */}
      <section className="landing-section landing-section--alt" aria-labelledby="roles-heading">
        <div className="container">
          <SectionHeading
            id="roles-heading"
            eyebrow="Hybrid Design System"
            eyebrowVariant="primary"
            title="Tailored Experience for Pupils, Parents, Teachers & Admins"
            subtitle="Young learners get a bright, encouraging interface while adults get clean dashboards, charts, and organised reports."
            align="center"
          />

          <div className="roles-grid">
            {ROLE_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.role} variant="elevated">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 'var(--space-3)',
                    }}
                  >
                    <Badge variant={item.badgeVariant}>{item.badge}</Badge>
                    <Icon size={20} color="var(--color-primary)" aria-hidden="true" />
                  </div>
                  <h3 style={{ fontSize: 'var(--text-xl)' }}>{item.role}</h3>
                  <p className="text-secondary" style={{ fontSize: 'var(--text-sm)', marginBottom: 0 }}>
                    {item.summary}
                  </p>
                  <ul className="role-bullets">
                    {item.bullets.map((bullet) => (
                      <li key={bullet}>
                        <Award size={16} color="var(--color-secondary)" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="landing-section" aria-label="Get started with AZ Primary Drill">
        <div className="container">
          <div className="cta-banner">
            <div>
              <h2 className="cta-banner__title">Ready to Support Confident Primary Learning?</h2>
              <p className="cta-banner__text">
                Explore how AZ Primary Drill works for families and schools, or send us questions
                and curriculum feedback anytime.
              </p>
            </div>
            <div className="cta-banner__actions">
              <Button to={ROUTES.HOW_IT_WORKS} variant="accent" size="lg">
                <Users size={18} aria-hidden="true" />
                How It Works
              </Button>
              <Button to={ROUTES.CONTACT} variant="outline" size="lg">
                Contact Us
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
