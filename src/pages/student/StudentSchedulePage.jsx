import { useQuery } from '@tanstack/react-query';
import { CalendarClock, Clock, MapPin, Video } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import {
  PageHeader,
  QueryState,
  StatusBadge,
  formatDateTime,
  formatTime,
} from '../../components/teacher/TeacherUI';
import Alert from '../../components/ui/Alert';
import Card from '../../components/ui/Card';
import { ROUTES } from '../../utils/routes';
import '../teacher/TeacherPages.css';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function dayLabel(dayOfWeek) {
  return DAY_NAMES[dayOfWeek % 7] || 'Day';
}

export default function StudentSchedulePage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['student', 'schedule'],
    queryFn: () => api.get('/student/schedule'),
  });

  const sessions = data?.sessions ?? [];
  const schedules = data?.schedules ?? [];
  const deadlines = data?.deadlines ?? [];

  return (
    <div className="teacher-page">
      <PageHeader
        eyebrow="Class schedule"
        title="My timetable"
        description="Upcoming classes, recurring lessons, and assignment deadlines for your class."
      />

      <QueryState
        isLoading={isLoading}
        error={error}
        isEmpty={sessions.length === 0 && schedules.length === 0 && deadlines.length === 0}
        emptyTitle="Nothing scheduled"
        emptyMessage="Your timetable and upcoming classes will appear here."
      >
        <div className="teacher-two-column">
          <div className="teacher-agenda">
            <section className="teacher-agenda__day">
              <h2>Upcoming classes</h2>
              {sessions.length === 0 ? (
                <Alert variant="info" title="No upcoming classes">
                  Check back later for newly scheduled classes.
                </Alert>
              ) : (
                <div className="teacher-agenda__items">
                  {sessions.map((session) => (
                    <Card key={session.id} className="teacher-agenda__item">
                      <div className="teacher-agenda__time">
                        <strong>{formatTime(session.startsAt)}</strong>
                        <span>{formatTime(session.endsAt)}</span>
                      </div>
                      <div className="teacher-agenda__body">
                        <div className="teacher-card-heading">
                          <div>
                            <h3>{session.title}</h3>
                            <p>{session.subject.name} · {session.teacher.fullName}</p>
                          </div>
                          <StatusBadge status={session.type} />
                        </div>
                        <div className="teacher-agenda__meta">
                          <span>{formatDateTime(session.startsAt)}</span>
                          {session.venue && (
                            <span><MapPin size={14} aria-hidden="true" /> {session.venue}</span>
                          )}
                          {session.meetingUrl && (
                            <a href={session.meetingUrl} target="_blank" rel="noreferrer">
                              <Video size={14} aria-hidden="true" /> Join online
                            </a>
                          )}
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </section>

            <section className="teacher-agenda__day">
              <h2>Recurring lessons</h2>
              {schedules.length === 0 ? (
                <p className="teacher-empty-inline">No recurring lessons have been added yet.</p>
              ) : (
                <div className="teacher-list">
                  {schedules.map((schedule) => (
                    <div key={schedule.id} className="teacher-list__item">
                      <div>
                        <strong>{schedule.title}</strong>
                        <div className="teacher-list__meta">
                          {schedule.subject.name} · {schedule.teacher.fullName}
                        </div>
                      </div>
                      <div className="teacher-list__meta">
                        {dayLabel(schedule.dayOfWeek)} · {schedule.startTime}–{schedule.endTime}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <Card>
            <h2>
              <CalendarClock size={18} aria-hidden="true" /> Deadlines
            </h2>
            {deadlines.length === 0 ? (
              <p className="teacher-empty-inline">No assignment deadlines in this period.</p>
            ) : (
              <ul className="teacher-list">
                {deadlines.map((deadline) => (
                  <li key={deadline.id} className="teacher-list__item">
                    <div>
                      <Link to={ROUTES.STUDENT_ASSIGNMENTS} className="teacher-list__link">
                        {deadline.title}
                      </Link>
                      <div className="teacher-list__meta">{deadline.subject}</div>
                    </div>
                    <div className="teacher-list__meta">
                      <Clock size={13} aria-hidden="true" /> {formatDateTime(deadline.dueAt)}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </QueryState>
    </div>
  );
}
