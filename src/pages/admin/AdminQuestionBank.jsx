import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Edit3, Plus, Search, Trash2 } from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import StateDisplay from '../../components/ui/StateDisplay';
import { useCurriculum } from '../../hooks/useCurriculum';
import { useQuestions } from '../../hooks/useQuestions';
import { ROUTES } from '../../utils/routes';
import '../public/PublicPages.css';

const TYPE_LABEL = { mcq: 'Multiple Choice', true_false: 'True / False' };

const DIFFICULTY_VARIANT = {
  Challenge: 'accent',
  Intermediate: 'primary',
  Beginner: 'neutral',
};

export default function AdminQuestionBank() {
  const navigate = useNavigate();
  const { questions, deleteQuestion, publishQuestion } = useQuestions();
  const { classes, subjects, topics } = useCurriculum();
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [topicFilter, setTopicFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const normalizedQuery = search.trim().toLowerCase();
  const visible = questions.filter((question) => {
    const matchesSearch =
      !normalizedQuery || question.question.toLowerCase().includes(normalizedQuery);
    const matchesClass = classFilter === 'all' || question.classId === classFilter;
    const matchesSubject = subjectFilter === 'all' || question.subjectId === subjectFilter;
    const matchesTopic = topicFilter === 'all' || question.topicId === topicFilter;
    const matchesType = typeFilter === 'all' || question.type === typeFilter;
    return matchesSearch && matchesClass && matchesSubject && matchesTopic && matchesType;
  });

  const classTopics =
    classFilter !== 'all'
      ? topics.filter(
          (topic) =>
            topic.classId === classFilter &&
            (subjectFilter === 'all' || topic.subjectId === subjectFilter)
        )
      : [];

  const questionToDelete = questions.find((question) => question.id === confirmDeleteId);
  const createPath = `${ROUTES.ADMIN_QUESTIONS}/new`;

  function editPath(questionId) {
    return ROUTES.ADMIN_QUESTION_DETAIL.replace(':questionId', questionId);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 'var(--space-3)',
        }}
      >
        <div>
          <Badge variant="neutral">Question Bank</Badge>
          <h1 style={{ marginTop: 'var(--space-3)', marginBottom: 4 }}>Manage Questions</h1>
          <p className="text-secondary" style={{ maxWidth: '64ch', marginBottom: 0 }}>
            Create, edit, publish, and unpublish multiple-choice and true/false questions.
          </p>
        </div>
        <Button to={createPath} variant="primary" size="sm">
          <Plus size={16} aria-hidden="true" />
          Add Question
        </Button>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 'var(--space-3)',
          alignItems: 'center',
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 260px', minWidth: 200 }}>
          <Search
            size={16}
            style={{
              position: 'absolute',
              left: '0.75rem',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--color-text-muted)',
              pointerEvents: 'none',
            }}
            aria-hidden="true"
          />
          <input
            type="search"
            className="form-input"
            placeholder="Search questions…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            style={{ paddingLeft: '2.25rem' }}
            aria-label="Search questions"
          />
        </div>
        <select
          className="form-select"
          value={classFilter}
          onChange={(event) => {
            setClassFilter(event.target.value);
            setSubjectFilter('all');
            setTopicFilter('all');
          }}
          style={{ minWidth: 150 }}
          aria-label="Filter by class"
        >
          <option value="all">All Classes</option>
          {classes.map((cls) => (
            <option key={cls.id} value={cls.id}>{cls.name}</option>
          ))}
        </select>
        <select
          className="form-select"
          value={subjectFilter}
          onChange={(event) => {
            setSubjectFilter(event.target.value);
            setTopicFilter('all');
          }}
          style={{ minWidth: 180 }}
          aria-label="Filter by subject"
        >
          <option value="all">All Subjects</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>{subject.name}</option>
          ))}
        </select>
        <select
          className="form-select"
          value={topicFilter}
          onChange={(event) => setTopicFilter(event.target.value)}
          style={{ minWidth: 180 }}
          aria-label="Filter by topic"
          disabled={classTopics.length === 0}
        >
          <option value="all">All Topics</option>
          {classTopics.map((topic) => (
            <option key={topic.id} value={topic.id}>{topic.title}</option>
          ))}
        </select>
        <select
          className="form-select"
          value={typeFilter}
          onChange={(event) => setTypeFilter(event.target.value)}
          style={{ minWidth: 140 }}
          aria-label="Filter by question type"
        >
          <option value="all">All Types</option>
          <option value="mcq">Multiple Choice</option>
          <option value="true_false">True / False</option>
        </select>
      </div>

      {visible.length === 0 ? (
        <StateDisplay
          type="empty"
          title="No questions found"
          message={
            questions.length === 0
              ? 'Add your first question to build the question bank.'
              : 'Try adjusting your filters or add a new question.'
          }
          actionLabel={questions.length === 0 ? 'Add Question' : 'Reset Filters'}
          onAction={() => {
            if (questions.length === 0) {
              navigate(createPath);
            } else {
              setSearch('');
              setClassFilter('all');
              setSubjectFilter('all');
              setTopicFilter('all');
              setTypeFilter('all');
            }
          }}
        />
      ) : (
        <Card style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-sm)' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--color-border)' }}>
                {['Question', 'Class / Subject', 'Type', 'Difficulty', 'Status', 'Actions'].map((heading) => (
                  <th
                    key={heading}
                    style={{
                      textAlign: 'left',
                      padding: 'var(--space-2) var(--space-3)',
                      fontWeight: 700,
                      color: 'var(--color-text-secondary)',
                      fontSize: 'var(--text-xs)',
                      textTransform: 'uppercase',
                    }}
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((question) => {
                const cls = classes.find((item) => item.id === question.classId);
                const subject = subjects.find((item) => item.id === question.subjectId);
                return (
                  <tr key={question.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: 'var(--space-2) var(--space-3)', fontWeight: 600, maxWidth: '280px' }}>
                      {question.question}
                    </td>
                    <td style={{ padding: 'var(--space-2) var(--space-3)', color: 'var(--color-text-secondary)', fontSize: 'var(--text-xs)' }}>
                      {cls?.name || '—'} / {subject?.name || '—'}
                    </td>
                    <td style={{ padding: 'var(--space-2) var(--space-3)' }}>
                      <Badge variant="neutral">{TYPE_LABEL[question.type] || question.type}</Badge>
                    </td>
                    <td style={{ padding: 'var(--space-2) var(--space-3)' }}>
                      <Badge variant={DIFFICULTY_VARIANT[question.difficulty] || 'neutral'}>
                        {question.difficulty}
                      </Badge>
                    </td>
                    <td style={{ padding: 'var(--space-2) var(--space-3)' }}>
                      <Badge variant={question.isPublished ? 'secondary' : 'neutral'}>
                        {question.isPublished ? 'Published' : 'Draft'}
                      </Badge>
                    </td>
                    <td style={{ padding: 'var(--space-2) var(--space-3)' }}>
                      <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                        <Button size="sm" variant="outline" to={editPath(question.id)}>
                          <Edit3 size={14} aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => publishQuestion(question.id, !question.isPublished)}
                        >
                          {question.isPublished ? 'Unpublish' : 'Publish'}
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => setConfirmDeleteId(question.id)}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      {questionToDelete && (
        <Alert variant="error" title="Confirm Delete">
          Delete this question permanently? Existing attempt records that reference it will keep
          their stored answers, but the question will be removed from the bank.
          <div style={{ marginTop: 'var(--space-3)', fontStyle: 'italic' }}>
            “{questionToDelete.question}”
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 'var(--space-3)' }}>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                deleteQuestion(questionToDelete.id);
                setConfirmDeleteId(null);
              }}
            >
              <Trash2 size={14} aria-hidden="true" />
              Delete Question
            </Button>
            <Button variant="outline" size="sm" onClick={() => setConfirmDeleteId(null)}>
              Cancel
            </Button>
          </div>
        </Alert>
      )}
    </div>
  );
}
