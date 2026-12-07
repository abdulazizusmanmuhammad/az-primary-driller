import RoleAccountCard from '../../components/auth/RoleAccountCard';
import { useAuth } from '../../hooks/useAuth';

export default function StudentPortalEntry() {
  const { currentUser } = useAuth();

  return (
    <RoleAccountCard
      badgeVariant="accent"
      heading={`Welcome, ${currentUser?.name}!`}
      subheading={`You are signed into the Student Learning Hub${
        currentUser?.className ? ` for ${currentUser.className}` : ''
      }. Use the Demo Role Switcher above anytime to preview Parent, Teacher, or Administrator views.`}
      highlights={[
        'Primary 1 – Primary 5 Class Selection',
        '10 Core Subjects & Topic Drills',
        'Practice, Exam, Topic Challenge & Mock Modes',
        'Stars, Achievement Badges, Streaks & Daily Goals',
      ]}
      nextPhaseNote="Full interactive Student Dashboard, Class/Subject/Topic selectors, and gamification modules are next in Phases 4–8."
    />
  );
}
