import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock3,
  FileText,
  Lock,
  PlayCircle,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { api } from '../../api/client';
import { difficultyLabel, formatLearningDate } from '../../components/learning/LearningUtils';
import { LearningPageHeader } from '../../components/learning/LearningUI';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import ProgressBar from '../../components/ui/ProgressBar';
import StateDisplay from '../../components/ui/StateDisplay';
import { ROUTES } from '../../utils/routes';
import '../learning/LearningPages.css';

export default function StudentTopicDetailPage() {
  const { topicId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const topicQuery = useQuery({
    queryKey: ['student', 'learning', 'topic', topicId],
    queryFn: () => api.get(`/student/topics/${topicId}`),
    enabled: Boolean(topicId),
  });

  const readMutation = useMutation({
    mutationFn: () => api.post(`/student/topics/${topicId}/notes/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student', 'learning'] });
    },
  });

  if (topicQuery.isLoading) {
    return <StateDisplay type="loading" title="Loading topic…" />;
  }

  if (topicQuery.error) {
    const locked = topicQuery.error.code === 'TOPIC_LOCKED';
    return (
      <div className="learning-page">
        <Alert
          variant={locked ? 'warning' : 'error'}
          title={locked ? 'This topic is not available yet' : 'Could not load this topic'}
        >
          {topicQuery.error.message || 'Please go back and try another topic.'}
        </Alert>
        <Button to={ROUTES.STUDENT_SUBJECTS} variant="outline">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to subjects
        </Button>
      </div>
    );
  }

  const topic = topicQuery.data.topic;
  const notes = topicQuery.data.notes ?? [];
  const progress = topicQuery.data.progress;
  const practiceTests = topicQuery.data.practiceTests ?? [];
  const mock = topicQuery.data.mock;
  const allTestsDone = progress.allRequiredTestsCompleted;
  const requiredTests = new Map(practiceTests.map((test) => [test.id, test]));
  const remainingRequired = (progress.remainingRequiredTests ?? [])
    .map((id) => requiredTests.get(id))
    .filter(Boolean);

  function startTest(kind, id, extra = {}) {
    navigate(`/student/learning-tests/${kind}/${id}`, {
      state: {
        title: extra.title,
        topicTitle: topic.title,
        topicId: topic.id,
      },
    });
  }

  return (
    <div className="learning-page">
      <LearningPageHeader
        eyebrow={`Week ${topic.weekNumber ?? 1} · ${topic.subject.name}`}
        title={topic.title}
        description={topic.description}
        actions={
          <Button to={`${ROUTES.STUDENT_SUBJECTS}/${topic.subjectId}`} variant="outline">
            <ArrowLeft size={16} aria-hidden="true" />
            Back to {topic.subject.name}
          </Button>
        }
      />

      <section className="topic-hero">
        <div>
          <span className="learning-pill">
            <Sparkles size={13} aria-hidden="true" />
            {difficultyLabel(topic.difficulty)}
          </span>
          <h1>{topic.learningObjective || topic.title}</h1>
          <p>
            {topic.estimatedMinutes
              ? `About ${topic.estimatedMinutes} minutes of learning.`
              : 'Work through the notes at your own pace.'}{' '}
            Read the notes, then complete every required practice test to unlock the topic mock.
          </p>
          <div className="learning-meta" style={{ marginTop: 'var(--space-3)' }}>
            <span className="learning-pill">
              <BookOpen size={12} aria-hidden="true" />
              {notes.length} note {notes.length === 1 ? 'card' : 'cards'}
            </span>
            <span className="learning-pill">
              <ClipboardList size={12} aria-hidden="true" />
              {practiceTests.length} practice {practiceTests.length === 1 ? 'test' : 'tests'}
            </span>
            <span className="learning-pill">
              <Target size={12} aria-hidden="true" />
              {mock ? (mock.unlocked || mock.completed ? 'Mock unlocked' : 'Mock locked') : 'No mock'}
            </span>
          </div>
        </div>
        <div className="topic-progress-panel">
          <strong>{progress.isCompleted ? 'Topic complete' : 'Your progress'}</strong>
          <span>
            Read notes · Finish required tests · Pass the mock
          </span>
          <ProgressBar
            value={progress.isCompleted ? 100 : progress.notesRead ? (allTestsDone ? 75 : 35) : 10}
            label="Steps"
          />
        </div>
      </section>

      {progress.isCompleted && (
        <Alert variant="success" title="Well done — this topic is complete!">
          You read the notes, finished every required practice test, and completed the topic mock.
        </Alert>
      )}

      <div className="learning-grid learning-grid--two">
        <section aria-labelledby="topic-notes-heading">
          <div className="learning-stack">
            <Card>
              <div className="learning-section-head">
                <div>
                  <h2 id="topic-notes-heading">
                    <FileText size={19} aria-hidden="true" />
                    Topic notes
                  </h2>
                  <p>Read each card carefully before you try the tests.</p>
                </div>
                {progress.notesRead ? (
                  <Badge variant="secondary">
                    <CheckCircle2 size={13} aria-hidden="true" />
                    Notes read
                  </Badge>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => readMutation.mutate()}
                    disabled={readMutation.isPending}
                  >
                    {readMutation.isPending ? 'Saving…' : 'I have finished reading'}
                  </Button>
                )}
              </div>

              {readMutation.error && (
                <Alert variant="error" title="Could not save your reading progress">
                  {readMutation.error.message}
                </Alert>
              )}

              {notes.length === 0 ? (
                <div className="learning-empty">
                  <strong>No notes have been published for this topic yet.</strong>
                  Please check back later or ask your teacher.
                </div>
              ) : (
                <div className="learning-stack">
                  {notes.map((note) => (
                    <Card key={note.id} className="topic-note-card">
                      <h2>{note.title}</h2>
                      <div className="topic-note-body">{note.content}</div>

                      {note.examples?.length > 0 && (
                        <>
                          <h3>Examples</h3>
                          {note.examples.map((example, index) => (
                            <div key={`${note.id}-example-${index}`} className="topic-note-example">
                              {example}
                            </div>
                          ))}
                        </>
                      )}

                      {note.importantPoints?.length > 0 && (
                        <>
                          <h3>Remember these points</h3>
                          <ul className="topic-note-list">
                            {note.importantPoints.map((point, index) => (
                              <li key={`${note.id}-point-${index}`}>{point}</li>
                            ))}
                          </ul>
                        </>
                      )}

                      {note.imageUrl && (
                        <img
                          src={note.imageUrl}
                          alt={`Illustration for ${note.title}`}
                          className="topic-note-image"
                          loading="lazy"
                        />
                      )}
                    </Card>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </section>

        <div className="learning-stack">
          <Card>
            <div className="learning-section-head">
              <div>
                <h2>
                  <ClipboardList size={19} aria-hidden="true" />
                  Practice tests
                </h2>
                <p>Required tests unlock the topic mock.</p>
              </div>
              <Badge variant={allTestsDone ? 'secondary' : 'warning'}>
                {progress.completedRequiredTestIds?.length ?? 0}/
                {progress.requiredTestIds?.length ?? 0} required
              </Badge>
            </div>

            {practiceTests.length === 0 ? (
              <div className="learning-empty">
                <strong>No practice tests yet.</strong>
                Your teacher has not added practice questions for this topic.
              </div>
            ) : (
              <div className="topic-test-list">
                {practiceTests.map((test) => (
                  <div key={test.id} className="topic-test-card" style={{ padding: 0 }}>
                    <div className="topic-test-card__main">
                      <span className="topic-test-card__icon">
                        <PlayCircle size={20} aria-hidden="true" />
                      </span>
                      <div>
                        <h3>{test.title}</h3>
                        <p>
                          {test.questionCount} questions
                          {test.durationMinutes ? ` · ${test.durationMinutes} min` : ' · No timer'} ·{' '}
                          {test.requiredForMock ? 'Required for mock' : 'Optional practice'}
                        </p>
                        <div className="learning-meta" style={{ marginTop: '0.4rem' }}>
                          {test.attemptCount > 0 ? (
                            <>
                              <span className="learning-pill learning-pill--success">
                                Best {test.bestScore}%
                              </span>
                              <span className="learning-pill">{test.attemptCount} attempts</span>
                            </>
                          ) : (
                            <span className="learning-pill">Not attempted</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="topic-test-card__actions">
                      {test.questionCount === 0 ? (
                        <Badge variant="neutral">No questions</Badge>
                      ) : (
                        <Button
                          variant={test.attemptCount > 0 ? 'outline' : 'primary'}
                          size="sm"
                          onClick={() =>
                            startTest('practice', test.id, { title: test.title })
                          }
                        >
                          {test.attemptCount > 0 ? 'Try again' : 'Start test'}
                          <ArrowRight size={14} aria-hidden="true" />
                        </Button>
                      )}
                      {test.bestAttemptId && (
                        <Link
                          to={`/student/learning-results/${test.bestAttemptId}`}
                          className="ui-btn ui-btn--outline ui-btn--sm"
                        >
                          Best result
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <div className="learning-section-head">
              <div>
                <h2>
                  <Trophy size={19} aria-hidden="true" />
                  Topic mock
                </h2>
                <p>One attempt. Complete all required tests first.</p>
              </div>
              {mock?.completed ? (
                <Badge variant="secondary">Completed</Badge>
              ) : mock?.unlocked ? (
                <Badge variant="info">Unlocked</Badge>
              ) : (
                <Badge variant="neutral">Locked</Badge>
              )}
            </div>

            {!mock ? (
              <div className="learning-empty">
                <strong>No topic mock for this lesson.</strong>
                This topic is completed through notes and practice tests.
              </div>
            ) : (
              <div className="learning-stack">
                <div>
                  <h3 style={{ margin: '0 0 0.25rem' }}>{mock.title}</h3>
                  <p className="text-secondary" style={{ margin: 0 }}>
                    {mock.questionCount} questions
                    {mock.durationMinutes ? ` · ${mock.durationMinutes} min` : ' · No timer'} · Pass
                    mark {mock.passingScore}%
                  </p>
                </div>

                {mock.completed ? (
                  <>
                    <Alert variant="success" title="Mock completed">
                      Your best score is {mock.bestScore}%.
                    </Alert>
                    {mock.bestAttempt?.id && (
                      <Link
                        to={`/student/learning-results/${mock.bestAttempt.id}`}
                        className="ui-btn ui-btn--primary ui-btn--sm"
                      >
                        Review my result
                        <ArrowRight size={14} aria-hidden="true" />
                      </Link>
                    )}
                  </>
                ) : mock.unlocked ? (
                  <>
                    <Alert variant="info" title="Your mock is ready">
                      The mock can only be taken once, so make sure you have reviewed the notes and
                      practice tests before you start.
                    </Alert>
                    <Button
                      variant="primary"
                      onClick={() => startTest('mock', mock.id, { title: mock.title })}
                      disabled={mock.questionCount === 0}
                    >
                      <Lock size={15} aria-hidden="true" />
                      Start topic mock
                    </Button>
                  </>
                ) : (
                  <>
                    <div className="topic-locked-banner">
                      <Lock size={20} aria-hidden="true" />
                      <div>
                        <strong>The mock is locked until your required tests are complete.</strong>
                        {remainingRequired.length > 0
                          ? ` Finish: ${remainingRequired.map((test) => test.title).join(', ')}.`
                          : ' Complete the required practice tests to unlock it.'}
                      </div>
                    </div>
                    <div className="learning-meta">
                      <span className="learning-pill">
                        <Clock3 size={12} aria-hidden="true" />
                        {remainingRequired.length} required test
                        {remainingRequired.length === 1 ? '' : 's'} left
                      </span>
                    </div>
                  </>
                )}
              </div>
            )}
          </Card>

          <Card>
            <div className="learning-section-head">
              <h2>
                <Target size={19} aria-hidden="true" />
                Topic checklist
              </h2>
            </div>
            <div className="learning-stack">
              <span className="learning-pill">
                {progress.notesRead ? <CheckCircle2 size={13} /> : <Lock size={13} />}
                Notes read
              </span>
              <span className="learning-pill">
                {allTestsDone ? <CheckCircle2 size={13} /> : <Lock size={13} />}
                Required tests completed
              </span>
              <span className="learning-pill">
                {progress.mockCompleted ? <CheckCircle2 size={13} /> : <Lock size={13} />}
                Topic mock completed
              </span>
              {topic.releaseDate && (
                <span className="learning-pill">
                  Released {formatLearningDate(topic.releaseDate)}
                </span>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
