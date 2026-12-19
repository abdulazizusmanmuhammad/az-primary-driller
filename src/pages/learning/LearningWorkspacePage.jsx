import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  LayoutDashboard,
  Radio,
  Users,
} from 'lucide-react';
import { api } from '../../api/client';
import LearningContentManager, {
  LearningProgressPanel,
} from '../../components/learning/LearningContentManager';
import { LearningPageHeader } from '../../components/learning/LearningUI';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import StateDisplay from '../../components/ui/StateDisplay';
import AdminAcademicCalendar from '../admin/AdminAcademicCalendar';
import AdminLiveMonitor from '../admin/AdminLiveMonitor';
import './LearningPages.css';

const BASE_TABS = [
  { id: 'content', label: 'Content studio', icon: BookOpen },
  { id: 'progress', label: 'Progress and results', icon: BarChart3 },
];

const ADMIN_TABS = [
  { id: 'calendar', label: 'Academic calendar', icon: CalendarDays },
  { id: 'live', label: 'Live classes', icon: Radio },
];

export default function LearningWorkspacePage({ scope }) {
  const isAdmin = scope === 'admin';
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab') || 'content';
  const availableTabs = useMemo(
    () => (isAdmin ? [...BASE_TABS, ...ADMIN_TABS] : BASE_TABS),
    [isAdmin]
  );
  const activeTab = availableTabs.some((tab) => tab.id === requestedTab)
    ? requestedTab
    : 'content';

  const classesQuery = useQuery({
    queryKey: [scope, 'learning', 'classes'],
    queryFn: () => api.get(isAdmin ? '/classes' : '/teacher/classes'),
  });

  const subjectsQuery = useQuery({
    queryKey: [scope, 'learning', 'subjects'],
    queryFn: () => api.get('/subjects'),
    enabled: isAdmin,
  });

  const overviewQuery = useQuery({
    queryKey: [scope, 'learning', 'overview'],
    queryFn: () => api.get(`/${scope}/learning/overview`),
  });

  const classes = classesQuery.data?.classes ?? [];
  const subjects = subjectsQuery.data?.subjects ?? [];
  const overview = overviewQuery.data?.overview;

  function selectTab(tabId) {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tabId);
    setSearchParams(next, { replace: true });
  }

  return (
    <div className="learning-page">
      <LearningPageHeader
        eyebrow={isAdmin ? 'Learning administration' : 'Weekly learning'}
        title={isAdmin ? 'Learning studio' : 'My learning studio'}
        description={
          isAdmin
            ? 'Create weekly topics, notes, practice tests, and mocks; monitor progress; and manage the academic calendar and live classes.'
            : 'Publish weekly topics, write lesson notes, build auto-marked tests, and follow every learner’s progress.'
        }
        actions={
          <Badge variant="primary">
            <LayoutDashboard size={13} aria-hidden="true" />
            {overview ? `${overview.publishedTopics}/${overview.topics} published` : 'Workspace'}
          </Badge>
        }
      />

      {overview && (
        <div className="learning-stat-grid">
          <Card className="learning-stat">
            <span className="learning-stat__label">
              <BookOpen size={16} aria-hidden="true" />
              Topics
            </span>
            <span className="learning-stat__value">{overview.topics}</span>
            <span className="learning-stat__hint">{overview.draftTopics} drafts</span>
          </Card>
          <Card className="learning-stat">
            <span className="learning-stat__label">Notes</span>
            <span className="learning-stat__value">{overview.topicNotes}</span>
            <span className="learning-stat__hint">Lesson note cards</span>
          </Card>
          <Card className="learning-stat">
            <span className="learning-stat__label">Practice tests</span>
            <span className="learning-stat__value">{overview.practiceTests}</span>
            <span className="learning-stat__hint">{overview.topicMocks} topic mocks</span>
          </Card>
          <Card className="learning-stat">
            <span className="learning-stat__label">
              <Users size={16} aria-hidden="true" />
              Students
            </span>
            <span className="learning-stat__value">{overview.students}</span>
            <span className="learning-stat__hint">
              {isAdmin ? `${overview.teachers} active teachers` : 'In your classes'}
            </span>
          </Card>
        </div>
      )}

      <nav className="learning-tabs" aria-label="Learning workspace sections">
        {availableTabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              className={`learning-tab ${activeTab === tab.id ? 'learning-tab--active' : ''}`.trim()}
              aria-current={activeTab === tab.id ? 'page' : undefined}
              onClick={() => selectTab(tab.id)}
            >
              <Icon size={15} aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </nav>

      {classesQuery.isLoading && <StateDisplay type="loading" title="Loading classes…" />}
      {classesQuery.error && (
        <Alert variant="error" title="Could not load classes">
          {classesQuery.error.message}
        </Alert>
      )}

      {!classesQuery.isLoading && !classesQuery.error && activeTab === 'content' && (
        <LearningContentManager scope={scope} classes={classes} subjects={subjects} />
      )}
      {!classesQuery.isLoading && !classesQuery.error && activeTab === 'progress' && (
        <LearningProgressPanel
          scope={scope}
          classes={classes}
          subjects={subjects}
          showResults
        />
      )}
      {isAdmin && activeTab === 'calendar' && <AdminAcademicCalendar />}
      {isAdmin && activeTab === 'live' && (
        <AdminLiveMonitor classes={classes} subjects={subjects} />
      )}
    </div>
  );
}
