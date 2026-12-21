import { useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, GraduationCap } from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import CurriculumBreadcrumb from '../../components/ui/CurriculumBreadcrumb';
import { useAuth } from '../../hooks/useAuth';
import { useCurriculum } from '../../hooks/useCurriculum';
import { ROUTES } from '../../utils/routes';
import './StudentPages.css';
import './CurriculumPages.css';

export default function ClassSelectionPage() {
  const { currentUser, updateCurrentUserProfile } = useAuth();
  const { classes, subjects, getTopicsFor } = useCurriculum();
  const [classNotice, setClassNotice] = useState('');
  const [classError, setClassError] = useState('');
  const [savingClassId, setSavingClassId] = useState('');

  async function handleSetActiveClass(cls) {
    setSavingClassId(cls.id);
    setClassNotice('');
    setClassError('');
    try {
      const res = await updateCurrentUserProfile({ classId: cls.id });
      if (!res.ok) {
        setClassError(res.error || 'Could not update your active class.');
        return;
      }
      setClassNotice(`Your active class has been updated to ${cls.name}.`);
    } catch (error) {
      setClassError(error?.message || 'Could not update your active class.');
    } finally {
      setSavingClassId('');
    }
  }

  return (
    <div className="student-stack">
      <Card variant="playful" className="curriculum-header-card">
        <CurriculumBreadcrumb
          items={[
            { label: 'Learning Hub', to: ROUTES.STUDENT_DASHBOARD },
            { label: 'Choose Class' },
          ]}
        />
        <div>
          <Badge variant="primary">Step 1 of 3 · Class Selection</Badge>
          <h1 style={{ marginTop: 'var(--space-2)' }}>Choose Your Primary Class</h1>
          <p className="text-secondary" style={{ marginBottom: 0 }}>
            Select any class from Primary 1 to Primary 5 to browse its subjects and topics, or set
            your active study class.
          </p>
        </div>
      </Card>

      {classNotice && (
        <Alert variant="success" title="Active Class Updated">
          {classNotice}
        </Alert>
      )}

      {classError && (
        <Alert variant="error" title="Could Not Update Class">
          {classError}
        </Alert>
      )}

      <div className="classes-grid">
        {classes.map((cls) => {
          const isActive = currentUser?.classId === cls.id;
          const topicCount = getTopicsFor(cls.id, null).length;

          return (
            <Card
              key={cls.id}
              variant={isActive ? 'playful' : 'default'}
              interactive
              className={`class-card ${isActive ? 'class-card--active' : ''}`.trim()}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
                <Badge variant={isActive ? 'secondary' : 'neutral'}>{cls.ageRange}</Badge>
                {isActive && (
                  <Badge variant="primary">
                    <CheckCircle2 size={12} aria-hidden="true" />
                    My Class
                  </Badge>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                <div
                  className="student-subject-card__icon"
                  style={{ backgroundColor: 'var(--color-primary-soft)', color: 'var(--color-primary)' }}
                >
                  <GraduationCap size={24} aria-hidden="true" />
                </div>
                <div>
                  <h2 style={{ fontSize: 'var(--text-xl)', marginBottom: 2 }}>{cls.name}</h2>
                  <span className="text-secondary" style={{ fontSize: 'var(--text-xs)', fontWeight: 700 }}>
                    {subjects.length} Subjects · {topicCount} Topics
                  </span>
                </div>
              </div>

              <p className="text-secondary" style={{ fontSize: 'var(--text-sm)', marginBottom: 0 }}>
                {cls.focus}
              </p>

              <div className="class-card__footer">
                <Button to={`${ROUTES.STUDENT_SUBJECTS}/${cls.id}`} variant="primary" size="sm">
                  <BookOpen size={15} aria-hidden="true" />
                  Explore Subjects
                  <ArrowRight size={14} aria-hidden="true" />
                </Button>
                {!isActive && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleSetActiveClass(cls)}
                    disabled={savingClassId === cls.id}
                  >
                    {savingClassId === cls.id ? 'Saving…' : 'Set as My Class'}
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
