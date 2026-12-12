import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  BookOpen,
  CheckCircle2,
  FileCheck2,
  Flame,
  Lock,
  Sparkles,
  Star,
  Target,
  Trophy,
  UserCheck,
} from 'lucide-react';
import StudentWelcomeIllustration from '../../components/illustrations/StudentWelcomeIllustration';
import Badge from '../../components/ui/Badge';
import BadgeIcon from '../../components/ui/BadgeIcon';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import ProgressBar from '../../components/ui/ProgressBar';
import StateDisplay from '../../components/ui/StateDisplay';
import SubjectIcon from '../../components/ui/SubjectIcon';
import { ACHIEVEMENT_BADGES } from '../../data/achievements';
import { PRIMARY_CLASSES, SUBJECT_CATALOG } from '../../data/curriculumPreview';
import { useAuth } from '../../hooks/useAuth';
import { useExaminations } from '../../hooks/useExaminations';
import { useStudentAttempts } from '../../hooks/useStudentAttempts';
import { useStudentProgress } from '../../hooks/useStudentProgress';
import { ROUTES } from '../../utils/routes';
import '../public/PublicPages.css';
import './StudentPages.css';

const SUBJECT_FILTERS = [
  { id: 'all', label: 'All 9 Subjects' },
  { id: 'started', label: 'In Progress' },
  { id: 'unstarted', label: 'Ready to Start' },
];

const DAILY_GOAL_PRESETS = [10, 15, 20, 30];

