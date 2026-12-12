import { useQuery } from '@tanstack/react-query';
import { Users } from 'lucide-react';
import { api } from '../../api/client';
import { PageHeader, QueryState } from '../../components/teacher/TeacherUI';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import './TeacherPages.css';

export default function TeacherClassesPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['teacher', 'classes'],
    queryFn: () => api.get('/teacher/classes'),
  });

  const classes = data?.classes ?? [];

  return (
    <div className="teacher-page">
      <PageHeader
        eyebrow="My classes"
        title="Class rosters"
        description="See the learners in each assigned class and the subjects you teach."
      />

      <QueryState
        isLoading={isLoading}
        error={error}
        isEmpty={classes.length === 0}
        emptyTitle="No classes assigned"
        emptyMessage="An administrator needs to assign classes and subjects to your teacher profile."
      >
        <div className="teacher-class-grid">
          {classes.map((classGroup) => (
            <Card key={classGroup.id} className="teacher-class-card">
              <div className="teacher-card-heading">
                <div>
                  <Badge variant="primary">{classGroup.name}</Badge>
                  <h2>{classGroup.students.length} students</h2>
                </div>
                <span className="teacher-class-card__icon">
                  <Users size={22} aria-hidden="true" />
                </span>
              </div>

              <div className="teacher-chip-grid">
                {classGroup.subjects.map((subject) => (
                  <Badge key={subject.id} variant="secondary">
                    {subject.name}
                  </Badge>
                ))}
              </div>

              {classGroup.students.length ? (
                <div className="teacher-table-wrap">
                  <table className="teacher-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Email</th>
                      </tr>
                    </thead>
                    <tbody>
                      {classGroup.students.map((profile) => (
                        <tr key={profile.userId}>
                          <td>{profile.user.fullName}</td>
                          <td>{profile.user.email}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="teacher-empty-inline">No students have joined this class yet.</p>
              )}
            </Card>
          ))}
        </div>
      </QueryState>
    </div>
  );
}
