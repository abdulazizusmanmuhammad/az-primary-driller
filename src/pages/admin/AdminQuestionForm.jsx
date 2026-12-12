import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import StateDisplay from '../../components/ui/StateDisplay';
import {
  createEmptyQuestion,
  DIFFICULTY_LEVELS,
  QUESTION_TYPES,
} from '../../data/questions';
import { useCurriculum } from '../../hooks/useCurriculum';
import { useQuestions } from '../../hooks/useQuestions';
import { ROUTES } from '../../utils/routes';
import '../public/PublicPages.css';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export default function AdminQuestionForm() {
  const navigate = useNavigate();
  const { questionId } = useParams();
  const { questions, saveQuestion } = useQuestions();
  const { classes, subjects, topics } = useCurriculum();

  const isCreateRoute =
    !questionId || questionId === ':questionId' || questionId === 'new';
  const existingQuestion = isCreateRoute
    ? null
    : questions.find((question) => question.id === questionId);
  const isEdit = Boolean(existingQuestion);
  const notFound = !isCreateRoute && !existingQuestion;

  const [form, setForm] = useState(() => {
    if (existingQuestion) {
      return {
        ...createEmptyQuestion(),
        ...existingQuestion,
        options:
          existingQuestion.options?.length > 0
            ? [...existingQuestion.options]
            : ['', '', '', ''],
      };
    }
    return createEmptyQuestion();
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');

  const availableTopics = topics.filter(
    (topic) => topic.classId === form.classId && topic.subjectId === form.subjectId
  );
  const filledOptions = form.options.filter((option) => option.trim());
  const isMcq = form.type === QUESTION_TYPES.MCQ;

  function clearError(field) {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    clearError(field);
    if (submitError) setSubmitError('');
  }

  function handleClassChange(value) {
    setForm((prev) => ({ ...prev, classId: value, subjectId: '', topicId: '' }));
    clearError('classId');
    clearError('subjectId');
    clearError('topicId');
  }

  function handleSubjectChange(value) {
    setForm((prev) => ({ ...prev, subjectId: value, topicId: '' }));
    clearError('subjectId');
    clearError('topicId');
  }

  function handleTypeChange(value) {
    setForm((prev) =>
      value === QUESTION_TYPES.TRUE_FALSE
        ? { ...prev, type: value, options: ['True', 'False'], correctAnswer: '' }
        : { ...prev, type: value, options: ['', '', '', ''], correctAnswer: '' }
    );
    clearError('type');
    clearError('options');
    clearError('correctAnswer');
  }

  function updateOption(index, value) {
    setForm((prev) => {
      const nextOptions = [...prev.options];
      nextOptions[index] = value;
      const correctAnswer =
        prev.correctAnswer && !nextOptions.includes(prev.correctAnswer)
          ? ''
          : prev.correctAnswer;
      return { ...prev, options: nextOptions, correctAnswer };
    });
    clearError('options');
    clearError('correctAnswer');
  }

  function validate() {
    const nextErrors = {};
    if (!form.classId) nextErrors.classId = 'Please select a class.';
    if (!form.subjectId) nextErrors.subjectId = 'Please select a subject.';
    if (!form.topicId) nextErrors.topicId = 'Please select a topic.';
    if (!form.question.trim()) nextErrors.question = 'Please enter the question.';

    if (isMcq) {
      if (filledOptions.length < 2) {
        nextErrors.options = 'Please provide at least two answer options.';
      }
      if (!form.correctAnswer) {
        nextErrors.correctAnswer = 'Please select the correct answer.';
      } else if (!filledOptions.includes(form.correctAnswer)) {
        nextErrors.correctAnswer = 'The correct answer must be one of the filled options.';
      }
    } else if (!['True', 'False'].includes(form.correctAnswer)) {
      nextErrors.correctAnswer = 'Please select True or False.';
    }

    if (!form.explanation.trim()) {
      nextErrors.explanation = 'Please add an explanation for the answer.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function handleSubmit(event) {
    event.preventDefault();
    setSubmitError('');
    if (!validate()) return;

    try {
      const payload = {
        ...form,
        question: form.question.trim(),
        explanation: form.explanation.trim(),
        options: isMcq ? form.options.map((option) => option.trim()) : ['True', 'False'],
        correctAnswer: form.correctAnswer,
      };
      saveQuestion(payload);
      navigate(ROUTES.ADMIN_QUESTIONS);
    } catch {
      setSubmitError('Failed to save question. Please try again.');
    }
  }

  if (notFound) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
        <Button to={ROUTES.ADMIN_QUESTIONS} variant="outline" size="sm">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to Question Bank
        </Button>
        <StateDisplay
          type="error"
          title="Question not found"
          message="The question you are trying to edit does not exist. It may have been deleted."
        />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
        <Button to={ROUTES.ADMIN_QUESTIONS} variant="outline" size="sm">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to Question Bank
        </Button>
        <div>
          <Badge variant="neutral">Question Bank</Badge>
          <h1 style={{ marginTop: 'var(--space-2)', marginBottom: 0 }}>
            {isEdit ? 'Edit Question' : 'Add New Question'}
          </h1>
        </div>
      </div>

      {submitError && (
        <Alert variant="error" title="Save Failed">{submitError}</Alert>
      )}

      <Card variant="elevated" style={{ maxWidth: '760px' }}>
        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 'var(--space-4)',
            }}
          >
            <div className="form-field">
              <label className="form-label" htmlFor="q-class">Primary Class</label>
              <select
                id="q-class"
                className={`form-select ${errors.classId ? 'form-select--error' : ''}`.trim()}
                value={form.classId}
                onChange={(event) => handleClassChange(event.target.value)}
                aria-invalid={Boolean(errors.classId)}
              >
                <option value="">— Select Class —</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>{cls.name}</option>
                ))}
              </select>
              {errors.classId && <span className="form-error">{errors.classId}</span>}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="q-subject">Subject</label>
              <select
                id="q-subject"
                className={`form-select ${errors.subjectId ? 'form-select--error' : ''}`.trim()}
                value={form.subjectId}
                onChange={(event) => handleSubjectChange(event.target.value)}
                disabled={!form.classId}
                aria-invalid={Boolean(errors.subjectId)}
              >
                <option value="">— Select Subject —</option>
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>{subject.name}</option>
                ))}
              </select>
              {errors.subjectId && <span className="form-error">{errors.subjectId}</span>}
            </div>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="q-topic">Topic</label>
            <select
              id="q-topic"
              className={`form-select ${errors.topicId ? 'form-select--error' : ''}`.trim()}
              value={form.topicId}
              onChange={(event) => handleChange('topicId', event.target.value)}
              disabled={!form.subjectId || availableTopics.length === 0}
              aria-invalid={Boolean(errors.topicId)}
            >
              <option value="">— Select Topic —</option>
              {availableTopics.map((topic) => (
                <option key={topic.id} value={topic.id}>{topic.title}</option>
              ))}
            </select>
            {form.subjectId && availableTopics.length === 0 && (
              <span className="form-error">No topics available for this class and subject.</span>
            )}
            {errors.topicId && <span className="form-error">{errors.topicId}</span>}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 'var(--space-4)',
            }}
          >
            <div className="form-field">
              <label className="form-label" htmlFor="q-type">Question Type</label>
              <select
                id="q-type"
                className="form-select"
                value={form.type}
                onChange={(event) => handleTypeChange(event.target.value)}
              >
                <option value={QUESTION_TYPES.MCQ}>Multiple Choice</option>
                <option value={QUESTION_TYPES.TRUE_FALSE}>True / False</option>
              </select>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="q-difficulty">Difficulty Level</label>
              <select
                id="q-difficulty"
                className="form-select"
                value={form.difficulty}
                onChange={(event) => handleChange('difficulty', event.target.value)}
              >
                {DIFFICULTY_LEVELS.map((level) => (
                  <option key={level} value={level}>{level}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="q-question">Question Text</label>
            <textarea
              id="q-question"
              className={`form-textarea ${errors.question ? 'form-textarea--error' : ''}`.trim()}
              rows={3}
              value={form.question}
              onChange={(event) => handleChange('question', event.target.value)}
              aria-invalid={Boolean(errors.question)}
              placeholder="Type the question learners will answer…"
            />
            {errors.question && <span className="form-error">{errors.question}</span>}
          </div>

          {isMcq && (
            <div className="form-field">
              <label className="form-label">Answer Options</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                {form.options.map((option, index) => (
                  <div
                    key={OPTION_LETTERS[index] || index}
                    style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}
                  >
                    <Badge variant="neutral">{OPTION_LETTERS[index] || index + 1}</Badge>
                    <input
                      className={`form-input ${errors.options ? 'form-input--error' : ''}`.trim()}
                      value={option}
                      onChange={(event) => updateOption(index, event.target.value)}
                      placeholder={`Option ${OPTION_LETTERS[index] || index + 1}`}
                      aria-invalid={Boolean(errors.options)}
                    />
                  </div>
                ))}
              </div>
              {errors.options && <span className="form-error">{errors.options}</span>}
            </div>
          )}

          <div className="form-field">
            <label className="form-label" htmlFor="q-correct">Correct Answer</label>
            <select
              id="q-correct"
              className={`form-select ${errors.correctAnswer ? 'form-select--error' : ''}`.trim()}
              value={form.correctAnswer}
              onChange={(event) => handleChange('correctAnswer', event.target.value)}
              aria-invalid={Boolean(errors.correctAnswer)}
            >
              <option value="">— Select Correct Answer —</option>
              {isMcq
                ? filledOptions.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))
                : (
                    <>
                      <option value="True">True</option>
                      <option value="False">False</option>
                    </>
                  )}
            </select>
            {errors.correctAnswer && <span className="form-error">{errors.correctAnswer}</span>}
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="q-explanation">Explanation</label>
            <textarea
              id="q-explanation"
              className={`form-textarea ${errors.explanation ? 'form-textarea--error' : ''}`.trim()}
              rows={3}
              value={form.explanation}
              onChange={(event) => handleChange('explanation', event.target.value)}
              aria-invalid={Boolean(errors.explanation)}
              placeholder="Explain why the answer is correct…"
            />
            {errors.explanation && <span className="form-error">{errors.explanation}</span>}
          </div>

          <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-2)', flexWrap: 'wrap' }}>
            <Button type="submit" variant="primary" size="lg">
              <Save size={18} aria-hidden="true" />
              {isEdit ? 'Update Question' : 'Create Question'}
            </Button>
            <Button to={ROUTES.ADMIN_QUESTIONS} variant="outline" size="lg">
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
