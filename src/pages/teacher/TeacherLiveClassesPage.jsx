import { useQuery } from '@tanstack/react-query';
import { ExternalLink, Video } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import {
  PageHeader,
  QueryState,
  StatusBadge,
  formatDateTime,
} from '../../components/teacher/TeacherUI';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { ROUTES } from '../../utils/routes';
import './TeacherPages.css';

export default function TeacherLiveClassesPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['teacher', 'sessions', 'online'],
    queryFn: () => api.get('/teacher/sessions?type=online'),
  });

  const sessions = data?.sessions ?? [];

  return (
    <div className="teacher-page">
      <PageHeader
        eyebrow="Online classes"
        title="Live class links"
        description="Online classes use external meeting links. AZ Primary Driller never hosts or records video calls."
        actions={
          <Button to={ROUTES.TEACHER_SCHEDULE} variant="primary">
            <Video size={16} aria-hidden="true" />
            Schedule online class
          </Button>
        }
      />

      <QueryState
        isLoading={isLoading}
        error={error}
        isEmpty={sessions.length === 0}
        emptyTitle="No online classes"
        emptyMessage="Schedule an online class and add a Google Meet, Zoom, or other external meeting link."
      >
        <div className="teacher-class-grid">
          {sessions.map((session) => (
            <Card key={session.id} className="teacher-live-card">
              <div className="teacher-card-heading">
                <div>
                  <StatusBadge status={session.status} />
                  <h2>{session.title}</h2>
                  <p>
                    {session.class.name} · {session.subject.name}
                  </p>
                </div>
                <span className="teacher-class-card__icon">
                  <Video size={22} aria-hidden="true" />
                </span>
              </div>
              <p>{formatDateTime(session.startsAt)} – {formatDateTime(session.endsAt)}</p>
              <div className="teacher-form-actions">
                {session.meetingUrl && (
                  <Button href={session.meetingUrl} variant="primary" target="_blank" rel="noreferrer">
                    <ExternalLink size={15} aria-hidden="true" />
                    Open meeting
                  </Button>
                )}
                <Link to={ROUTES.TEACHER_SCHEDULE}>
                  <Button variant="outline">Manage schedule</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </QueryState>
    </div>
  );
}
