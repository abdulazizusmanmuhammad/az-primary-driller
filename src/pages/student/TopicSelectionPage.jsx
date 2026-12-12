import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpenCheck,
  Clock,
  Search,
  Sparkles,
  Target,
} from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import CurriculumBreadcrumb from '../../components/ui/CurriculumBreadcrumb';
import StateDisplay from '../../components/ui/StateDisplay';
import SubjectIcon from '../../components/ui/SubjectIcon';
import { useAuth } from '../../hooks/useAuth';
import { useCurriculum } from '../../hooks/useCurriculum';
import { ROUTES } from '../../utils/routes';
import '../public/PublicPages.css';
import './StudentPages.css';
import './CurriculumPages.css';

const DIFFICULTY_FILTERS = ['All', 'Beginner', 'Intermediate', 'Challenge'];

const DIFFICULTY_BADGES = {
  Beginner: 'secondary',
  Intermediate: 'primary',
  Challenge: 'accent',
};

export default function TopicSelectionPage() {
  const { classId: routeClassId, subjectId: routeSubjectId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { classes, subjects, getTopicsFor } = useCurriculum();

  const [difficulty, setDifficulty] = useState('All');
  const [query, setQuery] = useState('');
  const [selectedTopicId, setSelectedTopicId] = useState(null);

  const targetClassId = routeClassId || currentUser?.classId || classes[0]?.id;
  const targetSubjectId = routeSubjectId || subjects[0]?.id;

  const activeClass = classes.find((cls) => cls.id === targetClassId);
  const activeSubject = subjects.find((subj) => subj.id === targetSubjectId);

  if (!activeClass || !activeSubject) {
    return (
      <StateDisplay
        type="error"
        title="Class or Subject Not Found"
        message="We could not locate that class or subject combination. Choose a valid subject below."
        actionLabel="Browse Subjects"
        onAction={() => navigate(ROUTES.STUDENT_SUBJECTS)}
      />
    );
  }

  const subjectTopics = getTopicsFor(activeClass.id, activeSubject.id);
  const normalizedQuery = query.trim().toLowerCase();

  const filteredTopics = subjectTopics.filter((topic) => {
    const matchesDiff = difficulty === 'All' || topic.difficulty === difficulty;
    const matchesQuery =
      topic.title.toLowerCase().includes(normalizedQuery) ||
      topic.description.toLowerCase().includes(normalizedQuery);
    return matchesDiff && matchesQuery;
  });

  const activeTopic =
    filteredTopics.find((t) => t.id === selectedTopicId) || filteredTopics[0] || null;

  return (
    <div className="student-stack">
      <Card variant="playful" className="curriculum-header-card">
        <CurriculumBreadcrumb
          items={[
            { label: 'Learning Hub', to: ROUTES.STUDENT_DASHBOARD },
            { label: activeClass.name, to: `${ROUTES.STUDENT_SUBJECTS}/${activeClass.id}` },
            { label: activeSubject.name },
          ]}
        />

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
            <div
              className="student-subject-card__icon"
              style={{ backgroundColor: activeSubject.bg, color: activeSubject.color }}
            >
              <SubjectIcon iconName={activeSubject.iconName} size={26} color={activeSubject.color} />
            </div>
            <div>
              <Badge variant="accent">Step 3 of 3 · Topic Selection</Badge>
              <h1 style={{ marginTop: 'var(--space-1)', marginBottom: 2 }}>
                {activeClass.name} — {activeSubject.name}
              </h1>
              <p className="text-secondary" style={{ marginBottom: 0, fontSize: 'var(--text-sm)' }}>
                {activeSubject.shortDesc}
              </p>
            </div>
          </div>

          <Button to={`${ROUTES.STUDENT_SUBJECTS}/${activeClass.id}`} variant="outline" size="sm">
            <ArrowLeft size={15} aria-hidden="true" />
            Change Subject
          </Button>
        </div>
      </Card>

      {/* Filters & Search */}
      <div className="curriculum-toolbar">
        <div className="filter-pills" style={{ marginBottom: 0 }} role="tablist" aria-label="Filter by difficulty">
          {DIFFICULTY_FILTERS.map((level) => (
            <button
              key={level}
              type="button"
              role="tab"
              aria-selected={difficulty === level}
              className={`filter-pill ${difficulty === level ? 'filter-pill--active' : ''}`.trim()}
              onClick={() => setDifficulty(level)}
            >
              {level === 'All' ? 'All Levels' : level}
            </button>
          ))}
        </div>

        <div className="curriculum-search">
          <Search size={16} className="curriculum-search__icon" aria-hidden="true" />
          <input
            type="search"
            className="curriculum-search__input"
            placeholder="Search topics..."
            aria-label="Search topics"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {filteredTopics.length === 0 ? (
        <StateDisplay
          type="empty"
          title="No matching topics found"
          message="Try clearing your search or choosing All Levels to view every topic in this subject."
          actionLabel="Reset Filters"
          onAction={() => {
            setDifficulty('All');
            setQuery('');
          }}
        />
      ) : (
        <>
          <div className="topics-grid">
            {filteredTopics.map((topic) => {
              const isSelected = activeTopic?.id === topic.id;
              return (
                <Card
                  key={topic.id}
                  interactive
                  className={`topic-card ${isSelected ? 'topic-card--selected' : ''}`.trim()}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
                    <Badge variant={DIFFICULTY_BADGES[topic.difficulty] || 'neutral'}>
                      {topic.difficulty}
                    </Badge>
                    <span className="topic-card__meta">
                      <Clock size={14} aria-hidden="true" />
                      ~{topic.estimatedMinutes} mins
                    </span>
                  </div>

                  <div>
                    <h2 style={{ fontSize: 'var(--text-lg)', marginBottom: 4 }}>{topic.title}</h2>
                    <p className="text-secondary" style={{ fontSize: 'var(--text-sm)', marginBottom: 0 }}>
                      {topic.description}
                    </p>
                  </div>

                  <div className="class-card__footer">
                    <Button
                      variant={isSelected ? 'primary' : 'outline'}
                      size="sm"
                      onClick={() => setSelectedTopicId(topic.id)}
                    >
                      {isSelected ? 'Selected Topic' : 'Preview Topic'}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>

          {activeTopic && (
            <Card className="subject-spotlight" aria-live="polite">
              <Badge variant="primary">Selected Topic Study Plan</Badge>
              <h2 style={{ fontSize: 'var(--text-xl)', marginTop: 'var(--space-2)' }}>
                {activeTopic.title}
              </h2>
              <p className="text-secondary" style={{ marginBottom: 0, fontSize: 'var(--text-sm)' }}>
                <strong>Learning Objective:</strong> {activeTopic.learningObjective}
              </p>

              <div className="topic-modes-grid">
                <div className="topic-mode-box">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', fontWeight: 700 }}>
                    <Sparkles size={17} color="var(--color-primary)" aria-hidden="true" />
                    Practice Mode
                  </div>
                  <p className="text-secondary" style={{ fontSize: 'var(--text-xs)', marginBottom: 0 }}>
                    Untimed learning with instant feedback and explanations.
                  </p>
                  <Button
                    to={ROUTES.STUDENT_PRACTICE.replace(':classId', activeClass.id)
                      .replace(':subjectId', activeSubject.id)
                      .replace(':topicId', activeTopic.id)}
                    variant="primary"
                    size="sm"
                  >
                    Start Practice
                  </Button>
                </div>

                <div className="topic-mode-box">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', fontWeight: 700 }}>
                    <Target size={17} color="var(--color-secondary)" aria-hidden="true" />
                    Topic Challenge
                  </div>
                  <p className="text-secondary" style={{ fontSize: 'var(--text-xs)', marginBottom: 0 }}>
                    Scored quiz dedicated specifically to {activeTopic.title}, with answers revealed at the end.
                  </p>
                  <Button
                    to={ROUTES.STUDENT_CHALLENGE.replace(':classId', activeClass.id)
                      .replace(':subjectId', activeSubject.id)
                      .replace(':topicId', activeTopic.id)}
                    variant="secondary"
                    size="sm"
                  >
                    Start Challenge
                  </Button>
                </div>

                <div className="topic-mode-box">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', fontWeight: 700 }}>
                    <BookOpenCheck size={17} color="#8B5CF6" aria-hidden="true" />
                    Examination Mode
                  </div>
                  <p className="text-secondary" style={{ fontSize: 'var(--text-xs)', marginBottom: 0 }}>
                    Timed exam simulator. Published mock exams are available on your dashboard.
                  </p>
                  <Button to={ROUTES.STUDENT_EXAMS} variant="outline" size="sm">
                    View Mock Exams
                  </Button>
                </div>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
