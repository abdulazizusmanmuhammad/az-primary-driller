import { useState } from 'react';
import { ArrowLeft, Save } from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { PRIMARY_CLASSES } from '../../data/curriculumPreview';
import { useAuth } from '../../hooks/useAuth';
import { useStudentProgress } from '../../hooks/useStudentProgress';
import { ROUTES } from '../../utils/routes';
import '../public/PublicPages.css';
import './StudentPages.css';

export default function StudentProfilePage() {
  const { currentUser, updateCurrentUserProfile } = useAuth();
  const { progress, setDailyGoalTarget } = useStudentProgress(currentUser?.id);

  const [name, setName] = useState(currentUser?.name || '');
  const [classId, setClassId] = useState(currentUser?.classId || PRIMARY_CLASSES[0].id);
  const [schoolName, setSchoolName] = useState(currentUser?.schoolName || '');
  const [dailyGoal, setDailyGoal] = useState(progress.dailyGoalTarget || 15);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!name.trim() || name.trim().length < 2) {
      setError('Please enter a pupil name of at least 2 characters.');
      setSavedNotice('');
      return;
    }

    setIsSaving(true);
    setError('');
    setSavedNotice('');
    try {
      const res = await updateCurrentUserProfile({
        name,
        classId,
        schoolName,
      });
      if (!res.ok) {
        setError(res.error || 'Could not update profile.');
        return;
      }

      await setDailyGoalTarget(dailyGoal);
      setSavedNotice('Your pupil profile and daily goal have been saved.');
    } catch (saveError) {
      setError(saveError?.message || 'Could not update your daily goal. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="student-stack">
      <Card variant="playful">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--space-4)',
          }}
        >
          <div>
            <Badge variant="primary">Pupil Settings</Badge>
            <h1 style={{ marginTop: 'var(--space-2)' }}>My Class &amp; Profile</h1>
            <p className="text-secondary" style={{ marginBottom: 0 }}>
              Update your display name, active primary school class (Primary 1–5), and daily
              practice target.
            </p>
          </div>
          <Button to={ROUTES.STUDENT_DASHBOARD} variant="outline" size="sm">
            <ArrowLeft size={15} aria-hidden="true" />
            Back to Dashboard
          </Button>
        </div>
      </Card>

      <Card style={{ maxWidth: '680px' }}>
        {error && (
          <div style={{ marginBottom: 'var(--space-4)' }}>
            <Alert variant="error" title="Validation Error">
              {error}
            </Alert>
          </div>
        )}
        {savedNotice && (
          <div style={{ marginBottom: 'var(--space-4)' }}>
            <Alert variant="success" title="Profile Updated">
              {savedNotice}
            </Alert>
          </div>
        )}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label className="form-label" htmlFor="student-name">
              Pupil Display Name
            </label>
            <input
              id="student-name"
              type="text"
              className="form-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="student-class">
              Primary Class
            </label>
            <select
              id="student-class"
              className="form-select"
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
            >
              {PRIMARY_CLASSES.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name} ({cls.ageRange})
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="student-school">
              School Name (Optional)
            </label>
            <input
              id="student-school"
              type="text"
              className="form-input"
              placeholder="e.g., Sunrise Model Primary School"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="student-goal">
              Daily Learning Goal (Questions per Day)
            </label>
            <select
              id="student-goal"
              className="form-select"
              value={dailyGoal}
              onChange={(e) => setDailyGoal(Number(e.target.value))}
            >
              <option value={10}>10 questions / day (Gentle)</option>
              <option value={15}>15 questions / day (Recommended)</option>
              <option value={20}>20 questions / day (Focused)</option>
              <option value={30}>30 questions / day (Champion)</option>
            </select>
          </div>

          <div>
            <Button type="submit" variant="primary" disabled={isSaving}>
              <Save size={16} aria-hidden="true" />
              {isSaving ? 'Saving…' : 'Save Profile Changes'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
