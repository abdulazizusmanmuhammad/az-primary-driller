import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ClipboardList, Save } from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import StateDisplay from '../../components/ui/StateDisplay';
import { createEmptyExamination } from '../../data/examinations';
import { useCurriculum } from '../../hooks/useCurriculum';
import { useExaminations } from '../../hooks/useExaminations';
import { useQuestions } from '../../hooks/useQuestions';
import { ROUTES } from '../../utils/routes';
import '../public/PublicPages.css';

function typeLabel(type) {
  return type === 'true_false' ? 'True / False' : 'Multiple Choice';
}

export default function AdminExaminationForm() {
  const navigate = useNavigate();
  const { examId } = useParams();
  const { classes, subjects, topics } = useCurriculum();
  const { questions } = useQuestions();
  const {
    examinations,
    getQuestionsForExamination,
    saveExamination,
    setExaminationQuestions,
  } = useExaminations();

  // A literal ":examId" template param or an explicit /new path means we are creating.
  const isCreateRoute = !examId || examId === ':examId' || examId === 'new';
  const existingExam = isCreateRoute ? null : examinations.find((exam) => exam.id === examId);
  const isEdit = Boolean(existingExam);
  const notFound = !isCreateRoute && !existingExam;

  const [form, setForm] = useState(() =>
    existingExam
      ? { ...createEmptyExamination(), ...existingExam, topicIds: existingExam.topicIds || [] }
      : createEmptyExamination()
  );
  const [selectedQuestionIds, setSelectedQuestionIds] = useState(() =>
    existingExam ? getQuestionsForExamination(existingExam.id) : []
  );
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');

  const availableTopics = topics.filter(
    (topic) => topic.classId === form.classId && topic.subjectId === form.subjectId
  );

  const scopedQuestions = questions.filter(
    (question) =>
      question.classId === form.classId &&
      question.subjectId === form.subjectId &&
      (form.topicIds.length === 0 || form.topicIds.includes(question.topicId))
  );

  const totalMarks = selectedQuestionIds.length;

  function clearError(field) {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function handleFieldChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    clearError(field);
    if (submitError) setSubmitError('');
  }

  function handleClassChange(value) {
    setForm((prev) => ({ ...prev, classId: value, subjectId: '', topicIds: [] }));
    setSelectedQuestionIds([]);
    clearError('classId');
    clearError('subjectId');
  }

  function handleSubjectChange(value) {
    setForm((prev) => ({ ...prev, subjectId: value, topicIds: [] }));
    setSelectedQuestionIds([]);
    clearError('subjectId');
  }

  function toggleTopic(topicId) {
    const wasSelected = form.topicIds.includes(topicId);
    const nextTopicIds = wasSelected
      ? form.topicIds.filter((id) => id !== topicId)
      : [...form.topicIds, topicId];
    setForm((prev) => ({ ...prev, topicIds: nextTopicIds }));
    if (wasSelected) {
      const stillInScope = new Set(
        questions
          .filter(
            (question) =>
              question.classId === form.classId &&
              question.subjectId === form.subjectId &&
              nextTopicIds.includes(question.topicId)
          )
          .map((question) => question.id)
      );
      setSelectedQuestionIds((prev) => prev.filter((id) => stillInScope.has(id)));
    }
  }

  function toggleQuestion(questionId) {
    setSelectedQuestionIds((prev) =>
      prev.includes(questionId)
        ? prev.filter((id) => id !== questionId)
        : [...prev, questionId]
    );
    clearError('questions');
  }

  function selectAllVisible() {
    setSelectedQuestionIds(scopedQuestions.map((question) => question.id));
    clearError('questions');
  }

  function validate() {
    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = 'Please enter an examination title.';
    if (!form.classId) nextErrors.classId = 'Please select a class.';
    if (!form.subjectId) nextErrors.subjectId = 'Please select a subject.';

    const duration = Number(form.durationMinutes);
    if (!Number.isFinite(duration) || duration < 1) {
      nextErrors.durationMinutes = 'Duration must be at least 1 minute.';
    }

    const passing = Number(form.passingMarks);
    if (!Number.isFinite(passing) || passing < 0) {
      nextErrors.passingMarks = 'Passing marks cannot be negative.';
    } else if (passing > selectedQuestionIds.length) {
      nextErrors.passingMarks = 'Passing marks cannot exceed the total marks.';
    }

    if (selectedQuestionIds.length === 0) {
      nextErrors.questions = 'Select at least one question for this examination.';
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
        title: form.title.trim(),
        durationMinutes: Number(form.durationMinutes),
        passingMarks: Number(form.passingMarks),
        totalMarks,
        questionCount: selectedQuestionIds.length,
      };
      const saved = saveExamination(payload);
      if (!saved) {
        setSubmitError('Failed to save the examination. Please try again.');
        return;
      }
      setExaminationQuestions(saved.id, selectedQuestionIds);
      navigate(ROUTES.ADMIN_EXAMINATIONS);
    } catch {
      setSubmitError('Failed to save the examination. Please try again.');
    }
  }

  if (notFound) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <Button to={ROUTES.ADMIN_EXAMINATIONS} variant="outline" size="sm">
            <ArrowLeft size={16} aria-hidden="true" />
            Back to Examinations
          </Button>
        </div>
        <StateDisplay
          type="error"
          title="Examination not found"
          message="The examination you are trying to edit does not exist. It may have been deleted."
        />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
        <Button to={ROUTES.ADMIN_EXAMINATIONS} variant="outline" size="sm">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to Examinations
        </Button>
        <div>
          <Badge variant="neutral">Examination Management</Badge>
          <h1 style={{ marginTop: 'var(--space-2)', marginBottom: 0 }}>
            {isEdit ? 'Edit Examination' : 'Create Examination'}
          </h1>
        </div>
      </div>

      {submitError && (
        <Alert variant="error" title="Save Failed">{submitError}</Alert>
      )}

      <Card variant="elevated">
        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label className="form-label" htmlFor="exam-title">Examination Title</label>
            <input
              id="exam-title"
              type="text"
              className={`form-input ${errors.title ? 'form-input--error' : ''}`.trim()}
              placeholder="e.g., Primary 4 Mathematics — Term 1 Assessment"
              value={form.title}
              onChange={(e) => handleFieldChange('title', e.target.value)}
              aria-invalid={Boolean(errors.title)}
            />
            {errors.title && <span className="form-error">{errors.title}</span>}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 'var(--space-4)',
            }}
          >
            <div className="form-field">
              <label className="form-label" htmlFor="exam-class">Primary Class</label>
              <select
                id="exam-class"
                className={`form-select ${errors.classId ? 'form-select--error' : ''}`.trim()}
                value={form.classId}
                onChange={(e) => handleClassChange(e.target.value)}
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
              <label className="form-label" htmlFor="exam-subject">Subject</label>
              <select
                id="exam-subject"
                className={`form-select ${errors.subjectId ? 'form-select--error' : ''}`.trim()}
                value={form.subjectId}
                onChange={(e) => handleSubjectChange(e.target.value)}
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

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 'var(--space-4)',
            }}
          >
            <div className="form-field">
              <label className="form-label" htmlFor="exam-duration">Duration (minutes)</label>
              <input
                id="exam-duration"
                type="number"
                min="1"
                className={`form-input ${errors.durationMinutes ? 'form-input--error' : ''}`.trim()}
                value={form.durationMinutes}
                onChange={(e) => handleFieldChange('durationMinutes', e.target.value)}
                aria-invalid={Boolean(errors.durationMinutes)}
              />
              {errors.durationMinutes && <span className="form-error">{errors.durationMinutes}</span>}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="exam-passing">Passing Marks</label>
              <input
                id="exam-passing"
                type="number"
                min="0"
                max={totalMarks}
                className={`form-input ${errors.passingMarks ? 'form-input--error' : ''}`.trim()}
                value={form.passingMarks}
                onChange={(e) => handleFieldChange('passingMarks', e.target.value)}
                aria-invalid={Boolean(errors.passingMarks)}
              />
              {errors.passingMarks && <span className="form-error">{errors.passingMarks}</span>}
            </div>
          </div>

          <div className="form-field">
            <label className="form-label">Topics Covered</label>
            {!form.classId || !form.subjectId ? (
              <p className="text-secondary" style={{ fontSize: 'var(--text-sm)', marginBottom: 0 }}>
                Select a class and subject to choose the topics this examination covers.
              </p>
            ) : availableTopics.length === 0 ? (
              <p className="text-secondary" style={{ fontSize: 'var(--text-sm)', marginBottom: 0 }}>
                No topics available for this class and subject.
              </p>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                {availableTopics.map((topic) => {
                  const selected = form.topicIds.includes(topic.id);
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      className={`filter-pill ${selected ? 'filter-pill--active' : ''}`.trim()}
                      onClick={() => toggleTopic(topic.id)}
                      aria-pressed={selected}
                    >
                      {topic.title}
                    </button>
                  );
                })}
              </div>
            )}
            <span className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
              Leave all topics unselected to include every question for the chosen subject.
            </span>
          </div>

          <div className="form-field">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 'var(--space-3)',
                flexWrap: 'wrap',
              }}
            >
              <label className="form-label" style={{ marginBottom: 0 }}>
                Questions ({selectedQuestionIds.length} selected · {totalMarks} marks)
              </label>
              {scopedQuestions.length > 0 && (
                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <Button type="button" size="sm" variant="outline" onClick={selectAllVisible}>
                    Select All
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedQuestionIds([])}
                  >
                    Clear
                  </Button>
                </div>
              )}
            </div>

            {!form.classId || !form.subjectId ? (
              <p className="text-secondary" style={{ fontSize: 'var(--text-sm)', marginBottom: 0 }}>
                Select a class and subject to see available questions.
              </p>
            ) : scopedQuestions.length === 0 ? (
              <Alert variant="info" title="No questions available">
                There are no questions for this class, subject, and topic selection. Add questions in
                the Question Bank first.
              </Alert>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--space-2)',
                  maxHeight: 380,
                  overflowY: 'auto',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)',
                  padding: 'var(--space-3)',
                }}
              >
                {scopedQuestions.map((question) => {
                  const selected = selectedQuestionIds.includes(question.id);
                  const topic = topics.find((item) => item.id === question.topicId);
                  return (
                    <label
                      key={question.id}
                      style={{
                        display: 'flex',
                        gap: 'var(--space-3)',
                        alignItems: 'flex-start',
                        padding: 'var(--space-2)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-md)',
                        cursor: 'pointer',
                        backgroundColor: selected ? 'var(--color-surface-muted)' : 'transparent',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleQuestion(question.id)}
                        style={{ marginTop: 4 }}
                      />
                      <span style={{ flex: 1 }}>
                        <span
                          style={{
                            display: 'block',
                            fontWeight: 600,
                            fontSize: 'var(--text-sm)',
                          }}
                        >
                          {question.question}
                        </span>
                        <span
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: 'var(--space-2)',
                            alignItems: 'center',
                            marginTop: 'var(--space-1)',
                          }}
                        >
                          <Badge variant="neutral">{typeLabel(question.type)}</Badge>
                          <Badge variant={question.isPublished ? 'secondary' : 'neutral'}>
                            {question.isPublished ? 'Published' : 'Draft'}
                          </Badge>
                          {topic && (
                            <span
                              className="text-secondary"
                              style={{ fontSize: 'var(--text-xs)' }}
                            >
                              {topic.title}
                            </span>
                          )}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
            {errors.questions && <span className="form-error">{errors.questions}</span>}
          </div>

          <div
            style={{
              display: 'flex',
              gap: 'var(--space-3)',
              marginTop: 'var(--space-2)',
              flexWrap: 'wrap',
            }}
          >
            <Button type="submit" variant="primary" size="lg">
              <Save size={18} aria-hidden="true" />
              {isEdit ? 'Update Examination' : 'Create Examination'}
            </Button>
            <Button
              to={ROUTES.ADMIN_EXAMINATIONS}
              variant="outline"
              size="lg"
            >
              <ClipboardList size={18} aria-hidden="true" />
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
