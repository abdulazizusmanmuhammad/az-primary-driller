import RoleAccountCard from '../../components/auth/RoleAccountCard';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import { PRIMARY_CLASSES } from '../../data/curriculumPreview';
import { useAuth } from '../../hooks/useAuth';

export default function TeacherPortalEntry() {
  const { currentUser } = useAuth();
  const assignedClasses = PRIMARY_CLASSES.filter((cls) =>
    currentUser?.assignedClassIds?.includes(cls.id)
  );

  return (
    <RoleAccountCard
      badgeVariant="primary"
      heading={`Teacher Portal — ${currentUser?.name}`}
      subheading="Manage assigned primary classes, author topic questions, assign drills, and track class examination results."
      highlights={[
        'My Classes & Student Roster',
        'Question Management & Explanations',
        'Assignment & Mock Exam Creation',
        'Class & Student Performance Analytics',
      ]}
      nextPhaseNote="Full Teacher Dashboard, Question CRUD, Assignments, and Class Results tables will be built in Phase 10."
      extraContent={
        <Card>
          <h2 style={{ fontSize: 'var(--text-lg)' }}>
            Assigned Classes ({assignedClasses.length})
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', marginTop: 'var(--space-3)' }}>
            {assignedClasses.map((cls) => (
              <Badge key={cls.id} variant="secondary">
                {cls.name} ({cls.ageRange})
              </Badge>
            ))}
          </div>
        </Card>
      }
    />
  );
}
