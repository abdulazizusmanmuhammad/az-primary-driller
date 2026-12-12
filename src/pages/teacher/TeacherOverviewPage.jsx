import { useQuery } from '@tanstack/react-query';
import {
  BookOpen,
  CalendarClock,
  ClipboardList,
  FileCheck2,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import {
  PageHeader,
  QueryState,
  StatCard,
  StatusBadge,
  formatDateTime,
} from '../../components/teacher/TeacherUI';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/routes';
import './TeacherPages.css';

export default function TeacherOverviewPage() {
  const { currentUser } = useAuth();
  const { data, isLoading, error } = useQuery({
    queryKey: ['teacher', 'dashboard'],
    queryFn: () => api.get('/teacher/dashboard'),
  });

  const stats = data?.stats;

  return (
    <div className="teacher-page">
      <PageHeader
        eyebrow="Teacher overview"
        title={`Welcome back, ${currentUser?.name?.replace(/^Mr\.?\s|^Mrs\.?\s|^Ms\.?\s/, '') || 'Teacher'}`}
        description="Plan lessons, publish assignments, record attendance, and keep every learner moving."
        actions={
          <>
            <Button to={ROUTES.TEACHER_ASSIGNMENTS} variant="primary">
              <ClipboardList size={16} aria-hidden="true" />
              New assignment
            </Button>
            <Button to={ROUTES.TEACHER_SCHEDULE} variant="outline">
              <CalendarClock size={16} aria-hidden="true" />
              Schedule class
            </Button>
          </>
        }
      />

      <QueryState isLoading={isLoading} error={error}>
        <section className="teacher-stat-grid" aria-label="Classroom summary">
          <StatCard
            label="My classes"
            value={stats?.classes ?? 0}
            hint="Assigned class groups"
            icon={BookOpen}
          />
          <StatCard
            label="Students"
            value={stats?.students ?? 0}
            hint="Across your classes"
            tone="secondary"
            icon={Users}
          />
          <StatCard
            label="Published assignments"
            value={stats?.publishedAssignments ?? 0}
            hint="Live for students"
            icon={ClipboardList}
          />
          <StatCard
            label="Awaiting review"
            value={stats?.pendingSubmissions ?? 0}
            hint="Submitted or returned work"
            tone={stats?.pendingSubmissions > 0 ? 'warning' : 'secondary'}
            icon={FileCheck2}
          />
        </section>

        <div className="teacher-two-column">
          <Card>
            <div className="teacher-card-heading">
              <div>
                <h2>Upcoming classes</h2>
                <p>Your next scheduled lessons.</p>
              </div>
              <Button to={ROUTES.TEACHER_SCHEDULE} variant="ghost" size="sm">
                View schedule
              </Button>
            </div>

            {data?.upcomingSessions?.length ? (
              <ul className="teacher-list">
                {data.upcomingSessions.map((session) => (
                  <li key={session.id} className="teacher-list__item">
                    <div>
                      <strong>{session.title}</strong>
                      <span className="text-secondary">
                        {session.class.name} · {session.subject.name}
                      </span>
                    </div>
                    <div className="teacher-list__meta">
                      <StatusBadge status={session.type} />
                      <span>{formatDateTime(session.startsAt)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="teacher-empty-inline">No upcoming classes. Add one from the schedule page.</p>
            )}
          </Card>

          <Card>
            <div className="teacher-card-heading">
              <div>
                <h2>Latest submissions</h2>
                <p>Student work that needs your attention.</p>
              </div>
              <Button to={ROUTES.TEACHER_SUBMISSIONS} variant="ghost" size="sm">
                View all
              </Button>
            </div>

            {data?.recentSubmissions?.length ? (
              <ul className="teacher-list">
                {data.recentSubmissions.map((submission) => (
                  <li key={submission.id} className="teacher-list__item">
                    <div>
                      <strong>{submission.student.fullName}</strong>
                      <span className="text-secondary">{submission.assignment.title}</span>
                    </div>
                    <div className="teacher-list__meta">
                      <StatusBadge status={submission.status} />
                      <Link
                        to={`/teacher/assignments/${submission.assignment.id}`}
                        className="teacher-list__link"
                      >
                        Review
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="teacher-empty-inline">No student submissions yet.</p>
            )}
          </Card>
        </div>

        <div className="teacher-two-column">
          <Card>
            <div className="teacher-card-heading">
              <div>
                <h2>My classes</h2>
                <p>Classes and subjects assigned to you.</p>
              </div>
              <Button to={ROUTES.TEACHER_CLASSES} variant="ghost" size="sm">
                Open classes
              </Button>
            </div>
            <div className="teacher-chip-grid">
              {(data?.classes ?? []).map((assignment, index) => (
                <div className="teacher-class-chip" key={`${assignment.classId}-${assignment.subjectId}-${index}`}>
                  <strong>{assignment.class.name}</strong>
                  <span>{assignment.subject.name}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div className="teacher-card-heading">
              <div>
                <h2>Notifications</h2>
                <p>Recent classroom activity.</p>
              </div>
              <Badge variant="primary">
                {data?.notifications?.filter((notification) => !notification.readAt).length ?? 0} new
              </Badge>
            </div>
            {data?.notifications?.length ? (
              <ul className="teacher-list">
                {data.notifications.slice(0, 5).map((notification) => (
                  <li key={notification.id} className="teacher-notification">
                    <span className={`teacher-notification__dot ${notification.readAt ? '' : 'teacher-notification__dot--unread'}`} />
                    <div>
                      <strong>{notification.title}</strong>
                      <span className="text-secondary">{notification.message}</span>
                      <small>{formatDateTime(notification.createdAt)}</small>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="teacher-empty-inline">No notifications yet.</p>
            )}
          </Card>
        </div>
      </QueryState>
    </div>
  );
}
