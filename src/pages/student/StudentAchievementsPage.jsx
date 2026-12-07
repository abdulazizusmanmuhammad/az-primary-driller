import { useState } from 'react';
import { ArrowLeft, Award, CheckCircle2, Lock } from 'lucide-react';
import Badge from '../../components/ui/Badge';
import BadgeIcon from '../../components/ui/BadgeIcon';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import ProgressBar from '../../components/ui/ProgressBar';
import SubjectIcon from '../../components/ui/SubjectIcon';
import { ACHIEVEMENT_BADGES } from '../../data/achievements';
import { SUBJECT_CATALOG } from '../../data/curriculumPreview';
import { useAuth } from '../../hooks/useAuth';
import { useStudentProgress } from '../../hooks/useStudentProgress';
import { ROUTES } from '../../utils/routes';
import '../public/PublicPages.css';
import './StudentPages.css';

const BADGE_FILTERS = ['All', 'Unlocked', 'Locked'];

export default function StudentAchievementsPage() {
  const { currentUser } = useAuth();
  const { progress } = useStudentProgress(currentUser?.id);
  const [filter, setFilter] = useState('All');

  const visibleBadges = ACHIEVEMENT_BADGES.filter((badge) => {
    const unlocked = progress.unlockedBadgeIds.includes(badge.id);
    if (filter === 'Unlocked') return unlocked;
    if (filter === 'Locked') return !unlocked;
    return true;
  });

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
            <Badge variant="accent">
              <Award size={14} aria-hidden="true" />
              Educational Rewards
            </Badge>
            <h1 style={{ marginTop: 'var(--space-2)' }}>My Badges &amp; Subject Milestones</h1>
            <p className="text-secondary" style={{ marginBottom: 0 }}>
              Collect stars, build your learning streak, and unlock badges across all 10 primary
              subjects.
            </p>
          </div>
          <Button to={ROUTES.STUDENT_DASHBOARD} variant="outline" size="sm">
            <ArrowLeft size={15} aria-hidden="true" />
            Back to Dashboard
          </Button>
        </div>
      </Card>

      <section aria-labelledby="badges-gallery-heading">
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
          <h2 id="badges-gallery-heading" style={{ marginBottom: 0 }}>
            Achievement Badges ({progress.unlockedBadgeIds.length}/{ACHIEVEMENT_BADGES.length})
          </h2>

          <div className="filter-pills" style={{ marginBottom: 0 }} role="tablist" aria-label="Filter badges">
            {BADGE_FILTERS.map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={filter === tab}
                className={`filter-pill ${filter === tab ? 'filter-pill--active' : ''}`.trim()}
                onClick={() => setFilter(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="badges-grid">
          {visibleBadges.map((badge) => {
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
                <div style={{ marginTop: 'auto', paddingTop: 'var(--space-2)' }}>
                  <Badge variant="accent">+{badge.pointsReward} Learning Points</Badge>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="milestones-heading">
        <h2 id="milestones-heading" style={{ marginBottom: 'var(--space-4)' }}>
          Subject Milestones
        </h2>
        <div className="student-subjects-grid">
          {SUBJECT_CATALOG.map((subject) => {
            const subjProgress = progress.subjectProgress?.[subject.id] || {
              masteryPercent: 0,
              drillsCompleted: 0,
              starsEarned: 0,
              milestoneLabel: 'Ready to Start',
            };
            return (
              <Card key={subject.id} compact>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
                  <div
                    className="student-subject-card__icon"
                    style={{ backgroundColor: subject.bg, color: subject.color }}
                  >
                    <SubjectIcon iconName={subject.iconName} size={22} color={subject.color} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700 }}>{subject.name}</div>
                    <Badge variant={subjProgress.drillsCompleted > 0 ? 'primary' : 'neutral'}>
                      {subjProgress.milestoneLabel}
                    </Badge>
                  </div>
                </div>
                <ProgressBar
                  value={subjProgress.masteryPercent}
                  max={100}
                  label={`${subjProgress.drillsCompleted} drills · ⭐ ${subjProgress.starsEarned}`}
                  color={subject.color}
                />
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
