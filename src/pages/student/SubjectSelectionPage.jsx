import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import CurriculumBreadcrumb from '../../components/ui/CurriculumBreadcrumb';
import ProgressBar from '../../components/ui/ProgressBar';
import StateDisplay from '../../components/ui/StateDisplay';
import SubjectIcon from '../../components/ui/SubjectIcon';
import { useAuth } from '../../hooks/useAuth';
import { useCurriculum } from '../../hooks/useCurriculum';
import { useStudentProgress } from '../../hooks/useStudentProgress';
import { ROUTES } from '../../utils/routes';
import '../public/PublicPages.css';
import './StudentPages.css';
import './CurriculumPages.css';

export default function SubjectSelectionPage() {
  const { classId: routeClassId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { classes, subjects, getTopicsFor } = useCurriculum();
  const { progress } = useStudentProgress(currentUser?.id);

  const [query, setQuery] = useState('');

  const targetClassId = routeClassId || currentUser?.classId || classes[0]?.id;
  const activeClass = classes.find((cls) => cls.id === targetClassId);

  if (!activeClass) {
    return (
      <StateDisplay
        type="error"
        title="Class Not Found"
        message="We could not find the requested primary class. Pick a class from Primary 1 to Primary 5."
        actionLabel="Choose a Class"
        onAction={() => navigate(ROUTES.STUDENT_CLASSES)}
      />
    );
  }

  const normalizedQuery = query.trim().toLowerCase();
  const filteredSubjects = subjects.filter(
    (subj) =>
      subj.name.toLowerCase().includes(normalizedQuery) ||
      subj.shortDesc.toLowerCase().includes(normalizedQuery)
  );

  return (
    <div className="student-stack">
      <Card variant="playful" className="curriculum-header-card">
        <CurriculumBreadcrumb
          items={[
            { label: 'Learning Hub', to: ROUTES.STUDENT_DASHBOARD },
            { label: 'Classes', to: ROUTES.STUDENT_CLASSES },
            { label: activeClass.name },
          ]}
        />

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--space-3)',
          }}
        >
          <div>
            <Badge variant="secondary">Step 2 of 3 · Subject Selection</Badge>
            <h1 style={{ marginTop: 'var(--space-2)' }}>{activeClass.name} Subjects</h1>
            <p className="text-secondary" style={{ marginBottom: 0 }}>
              Choose any of the {subjects.length} core subjects below to explore its topics.
            </p>
          </div>
          <Button to={ROUTES.STUDENT_CLASSES} variant="outline" size="sm">
            <ArrowLeft size={15} aria-hidden="true" />
            All Classes
          </Button>
        </div>
      </Card>

      {/* Quick Class Switcher + Search */}
      <div className="curriculum-toolbar">
        <div className="filter-pills" style={{ marginBottom: 0 }} role="navigation" aria-label="Switch primary class">
          {classes.map((cls) => (
            <button
              key={cls.id}
              type="button"
              className={`filter-pill ${cls.id === activeClass.id ? 'filter-pill--active' : ''}`.trim()}
              onClick={() => navigate(`${ROUTES.STUDENT_SUBJECTS}/${cls.id}`)}
            >
              {cls.name}
            </button>
          ))}
        </div>

        <div className="curriculum-search">
          <Search size={16} className="curriculum-search__icon" aria-hidden="true" />
          <input
            type="search"
            className="curriculum-search__input"
            placeholder="Search subjects..."
            aria-label="Search subjects"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {filteredSubjects.length === 0 ? (
        <StateDisplay
          type="empty"
          title="No subjects match your search"
          message={`No subjects found matching "${query}". Clear your search to see all ${subjects.length} subjects.`}
          actionLabel="Clear Search"
          onAction={() => setQuery('')}
        />
      ) : (
        <div className="student-subjects-grid">
          {filteredSubjects.map((subject) => {
            const topicCount = getTopicsFor(activeClass.id, subject.id).length;
            const subjProgress = progress.subjectProgress?.[subject.id] || {
              masteryPercent: 0,
              drillsCompleted: 0,
              starsEarned: 0,
              milestoneLabel: 'Ready to Start',
            };

            return (
              <Card key={subject.id} interactive className="class-card">
                <div className="student-subject-card__head">
                  <div
                    className="student-subject-card__icon"
                    style={{ backgroundColor: subject.bg, color: subject.color }}
                  >
                    <SubjectIcon iconName={subject.iconName} size={24} color={subject.color} />
                  </div>
                  <Badge variant="primary">{topicCount} Topics</Badge>
                </div>

                <div>
                  <h2 style={{ fontSize: 'var(--text-lg)', marginBottom: 4 }}>{subject.name}</h2>
                  <p className="text-secondary" style={{ fontSize: 'var(--text-xs)', marginBottom: 0 }}>
                    {subject.shortDesc}
                  </p>
                </div>

                <ProgressBar
                  value={subjProgress.masteryPercent}
                  max={100}
                  label={subjProgress.milestoneLabel}
                  color={subject.color}
                />

                <div className="class-card__footer">
                  <Button
                    to={`${ROUTES.STUDENT_TOPICS}/${activeClass.id}/${subject.id}`}
                    variant="primary"
                    size="sm"
                    fullWidth
                  >
                    Open {subject.name} Topics
                    <ArrowRight size={15} aria-hidden="true" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
