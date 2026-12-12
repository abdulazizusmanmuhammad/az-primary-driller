import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare, Send } from 'lucide-react';
import { useState } from 'react';
import { api } from '../../api/client';
import {
  PageHeader,
  QueryState,
  formatDateTime,
} from '../../components/teacher/TeacherUI';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import './TeacherPages.css';

const EMPTY_FORM = { classId: '', subjectId: '', title: '', body: '' };

export default function TeacherMessagesPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');

  const classesQuery = useQuery({
    queryKey: ['teacher', 'classes'],
    queryFn: () => api.get('/teacher/classes'),
  });

  const messagesQuery = useQuery({
    queryKey: ['teacher', 'messages'],
    queryFn: () => api.get('/teacher/messages'),
  });

  const selectedClass = classesQuery.data?.classes?.find((item) => item.id === form.classId);
  const subjectOptions = selectedClass?.subjects ?? [];

  const sendMutation = useMutation({
    mutationFn: (payload) => api.post('/teacher/messages', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher'] });
      setForm(EMPTY_FORM);
      setError('');
    },
    onError: (mutationError) => setError(mutationError.message),
  });

  function handleSubmit(event) {
    event.preventDefault();
    setError('');
    sendMutation.mutate({
      classId: form.classId,
      subjectId: form.subjectId || null,
      title: form.title,
      body: form.body,
    });
  }

  const messages = messagesQuery.data?.messages ?? [];

  return (
    <div className="teacher-page">
      <PageHeader
        eyebrow="Messages"
        title="Class announcements"
        description="Send a class-wide announcement. Every student in the class receives a notification."
      />

      {error && (
        <div className="teacher-alert">
          <Alert variant="error" title="Could not send message">
            {error}
          </Alert>
        </div>
      )}

      <Card className="teacher-form-card">
        <h2>New announcement</h2>
        <form className="teacher-form" onSubmit={handleSubmit}>
          <div className="teacher-form-grid">
            <label>
              <span>Class</span>
              <select
                required
                value={form.classId}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    classId: event.target.value,
                    subjectId: '',
                  }))
                }
              >
                <option value="">Select class</option>
                {(classesQuery.data?.classes ?? []).map((classGroup) => (
                  <option key={classGroup.id} value={classGroup.id}>{classGroup.name}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Subject (optional)</span>
              <select
                value={form.subjectId}
                onChange={(event) => setForm((current) => ({ ...current, subjectId: event.target.value }))}
                disabled={!form.classId}
              >
                <option value="">All subjects</option>
                {subjectOptions.map((subject) => (
                  <option key={subject.id} value={subject.id}>{subject.name}</option>
                ))}
              </select>
            </label>
          </div>
          <label>
            <span>Title</span>
            <input
              required
              value={form.title}
              onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
              placeholder="e.g. Remember to bring your workbook"
            />
          </label>
          <label>
            <span>Message</span>
            <textarea
              required
              rows={4}
              value={form.body}
              onChange={(event) => setForm((current) => ({ ...current, body: event.target.value }))}
            />
          </label>
          <div className="teacher-form-actions">
            <Button type="submit" variant="primary" disabled={sendMutation.isPending}>
              <Send size={16} aria-hidden="true" />
              {sendMutation.isPending ? 'Sending…' : 'Send announcement'}
            </Button>
          </div>
        </form>
      </Card>

      <QueryState
        isLoading={messagesQuery.isLoading}
        error={messagesQuery.error}
        isEmpty={messages.length === 0}
        emptyTitle="No announcements yet"
        emptyMessage="Send a class announcement to keep students informed."
      >
        <div className="teacher-message-list">
          {messages.map((message) => (
            <Card key={message.id} className="teacher-message-card">
              <div className="teacher-card-heading">
                <div>
                  <h2>{message.title}</h2>
                  <p>
                    {message.class.name}
                    {message.subject ? ` · ${message.subject.name}` : ' · All subjects'}
                  </p>
                </div>
                <Badge variant="primary">
                  <MessageSquare size={13} aria-hidden="true" />
                  Announcement
                </Badge>
              </div>
              <p>{message.body}</p>
              <span className="teacher-table__subtext">{formatDateTime(message.createdAt)}</span>
            </Card>
          ))}
        </div>
      </QueryState>
    </div>
  );
}
