/* eslint-disable react-hooks/set-state-in-effect */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../../api/client';
import { ROUTES } from '../../utils/routes';
import './NotificationBell.css';

function formatNotificationTime(value) {
  if (!value) return '';
  const date = new Date(value);
  const diffMinutes = Math.floor((Date.now() - date.getTime()) / 60_000);

  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'short' }).format(date);
}

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get('/notifications'),
    refetchInterval: 30_000,
    staleTime: 10_000,
  });

  const notifications = data?.notifications ?? [];
  const unreadCount = data?.unreadCount ?? 0;

  // Close the dropdown when navigating to a new route.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;

    function handlePointerDown(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') setOpen(false);
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  function invalidateNotificationCaches() {
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
    queryClient.invalidateQueries({ queryKey: ['student', 'notes'] });
    queryClient.invalidateQueries({ queryKey: ['teacher', 'notes'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'notes'] });
  }

  const readMutation = useMutation({
    mutationFn: (id) => api.patch(`/notifications/${id}/read`),
    onSuccess: invalidateNotificationCaches,
  });

  const readAllMutation = useMutation({
    mutationFn: () => api.post('/notifications/read-all'),
    onSuccess: invalidateNotificationCaches,
  });

  function handleNotificationClick(notification) {
    if (!notification.readAt) {
      readMutation.mutate(notification.id);
    }

    const isStudent = pathname.startsWith(ROUTES.STUDENT_DASHBOARD);
    const isTeacher = pathname.startsWith(ROUTES.TEACHER_DASHBOARD);
    const isAdmin = pathname.startsWith(ROUTES.ADMIN_DASHBOARD);
    const { entityType, entityId } = notification;

    if (entityType === 'teacher_note' && entityId) {
      setOpen(false);
      if (isStudent) navigate(`${ROUTES.STUDENT_NOTES}/${entityId}`);
      else if (isTeacher) navigate(ROUTES.TEACHER_NOTES);
      else if (isAdmin) navigate(ROUTES.ADMIN_NOTES);
      return;
    }

    if (isStudent) {
      if (entityType === 'topic' && entityId) {
        setOpen(false);
        navigate(`/student/topics/${entityId}`);
      } else if (entityType === 'practice_test' && entityId) {
        setOpen(false);
        navigate(`/student/learning-tests/practice/${entityId}`);
      } else if (entityType === 'topic_mock' && entityId) {
        setOpen(false);
        navigate(`/student/learning-tests/mock/${entityId}`);
      } else if (entityType === 'class_session' || entityType === 'class_session_soon') {
        setOpen(false);
        navigate(ROUTES.STUDENT_LIVE_CLASSES);
      }
      return;
    }

    if (isTeacher) {
      if (entityType === 'class_session' || entityType === 'class_session_soon') {
        setOpen(false);
        navigate(ROUTES.TEACHER_LIVE_CLASSES);
      } else if (
        ['topic', 'topic_note', 'practice_test', 'topic_mock'].includes(entityType)
      ) {
        setOpen(false);
        navigate(ROUTES.TEACHER_LEARNING);
      }
      return;
    }

    if (isAdmin) {
      if (entityType === 'class_session' || entityType === 'class_session_soon') {
        setOpen(false);
        navigate(`${ROUTES.ADMIN_LEARNING}?tab=live`);
      } else if (
        ['topic', 'topic_note', 'practice_test', 'topic_mock'].includes(entityType)
      ) {
        setOpen(false);
        navigate(ROUTES.ADMIN_LEARNING);
      }
    }
  }

  return (
    <div className="notif-bell" ref={containerRef}>
      <button
        type="button"
        className="notif-bell__trigger"
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((current) => !current)}
      >
        <Bell size={19} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="notif-bell__badge" aria-hidden="true">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="notif-bell__panel" role="dialog" aria-label="Notifications">
          <div className="notif-bell__head">
            <strong>Notifications</strong>
            {unreadCount > 0 && (
              <button
                type="button"
                className="notif-bell__mark-all"
                onClick={() => readAllMutation.mutate()}
                disabled={readAllMutation.isPending}
              >
                <CheckCheck size={14} aria-hidden="true" />
                Mark all read
              </button>
            )}
          </div>

          <div className="notif-bell__list">
            {isLoading && <p className="notif-bell__state">Loading notifications…</p>}
            {error && !isLoading && (
              <p className="notif-bell__state notif-bell__state--error">
                Could not load notifications. Please try again.
              </p>
            )}
            {!isLoading && !error && notifications.length === 0 && (
              <p className="notif-bell__state">You have no notifications yet.</p>
            )}
            {!isLoading &&
              !error &&
              notifications.map((notification) => (
                <button
                  key={notification.id}
                  type="button"
                  className={`notif-bell__item ${
                    notification.readAt ? '' : 'notif-bell__item--unread'
                  }`.trim()}
                  onClick={() => handleNotificationClick(notification)}
                >
                  <span className="notif-bell__dot" aria-hidden="true" />
                  <span className="notif-bell__body">
                    <span className="notif-bell__title">{notification.title}</span>
                    <span className="notif-bell__message">{notification.message}</span>
                    <span className="notif-bell__time">
                      {formatNotificationTime(notification.createdAt)}
                    </span>
                  </span>
                </button>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
