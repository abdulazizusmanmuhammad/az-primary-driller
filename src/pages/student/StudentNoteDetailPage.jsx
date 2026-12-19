import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api/client';
import { formatDateTime } from '../../components/teacher/TeacherUI';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import StateDisplay from '../../components/ui/StateDisplay';
import { ROUTES } from '../../utils/routes';
import '../teacher/TeacherPages.css';
import '../notes/NotesPages.css';

export default function StudentNoteDetailPage() {
  const { noteId } = useParams();
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['student', 'notes', 'detail', noteId],
    queryFn: () => api.get(`/student/notes/${noteId}`),
    refetchOnMount: 'always',
    retry: false,
  });

  useEffect(() => {
    if (data?.note) {
      queryClient.invalidateQueries({ queryKey: ['student', 'notes', 'list'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    }
  }, [data, queryClient]);

  const note = data?.note;

  return (
    <div className="teacher-page">
      <Link to={ROUTES.STUDENT_NOTES} className="notes-back-link">
        <ArrowLeft size={16} aria-hidden="true" />
        Back to My Notes
      </Link>

      {isLoading && <StateDisplay type="loading" title="Opening note…" />}

      {error && (
        <Alert variant="error" title="Could not open note">
          {error.status === 404
            ? 'This note is no longer available to you. It may have been removed or reassigned.'
            : error.message || 'Please try again.'}
        </Alert>
      )}

      {note && (
        <Card className="notes-detail-card">
          <div className="notes-detail-head">
            <div>
              <Badge variant="primary">{note.subjectName}</Badge>
              <h1>{note.title}</h1>
              <div className="notes-detail-meta">
                <span>{note.className}</span>
                <span>From {note.teacherName}</span>
                <span>Published {formatDateTime(note.publishedAt)}</span>
              </div>
            </div>
            <Badge variant="success">
              <CheckCircle2 size={14} aria-hidden="true" />
              Read
            </Badge>
          </div>

          <div className="notes-detail-content">{note.content}</div>

          <div className="notes-detail-foot">
            <Badge variant={note.audienceType === 'student' ? 'info' : 'neutral'}>
              {note.audienceType === 'student' ? 'Sent only to you' : 'Sent to your class'}
            </Badge>
            <span className="notes-muted">Opened {formatDateTime(note.readAt)}</span>
          </div>
        </Card>
      )}
    </div>
  );
}
