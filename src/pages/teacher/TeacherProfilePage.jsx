import { useQuery } from '@tanstack/react-query';
import { Mail, Phone, UserRound } from 'lucide-react';
import { api } from '../../api/client';
import {
  PageHeader,
  QueryState,
  StatusBadge,
  formatDateTime,
} from '../../components/teacher/TeacherUI';
import Card from '../../components/ui/Card';
import './TeacherPages.css';

export default function TeacherProfilePage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['teacher', 'profile'],
    queryFn: () => api.get('/teacher/profile'),
  });

  const profile = data?.profile;

  return (
    <div className="teacher-page">
      <PageHeader
        eyebrow="My profile"
        title="Teacher account"
        description="Your account details, approval status, and assigned classes and subjects."
      />

      <QueryState isLoading={isLoading} error={error}>
        {profile && (
          <div className="teacher-profile-layout">
            <Card>
              <div className="teacher-profile-card">
                <span className="teacher-profile-avatar" aria-hidden="true">
                  <UserRound size={34} />
                </span>
                <div>
                  <h2>{profile.name}</h2>
                  <p className="text-secondary">{profile.specialtySubject || 'Teacher'}</p>
                  {profile.application && (
                    <StatusBadge status={profile.application.status} />
                  )}
                </div>
              </div>

              <dl className="teacher-details">
                <div>
                  <dt><Mail size={14} aria-hidden="true" /> Email</dt>
                  <dd>{profile.email}</dd>
                </div>
                <div>
                  <dt><Phone size={14} aria-hidden="true" /> Phone</dt>
                  <dd>{profile.phone || 'Not provided'}</dd>
                </div>
                {profile.application && (
                  <>
                    <div>
                      <dt>Application submitted</dt>
                      <dd>{formatDateTime(profile.application.submittedAt)}</dd>
                    </div>
                    <div>
                      <dt>Approval status</dt>
                      <dd>{profile.application.status.replaceAll('_', ' ')}</dd>
                    </div>
                  </>
                )}
              </dl>
            </Card>

            <Card>
              <h2>Teaching assignments</h2>
              {profile.assignments.length === 0 ? (
                <p className="text-secondary">
                  No classes are assigned yet. Contact an administrator to be assigned to a class.
                </p>
              ) : (
                <ul className="teacher-assignment-list">
                  {profile.assignments.map((assignment) => (
                    <li key={`${assignment.classId}-${assignment.subjectId}`}>
                      <strong>{assignment.className}</strong>
                      <span className="text-secondary">{assignment.subjectName}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        )}
      </QueryState>
    </div>
  );
}
