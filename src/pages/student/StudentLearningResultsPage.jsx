import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  ClipboardList,
  Clock3,
  Target,
  Trophy,
} from 'lucide-react';
import { api } from '../../api/client';
import { formatDuration, formatLearningDate } from '../../components/learning/LearningUtils';
import { LearningPageHeader } from '../../components/learning/LearningUI';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import StateDisplay from '../../components/ui/StateDisplay';
import { ROUTES } from '../../utils/routes';
import '../learning/LearningPages.css';

export default function StudentLearningResultsPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['student', 'learning', 'results'],
    queryFn: () => api.get('/student/learning-results'),
  });

  const results = data?.results ?? [];
  const summary = data?.summary;

  return (
    <div className="learning-page">
      <LearningPageHeader
        eyebrow="My progress"
        title="Learning results"
        description="Every practice test and topic mock you have submitted, with your best and latest scores."
        actions={
          <Button to={ROUTES.STUDENT_DASHBOARD} variant="outline">
            <ArrowLeft size={16} aria-hidden="true" />
            Dashboard
          </Button>
        }
      />

      {isLoading && <StateDisplay type="loading" title="Loading your results…" />}
      {!isLoading && error && (
        <Alert variant="error" title="Could not load your results">
          {error.message || 'Please try again.'}
        </Alert>
      )}

      {!isLoading && !error && (
        <>
          <div className="learning-stat-grid">
            <Card className="learning-stat">
              <span className="learning-stat__label">
                <Target size={16} aria-hidden="true" />
                Average score
              </span>
              <span className="learning-stat__value">{summary?.averagePercent ?? 0}%</span>
              <span className="learning-stat__hint">Across {summary?.totalAttempts ?? 0} attempts</span>
            </Card>
            <Card className="learning-stat">
              <span className="learning-stat__label">
                <ClipboardList size={16} aria-hidden="true" />
                Practice attempts
              </span>
              <span className="learning-stat__value">{summary?.practiceTests ?? 0}</span>
              <span className="learning-stat__hint">You can retake practice tests</span>
            </Card>
            <Card className="learning-stat">
              <span className="learning-stat__label">
                <Trophy size={16} aria-hidden="true" />
                Topic mocks
              </span>
              <span className="learning-stat__value">{summary?.topicMocks ?? 0}</span>
              <span className="learning-stat__hint">One attempt per topic mock</span>
            </Card>
            <Card className="learning-stat">
              <span className="learning-stat__label">
                <BarChart3 size={16} aria-hidden="true" />
                Completed topics
              </span>
              <span className="learning-stat__value">
                {new Set(results.filter((result) => result.kind === 'topic_mock').map((result) => result.topicId)).size}
              </span>
              <span className="learning-stat__hint">Topics with a submitted mock</span>
            </Card>
          </div>

          {results.length === 0 ? (
            <div className="learning-empty">
              <strong>You have not submitted any learning tests yet.</strong>
              Open a subject, read a topic, then start a practice test. Your results will appear here.
            </div>
          ) : (
            <Card>
              <div className="learning-section-head">
                <div>
                  <h2>
                    <ClipboardList size={20} aria-hidden="true" />
                    All attempts
                  </h2>
                  <p>Newest first.</p>
                </div>
              </div>
              <div className="learning-result-list">
                {results.map((result) => (
                  <Link
                    key={result.id}
                    to={`${ROUTES.STUDENT_LEARNING_RESULTS}/${result.id}`}
                    className="learning-topic-row"
                  >
                    <span className="learning-topic-row__icon">
                      {result.kind === 'topic_mock' ? (
                        <Trophy size={20} aria-hidden="true" />
                      ) : (
                        <ClipboardList size={20} aria-hidden="true" />
                      )}
                    </span>
                    <span className="learning-topic-row__body">
                      <span className="learning-topic-row__title">{result.title}</span>
                      <span className="learning-topic-row__meta">
                        <span>{result.subjectName}</span>
                        <span>·</span>
                        <span>{result.topicTitle}</span>
                        <span>·</span>
                        <span>{result.kind === 'topic_mock' ? 'Topic mock' : 'Practice test'}</span>
                      </span>
                      <span className="learning-topic-row__meta">
                        <span>{formatLearningDate(result.submittedAt)}</span>
                        <span>·</span>
                        <span>
                          <Clock3 size={11} aria-hidden="true" />{' '}
                          {formatDuration(result.durationSeconds)}
                        </span>
                      </span>
                    </span>
                    <span className="learning-topic-row__action">
                      <Badge variant={result.percent >= 50 ? 'secondary' : 'warning'}>
                        {result.percent}%
                      </Badge>
                      <ArrowRight size={16} aria-hidden="true" />
                    </span>
                  </Link>
                ))}
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