export default function StudentDashboardPage() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { progress, setDailyGoalTarget } = useStudentProgress(currentUser?.id);
  const { examinations } = useExaminations();
  const { attempts } = useStudentAttempts(currentUser?.id);

  const [subjectFilter, setSubjectFilter] = useState('all');
  const [selectedSubjectId, setSelectedSubjectId] = useState(SUBJECT_CATALOG[0].id);

  const activeClass =
    PRIMARY_CLASSES.find((cls) => cls.id === currentUser?.classId) || PRIMARY_CLASSES[0];
  const classExams = examinations.filter(
    (exam) => exam.isPublished && exam.classId === activeClass.id
  );
  const examAttempts = attempts.filter((attempt) => attempt.mode === 'exam' && attempt.examId);
  const bestAttemptByExam = examAttempts.reduce((map, attempt) => {
    const current = map[attempt.examId];
    if (!current || (attempt.scorePercent || 0) > (current.scorePercent || 0)) {
      map[attempt.examId] = attempt;
    }
    return map;
  }, {});

  const firstName = currentUser?.name?.split(' ')[0] || 'Scholar';
  const goalPct = Math.min(
    100,
    Math.round((progress.dailyGoalCompleted / Math.max(1, progress.dailyGoalTarget)) * 100)
  );

  const filteredSubjects = SUBJECT_CATALOG.filter((subj) => {
    const subjData = progress.subjectProgress?.[subj.id] || { drillsCompleted: 0 };
    if (subjectFilter === 'started') return subjData.drillsCompleted > 0;
    if (subjectFilter === 'unstarted') return subjData.drillsCompleted === 0;
    return true;
  });

  const selectedSubject =
    SUBJECT_CATALOG.find((s) => s.id === selectedSubjectId) || SUBJECT_CATALOG[0];
  const selectedSubjectData = progress.subjectProgress?.[selectedSubject.id] || {
    masteryPercent: 0,
    drillsCompleted: 0,
    starsEarned: 0,
    milestoneLabel: 'Ready to Start',
  };

  const unlockedCount = progress.unlockedBadgeIds.length;
  const previewBadges = ACHIEVEMENT_BADGES.slice(0, 4);

  return (
    <div className="student-stack">
      {/* Cheerful Student Greeting Hero */}
      <section className="student-hero" aria-labelledby="student-welcome-heading">
        <div>
          <Badge variant="accent">
            <Sparkles size={14} aria-hidden="true" />
            {activeClass.name} · Daily Learning Hub
          </Badge>
          <h1 id="student-welcome-heading" className="student-hero__title">
            Hello, {firstName}! Ready to Earn More Stars Today?
          </h1>
          <p className="student-hero__text">
            Pick a subject below to check your progress, adjust your daily goal, and explore{' '}
            {activeClass.name} topics.
          </p>
          <div className="student-hero__actions">
            <Button to={ROUTES.STUDENT_CLASSES} variant="primary" size="lg">
              <BookOpen size={18} aria-hidden="true" />
              Start Learning
            </Button>
            <Button to={ROUTES.STUDENT_EXAMS} variant="primary" size="lg">
              <FileCheck2 size={18} aria-hidden="true" />
              My Exams
            </Button>
            <Button to={ROUTES.STUDENT_ACHIEVEMENTS} variant="accent" size="lg">
              <Award size={18} aria-hidden="true" />
              My Badges ({unlockedCount}/{ACHIEVEMENT_BADGES.length})
            </Button>
            <Button to={ROUTES.STUDENT_HISTORY} variant="outline" size="lg">
              <Target size={18} aria-hidden="true" />
              My History
            </Button>
            <Button to={ROUTES.STUDENT_PROFILE} variant="outline" size="lg">
              <UserCheck size={18} aria-hidden="true" />
              Class &amp; Profile
            </Button>
          </div>
        </div>

        <div className="student-hero__visual">
          <StudentWelcomeIllustration />
        </div>
      </section>

      {/* Gamification Stats Row */}
      <section aria-label="Learning rewards and daily goal">
        <div className="gamification-grid">
          <Card variant="playful" className="stat-tile">
            <div className="stat-tile__top">
              <span className="stat-tile__label">Stars Earned</span>
              <span className="stat-tile__icon" style={{ backgroundColor: '#FEFCE8', color: '#D97706' }}>
                <Star size={22} aria-hidden="true" />
              </span>
            </div>
            <div className="stat-tile__value">{progress.stars}</div>
            <span className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
              Earned from accurate quiz answers
            </span>
          </Card>

          <Card variant="playful" className="stat-tile">
            <div className="stat-tile__top">
              <span className="stat-tile__label">Learning Points</span>
              <span className="stat-tile__icon" style={{ backgroundColor: '#EFF6FF', color: '#2563EB' }}>
                <Trophy size={22} aria-hidden="true" />
              </span>
            </div>
            <div className="stat-tile__value">{progress.learningPoints}</div>
            <span className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
              Keep practising to climb milestones
            </span>
          </Card>

          <Card variant="playful" className="stat-tile">
            <div className="stat-tile__top">
              <span className="stat-tile__label">Study Streak</span>
              <span className="stat-tile__icon" style={{ backgroundColor: '#FFF7ED', color: '#EA580C' }}>
                <Flame size={22} aria-hidden="true" />
              </span>
            </div>
            <div className="stat-tile__value">
              {progress.streakDays} {progress.streakDays === 1 ? 'Day' : 'Days'}
            </div>
            <span className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
              {progress.streakDays > 0
                ? 'Awesome consistency — keep going!'
                : 'Complete your first drill to start a streak!'}
            </span>
          </Card>

          <Card variant="playful" className="stat-tile">
            <div className="stat-tile__top">
              <span className="stat-tile__label">Daily Goal</span>
              <span className="stat-tile__icon" style={{ backgroundColor: '#ECFDF5', color: '#10B981' }}>
                <Target size={22} aria-hidden="true" />
              </span>
            </div>
            <ProgressBar
              value={progress.dailyGoalCompleted}
              max={progress.dailyGoalTarget}
              label={`${progress.dailyGoalCompleted} / ${progress.dailyGoalTarget} questions`}
              valueText={`${goalPct}%`}
              color="var(--color-secondary)"
              size="lg"
            />
            <div className="goal-presets" aria-label="Change daily question target">
              {DAILY_GOAL_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`goal-preset-btn ${
                    progress.dailyGoalTarget === preset ? 'goal-preset-btn--active' : ''
                  }`.trim()}
                  onClick={() => setDailyGoalTarget(preset)}
                >
                  {preset} Qs
                </button>
              ))}
            </div>
          </Card>
        </div>
      </section>

      {/* Subject Cards Grid */}
      <section aria-labelledby="student-subjects-heading">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--space-3)',
            marginBottom: 'var(--space-4)',
          }}
        >
          <div>
            <h2 id="student-subjects-heading" style={{ marginBottom: 4 }}>
              My {activeClass.name} Subjects
            </h2>
            <p className="text-secondary" style={{ marginBottom: 0, fontSize: 'var(--text-sm)' }}>
              Click any subject card to inspect its milestone and {activeClass.name} focus preview.
            </p>
          </div>

          <div className="filter-pills" style={{ marginBottom: 0 }} role="tablist" aria-label="Filter subjects">
            {SUBJECT_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={subjectFilter === f.id}
                className={`filter-pill ${subjectFilter === f.id ? 'filter-pill--active' : ''}`.trim()}
                onClick={() => setSubjectFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filteredSubjects.length === 0 ? (
          <StateDisplay
            type="empty"
            title="No subjects in this filter yet"
            message="Switch back to All 10 Subjects to pick a subject and get started."
            actionLabel="Show All Subjects"
            onAction={() => setSubjectFilter('all')}
          />
        ) : (
          <div className="student-subjects-grid">
            {filteredSubjects.map((subject) => {
              const subjProgress = progress.subjectProgress?.[subject.id] || {
                masteryPercent: 0,
                drillsCompleted: 0,
                starsEarned: 0,
                milestoneLabel: 'Ready to Start',
              };
              const isSelected = selectedSubject.id === subject.id;
              return (
                <Card
                  key={subject.id}
                  as="button"
                  type="button"
                  interactive
                  className={`student-subject-card ${
                    isSelected ? 'student-subject-card--selected' : ''
                  }`.trim()}
                  onClick={() => setSelectedSubjectId(subject.id)}
                >
                  <div className="student-subject-card__head">
                    <div
                      className="student-subject-card__icon"
                      style={{ backgroundColor: subject.bg, color: subject.color }}
                    >
                      <SubjectIcon iconName={subject.iconName} size={24} color={subject.color} />
                    </div>
                    <Badge variant={subjProgress.drillsCompleted > 0 ? 'secondary' : 'neutral'}>
                      {subjProgress.milestoneLabel}
                    </Badge>
                  </div>

                  <div>
                    <h3 style={{ fontSize: 'var(--text-lg)', marginBottom: 4 }}>{subject.name}</h3>
                    <p className="text-secondary" style={{ fontSize: 'var(--text-xs)', marginBottom: 0 }}>
                      {subject.shortDesc}
                    </p>
                  </div>

                  <ProgressBar
                    value={subjProgress.masteryPercent}
                    max={100}
                    label="Mastery"
                    color={subject.color}
                  />

                  <div className="student-subject-card__meta">
                    <span>{subjProgress.drillsCompleted} drills completed</span>
                    <span>⭐ {subjProgress.starsEarned} stars</span>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Selected Subject Spotlight */}
      <Card className="subject-spotlight" aria-live="polite">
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
              style={{ backgroundColor: '#FFFFFF', color: selectedSubject.color }}
            >
              <SubjectIcon iconName={selectedSubject.iconName} size={24} color={selectedSubject.color} />
            </div>
            <div>
              <Badge variant="primary">
                {activeClass.name} · {selectedSubjectData.milestoneLabel}
              </Badge>
              <h3 style={{ marginTop: 'var(--space-1)', marginBottom: 2 }}>{selectedSubject.name}</h3>
              <p className="text-secondary" style={{ marginBottom: 0, fontSize: 'var(--text-sm)' }}>
                {selectedSubject.shortDesc} Mastery: {selectedSubjectData.masteryPercent}% (
                {selectedSubjectData.drillsCompleted} drills completed).
              </p>
            </div>
          </div>

          <Button to={ROUTES.STUDENT_CLASSES} variant="primary" size="sm">
            <BookOpen size={15} aria-hidden="true" />
            Change Class ({activeClass.name})
          </Button>
        </div>
        <div className="student-hero__actions" style={{ marginTop: 'var(--space-4)' }}>
          <Button
            to={`${ROUTES.STUDENT_SUBJECTS}/${activeClass.id}`}
            variant="accent"
            size="sm"
          >
            Browse {selectedSubject.name} Topics
          </Button>
          <Button to={ROUTES.STUDENT_HISTORY} variant="outline" size="sm">
            View My History
          </Button>
        </div>
      </Card>

      {/* Mock Examinations */}
      <section aria-labelledby="student-exams-heading">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--space-3)',
            marginBottom: 'var(--space-4)',
          }}
        >
          <div>
            <h2 id="student-exams-heading" style={{ marginBottom: 4 }}>
              {activeClass.name} Mock Examinations
            </h2>
            <p className="text-secondary" style={{ marginBottom: 0, fontSize: 'var(--text-sm)' }}>
              Timed practice assessments published by your teachers and administrators.
            </p>
          </div>
          <Button to={ROUTES.STUDENT_EXAMS} variant="outline" size="sm">
            View All My Exams
          </Button>
        </div>

        {classExams.length === 0 ? (
          <StateDisplay
            type="empty"
            title="No published mock examinations yet"
            message={`When a mock exam is published for ${activeClass.name}, it will appear here.`}
            actionLabel="Explore Topics"
            onAction={() => navigate(`${ROUTES.STUDENT_SUBJECTS}/${activeClass.id}`)}
          />
        ) : (
          <div className="student-subjects-grid">
            {classExams.map((exam) => {
              const examSubject = SUBJECT_CATALOG.find((subject) => subject.id === exam.subjectId);
              const bestAttempt = bestAttemptByExam[exam.id];
              return (
                <Card key={exam.id} variant="elevated" className="student-subject-card">
                  <div className="student-subject-card__head">
                    <div
                      className="student-subject-card__icon"
                      style={{
                        backgroundColor: examSubject?.bg || 'var(--color-primary-soft)',
                        color: examSubject?.color || 'var(--color-primary)',
                      }}
                    >
                      <SubjectIcon
                        iconName={examSubject?.iconName || 'BookOpen'}
                        size={22}
                        color={examSubject?.color || '#2563EB'}
                      />
                    </div>
                    <Badge variant={bestAttempt ? 'accent' : 'secondary'}>
                      {bestAttempt ? (
                        <>
                          <CheckCircle2 size={12} aria-hidden="true" />
                          Completed
                        </>
                      ) : (
                        'Mock Exam'
                      )}
                    </Badge>
                  </div>

                  <div>
                    <h3 style={{ fontSize: 'var(--text-lg)', marginBottom: 4 }}>{exam.title}</h3>
                    <p className="text-secondary" style={{ fontSize: 'var(--text-xs)', marginBottom: 0 }}>
                      {examSubject?.name || exam.subjectId} · {exam.questionCount || 0} questions ·{' '}
                      {exam.durationMinutes} mins
                    </p>
                  </div>

                  <div className="student-subject-card__meta">
                    <span>
                      {bestAttempt
                        ? `Best score: ${bestAttempt.scorePercent}%`
                        : `Pass mark: ${exam.passingMarks}`}
                    </span>
                    <Button
                      to={
                        bestAttempt
                          ? ROUTES.STUDENT_RESULTS.replace(':attemptId', bestAttempt.id)
                          : ROUTES.STUDENT_EXAM.replace(':examId', exam.id)
                      }
                      variant={bestAttempt ? 'outline' : 'primary'}
                      size="sm"
                    >
                      {bestAttempt ? 'View Result' : 'Start Exam'}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Achievement Badges Preview */}
      <section aria-labelledby="student-badges-heading">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--space-3)',
            marginBottom: 'var(--space-4)',
          }}
        >
          <div>
            <h2 id="student-badges-heading" style={{ marginBottom: 4 }}>
              Badges &amp; Achievements
            </h2>
            <p className="text-secondary" style={{ marginBottom: 0, fontSize: 'var(--text-sm)' }}>
              You have unlocked {unlockedCount} of {ACHIEVEMENT_BADGES.length} educational badges.
            </p>
          </div>
          <Button to={ROUTES.STUDENT_ACHIEVEMENTS} variant="outline" size="sm">
            View All Badges
          </Button>
        </div>

        <div className="badges-grid">
          {previewBadges.map((badge) => {
            const unlocked = progress.unlockedBadgeIds.includes(badge.id);
            return (
              <Card
                key={badge.id}
                className={`achievement-card ${!unlocked ? 'achievement-card--locked' : ''}`.trim()}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div
                    className="achievement-card__icon"
                    style={{ backgroundColor: badge.bg, color: badge.color }}
                  >
                    <BadgeIcon name={badge.icon} size={22} color={badge.color} />
                  </div>
                  <Badge variant={unlocked ? 'secondary' : 'neutral'}>
                    {unlocked ? (
                      <>
                        <CheckCircle2 size={12} aria-hidden="true" />
                        Unlocked
                      </>
                    ) : (
                      <>
                        <Lock size={12} aria-hidden="true" />
                        Locked
                      </>
                    )}
                  </Badge>
                </div>
                <h3 style={{ fontSize: 'var(--text-base)', marginTop: 'var(--space-2)', marginBottom: 0 }}>
                  {badge.title}
                </h3>
                <p className="text-secondary" style={{ fontSize: 'var(--text-xs)', marginBottom: 0 }}>
                  {badge.description}
                </p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Recent Activity */}
      <section aria-labelledby="student-activity-heading">
        <h2 id="student-activity-heading" style={{ marginBottom: 'var(--space-3)' }}>
          Recent Learning Activity
        </h2>

        {progress.recentActivities.length === 0 ? (
          <StateDisplay
            type="empty"
            title="No drills completed yet"
            message="Your recent practice sessions, challenges, and examination scores will appear here once you complete a quiz."
            actionLabel="Start Learning"
            onAction={() => navigate(ROUTES.STUDENT_CLASSES)}
          />
        ) : (
          <Card>
            <div className="activity-list">
              {progress.recentActivities.map((act) => (
                <div key={act.id} className="activity-item">
                  <div>
                    <div style={{ fontWeight: 700 }}>
                      {act.subjectName} — {act.topic}
                    </div>
                    <div className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
                      {act.mode} · {act.dateLabel}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    <Badge variant="primary">{act.scoreText}</Badge>
                    <Badge variant="accent">+{act.starsAwarded} ⭐</Badge>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </section>
    </div>
  );
}
