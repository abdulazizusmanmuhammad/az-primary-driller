/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  FileText,
  Lock,
  Pencil,
  Plus,
  Trash2,
  Trophy,
} from 'lucide-react';
import { api } from '../../api/client';
import Alert from '../ui/Alert';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Card from '../ui/Card';
import ProgressBar from '../ui/ProgressBar';
import StateDisplay from '../ui/StateDisplay';
import { difficultyLabel, formatLearningDate } from './LearningUtils';
import '../../pages/learning/LearningPages.css';

const EMPTY_TOPIC = {
  title: '',
  description: '',
  weekNumber: '1',
  estimatedMinutes: '',
  difficulty: 'beginner',
  learningObjective: '',
  releaseDate: '',
  isPublished: true,
};

const EMPTY_NOTE = {
  title: '',
  content: '',
  examples: '',
  importantPoints: '',
  imageUrl: '',
  isPublished: true,
  sortOrder: '0',
};

const EMPTY_TEST = {
  title: '',
  description: '',
  instructions: '',
  durationMinutes: '',
  requiredForMock: false,
  isPublished: true,
  sortOrder: '0',
};

const EMPTY_MOCK = {
  title: '',
  description: '',
  instructions: '',
  durationMinutes: '15',
  passingScore: '50',
  isPublished: true,
};

const EMPTY_QUESTION = {
  type: 'mcq',
  prompt: '',
  options: ['', '', '', ''],
  correctAnswer: '',
  explanation: '',
  difficulty: 'beginner',
  isPublished: true,
};

function toDateTimeInput(value) {
  if (!value) return '';
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function linesToList(value) {
  return String(value ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function topicToForm(topic) {
  return {
    title: topic.title ?? '',
    description: topic.description ?? '',
    weekNumber: String(topic.weekNumber ?? 1),
    estimatedMinutes: topic.estimatedMinutes ? String(topic.estimatedMinutes) : '',
    difficulty: String(topic.difficulty ?? 'beginner').toLowerCase(),
    learningObjective: topic.learningObjective ?? '',
    releaseDate: toDateTimeInput(topic.releaseDate),
    isPublished: Boolean(topic.isPublished),
  };
}

function noteToForm(note) {
  return {
    title: note.title ?? '',
    content: note.content ?? '',
    examples: (note.examples ?? []).join('\n'),
    importantPoints: (note.importantPoints ?? []).join('\n'),
    imageUrl: note.imageUrl ?? '',
    isPublished: Boolean(note.isPublished),
    sortOrder: String(note.sortOrder ?? 0),
  };
}

function testToForm(test) {
  return {
    title: test.title ?? '',
    description: test.description ?? '',
    instructions: test.instructions ?? '',
    durationMinutes: test.durationMinutes ? String(test.durationMinutes) : '',
    requiredForMock: Boolean(test.requiredForMock),
    isPublished: Boolean(test.isPublished),
    sortOrder: String(test.sortOrder ?? 0),
  };
}

function mockToForm(mock) {
  return {
    title: mock.title ?? '',
    description: mock.description ?? '',
    instructions: mock.instructions ?? '',
    durationMinutes: String(mock.durationMinutes ?? 15),
    passingScore: String(mock.passingScore ?? 50),
    isPublished: Boolean(mock.isPublished),
  };
}

function questionToForm(question) {
  return {
    type: String(question.type ?? 'mcq').toLowerCase(),
    prompt: question.prompt ?? '',
    options: question.options?.length ? [...question.options] : ['', '', '', ''],
    correctAnswer: question.correctAnswer ?? '',
    explanation: question.explanation ?? '',
    difficulty: String(question.difficulty ?? 'beginner').toLowerCase(),
    isPublished: Boolean(question.isPublished),
  };
}

export function ClassSubjectPicker({
  classes,
  subjects,
  classId,
  subjectId,
  onClassChange,
  onSubjectChange,
  disabled = false,
}) {
  const selectedClass = classes.find((item) => item.id === classId);
  const subjectOptions =
    selectedClass?.subjects?.length > 0 ? selectedClass.subjects : subjects;

  return (
    <div className="learning-selector">
      <label>
        <span>Class</span>
        <select
          value={classId}
          onChange={(event) => onClassChange(event.target.value)}
          disabled={disabled}
        >
          <option value="">Select class</option>
          {classes.map((classGroup) => (
            <option key={classGroup.id} value={classGroup.id}>
              {classGroup.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span>Subject</span>
        <select
          value={subjectId}
          onChange={(event) => onSubjectChange(event.target.value)}
          disabled={disabled || !classId}
        >
          <option value="">Select subject</option>
          {subjectOptions.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

function useClassSubjectSelection(classes, subjects) {
  const initialClassId = classes[0]?.id ?? '';
  const [classId, setClassId] = useState(initialClassId);

  const selectedClass = classes.find((item) => item.id === classId);
  const subjectOptions =
    selectedClass?.subjects?.length > 0 ? selectedClass.subjects : subjects;
  const [subjectId, setSubjectId] = useState(subjectOptions[0]?.id ?? '');

  function changeClass(nextClassId) {
    setClassId(nextClassId);
    const nextClass = classes.find((item) => item.id === nextClassId);
    const nextSubjects =
      nextClass?.subjects?.length > 0 ? nextClass.subjects : subjects;
    setSubjectId(nextSubjects[0]?.id ?? '');
  }

  return {
    classId,
    subjectId,
    setClassId: changeClass,
    setSubjectId,
    subjectOptions,
  };
}

function QuestionForm({ initial, busy, error, onSubmit, onCancel }) {
  const [form, setForm] = useState(() =>
    initial ? questionToForm(initial) : { ...EMPTY_QUESTION, options: [...EMPTY_QUESTION.options] }
  );

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function updateOption(index, value) {
    setForm((current) => {
      const options = [...current.options];
      const previous = options[index];
      options[index] = value;
      return {
        ...current,
        options,
        correctAnswer: current.correctAnswer === previous ? value : current.correctAnswer,
      };
    });
  }

  function addOption() {
    setForm((current) =>
      current.options.length >= 6
        ? current
        : { ...current, options: [...current.options, ''] }
    );
  }

  function removeOption(index) {
    setForm((current) => {
      if (current.options.length <= 2) return current;
      const options = current.options.filter((_, optionIndex) => optionIndex !== index);
      return {
        ...current,
        options,
        correctAnswer: options.includes(current.correctAnswer) ? current.correctAnswer : '',
      };
    });
  }

  function handleSubmit(event) {
    event.preventDefault();
    onSubmit({
      type: form.type,
      prompt: form.prompt,
      options: form.type === 'mcq' ? form.options : form.type === 'true_false' ? ['True', 'False'] : [],
      correctAnswer: form.correctAnswer,
      explanation: form.explanation || null,
      difficulty: form.difficulty,
      isPublished: form.isPublished,
    });
  }

  return (
    <form className="learning-form" onSubmit={handleSubmit}>
      {error && <Alert variant="error" title="Question could not be saved">{error}</Alert>}
      <div className="learning-form-grid">
        <label>
          <span>Question type</span>
          <select
            value={form.type}
            onChange={(event) => {
              const type = event.target.value;
              setForm((current) => ({
                ...current,
                type,
                options: type === 'mcq' ? current.options : [],
                correctAnswer: '',
              }));
            }}
          >
            <option value="mcq">Multiple choice</option>
            <option value="true_false">True or false</option>
            <option value="fill_blank">Fill in the blank</option>
          </select>
        </label>
        <label>
          <span>Difficulty</span>
          <select
            value={form.difficulty}
            onChange={(event) => update('difficulty', event.target.value)}
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="challenge">Challenge</option>
          </select>
        </label>
      </div>

      <label>
        <span>Question prompt</span>
        <textarea
          required
          rows={3}
          value={form.prompt}
          onChange={(event) => update('prompt', event.target.value)}
        />
      </label>

      {form.type === 'mcq' && (
        <div className="learning-form">
          <span style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', fontWeight: 700 }}>
            Answer options
          </span>
          {form.options.map((option, index) => (
            <div key={index} className="learning-form-grid">
              <label>
                <span>Option {index + 1}</span>
                <input
                  required
                  value={option}
                  onChange={(event) => updateOption(index, event.target.value)}
                />
              </label>
              <div className="learning-form-actions" style={{ alignItems: 'flex-end' }}>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => removeOption(index)}
                  disabled={form.options.length <= 2}
                >
                  Remove
                </Button>
              </div>
            </div>
          ))}
          <div>
            <Button
              variant="outline"
              size="sm"
              onClick={addOption}
              disabled={form.options.length >= 6}
            >
              <Plus size={14} aria-hidden="true" />
              Add option
            </Button>
          </div>
          <label>
            <span>Correct answer</span>
            <select
              required
              value={form.correctAnswer}
              onChange={(event) => update('correctAnswer', event.target.value)}
            >
              <option value="">Select the correct option</option>
              {form.options.filter(Boolean).map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {form.type === 'true_false' && (
        <label>
          <span>Correct answer</span>
          <select
            required
            value={form.correctAnswer}
            onChange={(event) => update('correctAnswer', event.target.value)}
          >
            <option value="">Select True or False</option>
            <option value="True">True</option>
            <option value="False">False</option>
          </select>
        </label>
      )}

      {form.type === 'fill_blank' && (
        <label>
          <span>Correct answer</span>
          <input
            required
            value={form.correctAnswer}
            onChange={(event) => update('correctAnswer', event.target.value)}
            placeholder="The exact expected answer"
          />
        </label>
      )}

      <label>
        <span>Explanation shown after submission</span>
        <textarea
          rows={2}
          value={form.explanation}
          onChange={(event) => update('explanation', event.target.value)}
        />
      </label>

      <label className="learning-form__check">
        <input
          type="checkbox"
          checked={form.isPublished}
          onChange={(event) => update('isPublished', event.target.checked)}
        />
        Publish this question for students
      </label>

      <div className="learning-form-actions">
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? 'Saving…' : 'Save question'}
        </Button>
        <Button variant="outline" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function NoteForm({ initial, busy, error, onSubmit, onCancel }) {
  const [form, setForm] = useState(() => (initial ? noteToForm(initial) : { ...EMPTY_NOTE }));
  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }
  return (
    <form
      className="learning-form"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit({
          title: form.title,
          content: form.content,
          examples: linesToList(form.examples),
          importantPoints: linesToList(form.importantPoints),
          imageUrl: form.imageUrl || null,
          isPublished: form.isPublished,
          sortOrder: Number(form.sortOrder) || 0,
        });
      }}
    >
      {error && <Alert variant="error" title="Note could not be saved">{error}</Alert>}
      <label>
        <span>Note title</span>
        <input
          required
          value={form.title}
          onChange={(event) => update('title', event.target.value)}
        />
      </label>
      <label>
        <span>Lesson content</span>
        <textarea
          required
          rows={8}
          value={form.content}
          onChange={(event) => update('content', event.target.value)}
        />
      </label>
      <div className="learning-form-grid">
        <label>
          <span>Examples (one per line)</span>
          <textarea
            rows={3}
            value={form.examples}
            onChange={(event) => update('examples', event.target.value)}
          />
        </label>
        <label>
          <span>Important points (one per line)</span>
          <textarea
            rows={3}
            value={form.importantPoints}
            onChange={(event) => update('importantPoints', event.target.value)}
          />
        </label>
      </div>
      <div className="learning-form-grid">
        <label>
          <span>Image URL (optional)</span>
          <input
            type="url"
            value={form.imageUrl}
            onChange={(event) => update('imageUrl', event.target.value)}
          />
        </label>
        <label>
          <span>Sort order</span>
          <input
            type="number"
            min="0"
            value={form.sortOrder}
            onChange={(event) => update('sortOrder', event.target.value)}
          />
        </label>
      </div>
      <label className="learning-form__check">
        <input
          type="checkbox"
          checked={form.isPublished}
          onChange={(event) => update('isPublished', event.target.checked)}
        />
        Published
      </label>
      <div className="learning-form-actions">
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? 'Saving…' : 'Save note'}
        </Button>
        <Button variant="outline" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function TestForm({ initial, kind, busy, error, onSubmit, onCancel }) {
  const base = initial
    ? kind === 'mock'
      ? mockToForm(initial)
      : testToForm(initial)
    : kind === 'mock'
      ? { ...EMPTY_MOCK }
      : { ...EMPTY_TEST };
  const [form, setForm] = useState(base);
  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  return (
    <form
      className="learning-form"
      onSubmit={(event) => {
        event.preventDefault();
        const payload = {
          title: form.title,
          description: form.description || null,
          instructions: form.instructions || null,
          durationMinutes: form.durationMinutes ? Number(form.durationMinutes) : null,
          isPublished: form.isPublished,
          ...(kind === 'mock'
            ? { passingScore: Number(form.passingScore) }
            : {
                requiredForMock: form.requiredForMock,
                sortOrder: Number(form.sortOrder) || 0,
              }),
        };
        onSubmit(payload);
      }}
    >
      {error && <Alert variant="error" title="Test could not be saved">{error}</Alert>}
      <label>
        <span>{kind === 'mock' ? 'Mock title' : 'Test title'}</span>
        <input
          required
          value={form.title}
          onChange={(event) => update('title', event.target.value)}
        />
      </label>
      <label>
        <span>Description</span>
        <textarea
          rows={2}
          value={form.description}
          onChange={(event) => update('description', event.target.value)}
        />
      </label>
      <label>
        <span>Instructions for students</span>
        <textarea
          rows={2}
          value={form.instructions}
          onChange={(event) => update('instructions', event.target.value)}
        />
      </label>
      <div className="learning-form-grid learning-form-grid--three">
        <label>
          <span>Duration in minutes</span>
          <input
            type="number"
            min="1"
            max="240"
            value={form.durationMinutes}
            onChange={(event) => update('durationMinutes', event.target.value)}
            placeholder="Leave blank for no timer"
          />
        </label>
        {kind === 'mock' ? (
          <label>
            <span>Passing score (%)</span>
            <input
              type="number"
              min="0"
              max="100"
              value={form.passingScore}
              onChange={(event) => update('passingScore', event.target.value)}
            />
          </label>
        ) : (
          <label>
            <span>Sort order</span>
            <input
              type="number"
              min="0"
              value={form.sortOrder}
              onChange={(event) => update('sortOrder', event.target.value)}
            />
          </label>
        )}
        <label className="learning-form__check">
          <input
            type="checkbox"
            checked={form.isPublished}
            onChange={(event) => update('isPublished', event.target.checked)}
          />
          Published
        </label>
      </div>
      {kind === 'test' && (
        <label className="learning-form__check">
          <input
            type="checkbox"
            checked={form.requiredForMock}
            onChange={(event) => update('requiredForMock', event.target.checked)}
          />
          Required before the topic mock unlocks
        </label>
      )}
      <div className="learning-form-actions">
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? 'Saving…' : kind === 'mock' ? 'Save mock' : 'Save practice test'}
        </Button>
        <Button variant="outline" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export default function LearningContentManager({ scope, classes, subjects }) {
  const queryClient = useQueryClient();
  const { classId, subjectId, setClassId, setSubjectId } = useClassSubjectSelection(
    classes,
    subjects
  );

  const [selectedTopicId, setSelectedTopicId] = useState('');
  const [topicEditor, setTopicEditor] = useState(null);
  const [noteEditor, setNoteEditor] = useState(null);
  const [testEditor, setTestEditor] = useState(null);
  const [mockEditor, setMockEditor] = useState(false);
  const [questionEditor, setQuestionEditor] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');

  const endpoint = `/${scope}/learning`;

  const overviewQuery = useQuery({
    queryKey: [scope, 'learning', 'overview'],
    queryFn: () => api.get(`${endpoint}/overview`),
  });

  const topicsQuery = useQuery({
    queryKey: [scope, 'learning', 'topics', classId, subjectId],
    queryFn: () => api.get(`${endpoint}/topics?classId=${classId}&subjectId=${subjectId}`),
    enabled: Boolean(classId && subjectId),
  });

  const topicQuery = useQuery({
    queryKey: [scope, 'learning', 'topic', selectedTopicId],
    queryFn: () => api.get(`${endpoint}/topics/${selectedTopicId}`),
    enabled: Boolean(selectedTopicId),
  });

  const topics = topicsQuery.data?.topics ?? [];
  const topic = topicQuery.data?.topic;
  const overview = overviewQuery.data?.overview;

  useEffect(() => {
    if (topics.length === 0) {
      if (selectedTopicId) setSelectedTopicId('');
      return;
    }
    if (!topics.some((item) => item.id === selectedTopicId)) {
      setSelectedTopicId(topics[0].id);
    }
  }, [topics, selectedTopicId]);

  useEffect(() => {
    setSelectedTopicId('');
    setTopicEditor(null);
    setNoteEditor(null);
    setTestEditor(null);
    setMockEditor(false);
    setQuestionEditor(null);
    setActionError('');
    setNotice('');
  }, [classId, subjectId]);

  function invalidateLearning() {
    queryClient.invalidateQueries({ queryKey: [scope, 'learning'] });
  }

  async function perform(request, successMessage) {
    setBusy(true);
    setActionError('');
    setFormError('');
    setNotice('');
    try {
      const result = await request();
      invalidateLearning();
      if (successMessage) setNotice(successMessage);
      return { success: true, data: result };
    } catch (error) {
      setFormError(error.message || 'The change could not be saved.');
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function saveTopic(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = {
      classId,
      subjectId,
      title: form.get('title'),
      description: form.get('description') || null,
      weekNumber: form.get('weekNumber') ? Number(form.get('weekNumber')) : null,
      estimatedMinutes: form.get('estimatedMinutes')
        ? Number(form.get('estimatedMinutes'))
        : null,
      difficulty: form.get('difficulty'),
      learningObjective: form.get('learningObjective') || null,
      releaseDate: form.get('releaseDate')
        ? new Date(form.get('releaseDate')).toISOString()
        : null,
      isPublished: form.get('isPublished') === 'on',
    };
    const response = await perform(
      () =>
        topicEditor.id
          ? api.patch(`${endpoint}/topics/${topicEditor.id}`, payload)
          : api.post(`${endpoint}/topics`, payload),
      topicEditor.id ? 'Topic updated.' : 'Topic created.'
    );
    if (response?.data?.topic) {
      setTopicEditor(null);
      setFormError('');
      setSelectedTopicId(response.data.topic.id);
    }
  }

  async function deleteTopic() {
    if (!topic || !window.confirm(`Delete "${topic.title}"? This cannot be undone.`)) return;
    setActionError('');
    try {
      await api.delete(`${endpoint}/topics/${topic.id}`);
      setNotice('Topic deleted.');
      setSelectedTopicId('');
      invalidateLearning();
    } catch (error) {
      setActionError(error.message);
    }
  }

  function openNewTopic() {
    setFormError('');
    setTopicEditor({ id: null, ...EMPTY_TOPIC });
  }

  function openEditTopic() {
    if (!topic) return;
    setFormError('');
    setTopicEditor({ id: topic.id, ...topicToForm(topic) });
  }

  function openNewNote() {
    setFormError('');
    setNoteEditor({ id: null, ...EMPTY_NOTE });
  }

  function openEditNote(note) {
    setFormError('');
    setNoteEditor({ id: note.id, ...noteToForm(note) });
  }

  async function saveNote(payload) {
    const response = await perform(
      () =>
        noteEditor.id
          ? api.patch(`${endpoint}/topic-notes/${noteEditor.id}`, payload)
          : api.post(`${endpoint}/topic-notes`, { ...payload, topicId: topic.id }),
      noteEditor.id ? 'Note updated.' : 'Note added.'
    );
    if (response) {
      setNoteEditor(null);
      setFormError('');
    }
  }

  async function deleteNote(note) {
    if (!window.confirm(`Delete the note "${note.title}"?`)) return;
    const response = await perform(
      () => api.delete(`${endpoint}/topic-notes/${note.id}`),
      'Note deleted.'
    );
    if (response !== null) setFormError('');
  }

  function openNewTest() {
    setFormError('');
    setTestEditor({ id: null, kind: 'test', ...EMPTY_TEST });
  }

  function openEditTest(test) {
    setFormError('');
    setTestEditor({ id: test.id, kind: 'test', ...testToForm(test) });
  }

  function openNewMock() {
    setFormError('');
    setMockEditor(true);
  }

  async function saveTest(payload) {
    const response = await perform(
      () =>
        testEditor.id
          ? api.patch(`${endpoint}/practice-tests/${testEditor.id}`, payload)
          : api.post(`${endpoint}/practice-tests`, { ...payload, topicId: topic.id }),
      testEditor.id ? 'Practice test updated.' : 'Practice test created.'
    );
    if (response) {
      setTestEditor(null);
      setFormError('');
    }
  }

  async function deleteTest(test) {
    if (!window.confirm(`Delete "${test.title}" and its questions?`)) return;
    const response = await perform(
      () => api.delete(`${endpoint}/practice-tests/${test.id}`),
      'Practice test deleted.'
    );
    if (response !== null) setFormError('');
  }

  async function saveMock(payload) {
    const response = await perform(
      () =>
        topic.mock
          ? api.patch(`${endpoint}/topic-mocks/${topic.mock.id}`, payload)
          : api.post(`${endpoint}/topic-mocks`, { ...payload, topicId: topic.id }),
      topic.mock ? 'Topic mock updated.' : 'Topic mock created.'
    );
    if (response) {
      setMockEditor(false);
      setFormError('');
    }
  }

  async function deleteMock() {
    if (!topic?.mock || !window.confirm('Delete this topic mock and its questions?')) return;
    await perform(
      () => api.delete(`${endpoint}/topic-mocks/${topic.mock.id}`),
      'Topic mock deleted.'
    );
  }

  function openNewQuestion(kind, parentId) {
    setFormError('');
    setQuestionEditor({
      kind,
      parentId,
      question: null,
      initial: { ...EMPTY_QUESTION, options: [...EMPTY_QUESTION.options] },
    });
  }

  function openEditQuestion(kind, parentId, question) {
    setFormError('');
    setQuestionEditor({
      kind,
      parentId,
      question,
      initial: question,
    });
  }

  async function saveQuestion(payload) {
    if (!questionEditor) return;
    const response = await perform(
      () =>
        questionEditor.question
          ? api.patch(`${endpoint}/questions/${questionEditor.question.id}`, payload)
          : api.post(
              `${endpoint}/${
                questionEditor.kind === 'mock'
                  ? `topic-mocks/${questionEditor.parentId}/questions`
                  : `practice-tests/${questionEditor.parentId}/questions`
              }`,
              payload
            ),
      questionEditor.question ? 'Question updated.' : 'Question added.'
    );
    if (response) {
      setQuestionEditor(null);
      setFormError('');
    }
  }

  async function deleteQuestion(question) {
    if (!window.confirm('Delete this question?')) return;
    const response = await perform(
      () => api.delete(`${endpoint}/questions/${question.id}`),
      'Question deleted.'
    );
    if (response !== null) setFormError('');
  }

  return (
    <div className="learning-stack">
      <Card>
        <div className="learning-section-head">
          <div>
            <h2>
              <ClipboardList size={20} aria-hidden="true" />
              Weekly content studio
            </h2>
            <p>Build topics, notes, practice tests, and the locked topic mock.</p>
          </div>
          <Button variant="primary" onClick={openNewTopic} disabled={!classId || !subjectId}>
            <Plus size={16} aria-hidden="true" />
            New topic
          </Button>
        </div>

        {overviewQuery.data && (
          <div className="learning-stat-grid">
            <div className="learning-stat">
              <span className="learning-stat__label">Topics</span>
              <span className="learning-stat__value">{overview.topics}</span>
              <span className="learning-stat__hint">{overview.publishedTopics} published</span>
            </div>
            <div className="learning-stat">
              <span className="learning-stat__label">Notes</span>
              <span className="learning-stat__value">{overview.topicNotes}</span>
            </div>
            <div className="learning-stat">
              <span className="learning-stat__label">Practice tests</span>
              <span className="learning-stat__value">{overview.practiceTests}</span>
            </div>
            <div className="learning-stat">
              <span className="learning-stat__label">Topic mocks</span>
              <span className="learning-stat__value">{overview.topicMocks}</span>
            </div>
          </div>
        )}

        <div className="learning-form">
          <ClassSubjectPicker
            classes={classes}
            subjects={subjects}
            classId={classId}
            subjectId={subjectId}
            onClassChange={setClassId}
            onSubjectChange={setSubjectId}
          />
          {topicsQuery.data && (
            <span className="learning-pill learning-pill--primary">
              Current week {topicsQuery.data.currentWeek}
            </span>
          )}
        </div>
      </Card>

      {actionError && (
        <Alert variant="error" title="Action failed">
          {actionError}
        </Alert>
      )}
      {notice && (
        <Alert variant="success" title="Saved">
          {notice}
        </Alert>
      )}

      {!classId || !subjectId ? (
        <div className="learning-empty">
          <strong>Select a class and subject to begin.</strong>
          Weekly content is always organised under one class and one subject.
        </div>
      ) : topicsQuery.isLoading ? (
        <StateDisplay type="loading" title="Loading topics…" />
      ) : topicsQuery.error ? (
        <Alert variant="error" title="Could not load topics">
          {topicsQuery.error.message}
        </Alert>
      ) : (
        <div className="learning-workspace-grid">
          <Card>
            <div className="learning-section-head">
              <h2 style={{ fontSize: 'var(--text-base)' }}>
                <BookOpen size={18} aria-hidden="true" />
                Topics
              </h2>
              <Badge variant="neutral">{topics.length}</Badge>
            </div>
            {topics.length === 0 ? (
              <div className="learning-empty">
                <strong>No topics yet.</strong>
                Select “New topic” to create the first lesson for this subject.
              </div>
            ) : (
              <div className="learning-topic-picker">
                {topics.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`learning-topic-picker__item ${
                      item.id === selectedTopicId ? 'learning-topic-picker__item--active' : ''
                    }`.trim()}
                    onClick={() => {
                      setSelectedTopicId(item.id);
                      setTopicEditor(null);
                      setQuestionEditor(null);
                    }}
                  >
                    <strong>{item.title}</strong>
                    <span>
                      Week {item.weekNumber ?? '—'} · {difficultyLabel(item.difficulty)} ·{' '}
                      {item.isPublished ? 'Published' : 'Draft'}
                    </span>
                    <span>
                      {item._count?.notes ?? 0} notes · {item._count?.practiceTests ?? 0} tests
                    </span>
                  </button>
                ))}
              </div>
            )}
          </Card>

          <div className="learning-stack">
            {topicEditor && (
              <Card className="learning-editor">
                <h3>{topicEditor.id ? 'Edit topic' : 'Create a new topic'}</h3>
                <form className="learning-form" onSubmit={saveTopic}>
                  {formError && (
                    <Alert variant="error" title="Topic could not be saved">
                      {formError}
                    </Alert>
                  )}
                  <label>
                    <span>Topic title</span>
                    <input
                      name="title"
                      required
                      defaultValue={topicEditor.title}
                      placeholder="e.g. Place value up to 10,000"
                    />
                  </label>
                  <label>
                    <span>Description</span>
                    <textarea
                      name="description"
                      rows={2}
                      defaultValue={topicEditor.description}
                    />
                  </label>
                  <label>
                    <span>Learning objective</span>
                    <textarea
                      name="learningObjective"
                      rows={2}
                      defaultValue={topicEditor.learningObjective}
                    />
                  </label>
                  <div className="learning-form-grid learning-form-grid--three">
                    <label>
                      <span>Week number</span>
                      <input
                        name="weekNumber"
                        type="number"
                        min="1"
                        max="52"
                        defaultValue={topicEditor.weekNumber}
                      />
                    </label>
                    <label>
                      <span>Estimated minutes</span>
                      <input
                        name="estimatedMinutes"
                        type="number"
                        min="1"
                        max="480"
                        defaultValue={topicEditor.estimatedMinutes}
                      />
                    </label>
                    <label>
                      <span>Difficulty</span>
                      <select name="difficulty" defaultValue={topicEditor.difficulty}>
                        <option value="beginner">Beginner</option>
                        <option value="intermediate">Intermediate</option>
                        <option value="challenge">Challenge</option>
                      </select>
                    </label>
                  </div>
                  <div className="learning-form-grid">
                    <label>
                      <span>Release date and time (optional)</span>
                      <input
                        name="releaseDate"
                        type="datetime-local"
                        defaultValue={topicEditor.releaseDate}
                      />
                    </label>
                    <label className="learning-form__check">
                      <input
                        name="isPublished"
                        type="checkbox"
                        defaultChecked={topicEditor.isPublished}
                      />
                      Published
                    </label>
                  </div>
                  <div className="learning-form-actions">
                    <Button type="submit" variant="primary" disabled={busy}>
                      {busy ? 'Saving…' : 'Save topic'}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setTopicEditor(null)}
                      disabled={busy}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </Card>
            )}

            {!selectedTopicId ? (
              <div className="learning-empty">
                <strong>Select a topic.</strong>
                Choose a topic from the list to manage its notes, tests, and mock.
              </div>
            ) : topicQuery.isLoading ? (
              <StateDisplay type="loading" title="Loading topic content…" />
            ) : topicQuery.error ? (
              <Alert variant="error" title="Could not load this topic">
                {topicQuery.error.message}
              </Alert>
            ) : topic ? (
              <>
                <Card>
                  <div className="learning-section-head">
                    <div>
                      <h2>{topic.title}</h2>
                      <p>
                        Week {topic.weekNumber ?? '—'} · {difficultyLabel(topic.difficulty)} ·{' '}
                        {topic.availability?.available ? 'Available to students' : 'Locked'}
                      </p>
                    </div>
                    <div className="learning-form-actions">
                      <Button variant="outline" size="sm" onClick={openEditTopic}>
                        <Pencil size={14} aria-hidden="true" />
                        Edit topic
                      </Button>
                      <Button variant="outline" size="sm" onClick={deleteTopic}>
                        <Trash2 size={14} aria-hidden="true" />
                        Delete
                      </Button>
                    </div>
                  </div>
                  {topic.description && <p>{topic.description}</p>}
                  <div className="learning-meta">
                    <Badge variant={topic.isPublished ? 'secondary' : 'neutral'}>
                      {topic.isPublished ? 'Published' : 'Draft'}
                    </Badge>
                    {topic.releaseDate && (
                      <span className="learning-pill">
                        Releases {formatLearningDate(topic.releaseDate)}
                      </span>
                    )}
                    <span className="learning-pill">
                      {topic._count?.notes ?? topic.notes?.length ?? 0} notes
                    </span>
                    <span className="learning-pill">
                      {topic.practiceTests?.length ?? 0} tests
                    </span>
                    <span className="learning-pill">
                      {topic.mock ? 'Mock ready' : 'No mock'}
                    </span>
                  </div>
                </Card>

                <Card>
                  <div className="learning-section-head">
                    <div>
                      <h2>
                        <FileText size={19} aria-hidden="true" />
                        Topic notes
                      </h2>
                      <p>Students mark these notes as read before tests count toward completion.</p>
                    </div>
                    <Button variant="primary" size="sm" onClick={openNewNote}>
                      <Plus size={14} aria-hidden="true" />
                      Add note
                    </Button>
                  </div>

                  {noteEditor && (
                    <NoteForm
                      key={noteEditor.id ?? 'new-note'}
                      initial={noteEditor.id ? noteEditor : null}
                      busy={busy}
                      error={formError}
                      onSubmit={saveNote}
                      onCancel={() => {
                        setNoteEditor(null);
                        setFormError('');
                      }}
                    />
                  )}

                  {topic.notes?.length === 0 && !noteEditor ? (
                    <div className="learning-empty">
                      <strong>No notes yet.</strong>
                      Add the first note card for this topic.
                    </div>
                  ) : (
                    <div className="learning-stack">
                      {topic.notes?.map((note) => (
                        <div key={note.id} className="learning-subcard">
                          <div className="learning-section-head">
                            <div>
                              <h3>{note.title}</h3>
                              <span className="learning-pill">
                                {note.isPublished ? 'Published' : 'Draft'}
                              </span>
                            </div>
                            <div className="learning-form-actions">
                              <Button variant="outline" size="sm" onClick={() => openEditNote(note)}>
                                Edit
                              </Button>
                              <Button variant="outline" size="sm" onClick={() => deleteNote(note)}>
                                Delete
                              </Button>
                            </div>
                          </div>
                          <p className="text-secondary" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
                            {note.content.length > 220
                              ? `${note.content.slice(0, 220)}…`
                              : note.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>

                <Card>
                  <div className="learning-section-head">
                    <div>
                      <h2>
                        <ClipboardList size={19} aria-hidden="true" />
                        Practice tests
                      </h2>
                      <p>Required tests gate the topic mock.</p>
                    </div>
                    <Button variant="primary" size="sm" onClick={openNewTest}>
                      <Plus size={14} aria-hidden="true" />
                      Add test
                    </Button>
                  </div>

                  {testEditor && (
                    <TestForm
                      key={testEditor.id ?? 'new-test'}
                      initial={testEditor.id ? testEditor : null}
                      kind="test"
                      busy={busy}
                      error={formError}
                      onSubmit={saveTest}
                      onCancel={() => {
                        setTestEditor(null);
                        setFormError('');
                      }}
                    />
                  )}

                  {topic.practiceTests?.length === 0 && !testEditor ? (
                    <div className="learning-empty">
                      <strong>No practice tests yet.</strong>
                      Add a test and build its question set.
                    </div>
                  ) : (
                    <div className="learning-stack">
                      {topic.practiceTests?.map((test) => (
                        <div key={test.id} className="learning-subcard">
                          <div className="learning-section-head">
                            <div>
                              <h3>{test.title}</h3>
                              <div className="learning-meta">
                                <Badge variant={test.isPublished ? 'secondary' : 'neutral'}>
                                  {test.isPublished ? 'Published' : 'Draft'}
                                </Badge>
                                <span className="learning-pill">{test.questions?.length ?? 0} questions</span>
                                <span className="learning-pill">
                                  {test.durationMinutes ? `${test.durationMinutes} min` : 'Untimed'}
                                </span>
                                {test.requiredForMock && (
                                  <span className="learning-pill learning-pill--warning">
                                    Required
                                  </span>
                                )}
                                {test._count?.attempts > 0 && (
                                  <span className="learning-pill">{test._count.attempts} attempts</span>
                                )}
                              </div>
                            </div>
                            <div className="learning-form-actions">
                              <Button variant="outline" size="sm" onClick={() => openEditTest(test)}>
                                Edit
                              </Button>
                              <Button variant="outline" size="sm" onClick={() => deleteTest(test)}>
                                Delete
                              </Button>
                            </div>
                          </div>

                          <button
                            type="button"
                            className="ui-btn ui-btn--outline ui-btn--sm"
                            onClick={() => openNewQuestion('test', test.id)}
                          >
                            <Plus size={14} aria-hidden="true" />
                            Add question
                          </button>

                          {questionEditor?.parentId === test.id && questionEditor.kind === 'test' && (
                            <div className="learning-editor" style={{ marginTop: 'var(--space-3)' }}>
                              <h3>{questionEditor.question ? 'Edit question' : 'New question'}</h3>
                              <QuestionForm
                                key={questionEditor.question?.id ?? `new-${test.id}`}
                                initial={questionEditor.initial}
                                busy={busy}
                                error={formError}
                                onSubmit={saveQuestion}
                                onCancel={() => {
                                  setQuestionEditor(null);
                                  setFormError('');
                                }}
                              />
                            </div>
                          )}

                          <div className="learning-question-list" style={{ marginTop: 'var(--space-3)' }}>
                            {test.questions?.length ? (
                              test.questions.map((question, index) => (
                                <div key={question.id} className="learning-question-row">
                                  <div>
                                    <strong>Q{index + 1}</strong>
                                    <p>{question.prompt}</p>
                                    <span>{String(question.type).replaceAll('_', ' ')}</span>
                                  </div>
                                  <div className="learning-form-actions">
                                    <span className="learning-answer-key">
                                      <CheckCircle2 size={13} aria-hidden="true" />
                                      {question.correctAnswer}
                                    </span>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => openEditQuestion('test', test.id, question)}
                                    >
                                      Edit
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => deleteQuestion(question)}
                                    >
                                      Delete
                                    </Button>
                                  </div>
                                </div>
                              ))
                            ) : (
                              <p className="learning-empty" style={{ margin: 0 }}>
                                No questions yet. Add at least one before publishing.
                              </p>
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
                      <p>One attempt per student, unlocked after required tests.</p>
                    </div>
                    {topic.mock ? (
                      <div className="learning-form-actions">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setMockEditor(true);
                            setFormError('');
                          }}
                        >
                          Edit mock
                        </Button>
                        <Button variant="outline" size="sm" onClick={deleteMock}>
                          Delete
                        </Button>
                      </div>
                    ) : (
                      <Button variant="primary" size="sm" onClick={openNewMock}>
                        <Plus size={14} aria-hidden="true" />
                        Create mock
                      </Button>
                    )}
                  </div>

                  {mockEditor && (
                    <TestForm
                      key={topic.mock?.id ?? 'new-mock'}
                      initial={topic.mock}
                      kind="mock"
                      busy={busy}
                      error={formError}
                      onSubmit={saveMock}
                      onCancel={() => {
                        setMockEditor(false);
                        setFormError('');
                      }}
                    />
                  )}

                  {!topic.mock && !mockEditor ? (
                    <div className="learning-empty">
                      <strong>No topic mock yet.</strong>
                      Add a final mock if this topic needs one.
                    </div>
                  ) : topic.mock ? (
                    <div className="learning-stack">
                      <div className="learning-meta">
                        <Badge variant={topic.mock.isPublished ? 'secondary' : 'neutral'}>
                          {topic.mock.isPublished ? 'Published' : 'Draft'}
                        </Badge>
                        <span className="learning-pill">{topic.mock.questions?.length ?? 0} questions</span>
                        <span className="learning-pill">{topic.mock.durationMinutes} min</span>
                        <span className="learning-pill">Pass mark {topic.mock.passingScore}%</span>
                        {topic.mock._count?.attempts > 0 && (
                          <span className="learning-pill">{topic.mock._count.attempts} attempts</span>
                        )}
                      </div>

                      <button
                        type="button"
                        className="ui-btn ui-btn--outline ui-btn--sm"
                        onClick={() => openNewQuestion('mock', topic.mock.id)}
                      >
                        <Plus size={14} aria-hidden="true" />
                        Add mock question
                      </button>

                      {questionEditor?.parentId === topic.mock.id &&
                        questionEditor.kind === 'mock' && (
                          <div className="learning-editor">
                            <h3>{questionEditor.question ? 'Edit question' : 'New mock question'}</h3>
                            <QuestionForm
                              key={questionEditor.question?.id ?? `new-${topic.mock.id}`}
                              initial={questionEditor.initial}
                              busy={busy}
                              error={formError}
                              onSubmit={saveQuestion}
                              onCancel={() => {
                                setQuestionEditor(null);
                                setFormError('');
                              }}
                            />
                          </div>
                        )}

                      <div className="learning-question-list">
                        {topic.mock.questions?.length ? (
                          topic.mock.questions.map((question, index) => (
                            <div key={question.id} className="learning-question-row">
                              <div>
                                <strong>Q{index + 1}</strong>
                                <p>{question.prompt}</p>
                                <span>{String(question.type).replaceAll('_', ' ')}</span>
                              </div>
                              <div className="learning-form-actions">
                                <span className="learning-answer-key">
                                  <CheckCircle2 size={13} aria-hidden="true" />
                                  {question.correctAnswer}
                                </span>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => openEditQuestion('mock', topic.mock.id, question)}
                                >
                                  Edit
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => deleteQuestion(question)}
                                >
                                  Delete
                                </Button>
                              </div>
                            </div>
                          ))
                        ) : (
                          <p className="learning-empty" style={{ margin: 0 }}>
                            No mock questions yet.
                          </p>
                        )}
                      </div>
                    </div>
                  ) : null}
                </Card>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

export function LearningProgressPanel({ scope, classes, subjects, showResults = false }) {
  const { classId, subjectId, setClassId, setSubjectId } = useClassSubjectSelection(
    classes,
    subjects
  );
  const endpoint = `/${scope}/learning`;

  const progressQuery = useQuery({
    queryKey: [scope, 'learning', 'progress', classId, subjectId],
    queryFn: () => api.get(`${endpoint}/progress?classId=${classId}&subjectId=${subjectId}`),
    enabled: Boolean(classId && subjectId),
  });

  const resultsQuery = useQuery({
    queryKey: [scope, 'learning', 'results', classId, subjectId],
    queryFn: () => api.get(`${endpoint}/results?classId=${classId}&subjectId=${subjectId}`),
    enabled: Boolean(showResults && classId && subjectId),
  });

  const students = progressQuery.data?.students ?? [];
  const topics = progressQuery.data?.topics ?? [];
  const results = resultsQuery.data?.results ?? [];

  return (
    <div className="learning-stack">
      <Card>
        <div className="learning-section-head">
          <div>
            <h2>
              <Trophy size={20} aria-hidden="true" />
              Progress and results
            </h2>
            <p>Monitor topic completion and review every submitted learning test.</p>
          </div>
        </div>
        <div className="learning-form">
          <ClassSubjectPicker
            classes={classes}
            subjects={subjects}
            classId={classId}
            subjectId={subjectId}
            onClassChange={setClassId}
            onSubjectChange={setSubjectId}
          />
        </div>
        {progressQuery.data && (
          <div className="learning-stat-grid" style={{ marginTop: 'var(--space-3)' }}>
            <div className="learning-stat">
              <span className="learning-stat__label">Students</span>
              <span className="learning-stat__value">{progressQuery.data.summary.studentCount}</span>
            </div>
            <div className="learning-stat">
              <span className="learning-stat__label">Topics</span>
              <span className="learning-stat__value">{progressQuery.data.summary.topicCount}</span>
            </div>
            <div className="learning-stat">
              <span className="learning-stat__label">Completion</span>
              <span className="learning-stat__value">
                {progressQuery.data.summary.completionPercent}%
              </span>
            </div>
            <div className="learning-stat">
              <span className="learning-stat__label">Results</span>
              <span className="learning-stat__value">{showResults ? results.length : '—'}</span>
            </div>
          </div>
        )}
      </Card>

      {!classId || !subjectId ? (
        <div className="learning-empty">Select a class and subject.</div>
      ) : progressQuery.isLoading ? (
        <StateDisplay type="loading" title="Loading class progress…" />
      ) : progressQuery.error ? (
        <Alert variant="error" title="Could not load progress">
          {progressQuery.error.message}
        </Alert>
      ) : (
        <Card>
          <div className="learning-section-head">
            <h2 style={{ fontSize: 'var(--text-base)' }}>Student progress</h2>
            <Badge variant="neutral">{students.length} students</Badge>
          </div>
          {students.length === 0 ? (
            <div className="learning-empty">
              <strong>No students in this class.</strong>
              Progress appears when learners are enrolled.
            </div>
          ) : (
            <div className="learning-stack">
              {students.map((student) => {
                const completed = topics.filter(
                  (topic) => student.progress?.[topic.id]?.isCompleted
                ).length;
                const percent =
                  topics.length > 0 ? Math.round((completed / topics.length) * 100) : 0;
                return (
                  <div key={student.id} className="learning-subcard">
                    <div className="learning-section-head">
                      <div>
                        <h3>{student.fullName}</h3>
                        <span className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
                          {student.email}
                        </span>
                      </div>
                      <Badge variant={percent >= 80 ? 'secondary' : 'neutral'}>{percent}%</Badge>
                    </div>
                    <ProgressBar value={percent} />
                    <details style={{ marginTop: 'var(--space-3)' }}>
                      <summary style={{ cursor: 'pointer', fontWeight: 700 }}>
                        View topic-by-topic progress
                      </summary>
                      <div className="learning-stack" style={{ marginTop: 'var(--space-2)' }}>
                        {topics.map((item) => {
                          const itemProgress = student.progress?.[item.id];
                          return (
                            <div key={item.id} className="learning-progress-detail">
                              <span className="learning-pill" style={{ minWidth: 160 }}>
                                W{item.weekNumber ?? '—'} · {item.title}
                              </span>
                              <span
                                className={`learning-pill ${
                                  itemProgress?.notesRead ? 'learning-pill--success' : ''
                                }`}
                              >
                                Notes
                              </span>
                              <span
                                className={`learning-pill ${
                                  itemProgress?.allRequiredTestsCompleted
                                    ? 'learning-pill--success'
                                    : ''
                                }`}
                              >
                                Tests
                              </span>
                              <span
                                className={`learning-pill ${
                                  itemProgress?.mockCompleted ? 'learning-pill--success' : ''
                                }`}
                              >
                                Mock
                              </span>
                              {itemProgress?.isCompleted && (
                                <Badge variant="secondary">Completed</Badge>
                              )}
                              {!item.availability?.available && (
                                <span className="learning-pill learning-pill--muted">
                                  <Lock size={11} aria-hidden="true" />
                                  Locked
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </details>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {showResults && (
        <Card>
          <div className="learning-section-head">
            <h2 style={{ fontSize: 'var(--text-base)' }}>Submitted results</h2>
            <Badge variant="neutral">{results.length}</Badge>
          </div>
          {resultsQuery.isLoading ? (
            <StateDisplay type="loading" title="Loading results…" />
          ) : resultsQuery.error ? (
            <Alert variant="error" title="Could not load results">
              {resultsQuery.error.message}
            </Alert>
          ) : results.length === 0 ? (
            <div className="learning-empty">
              <strong>No submitted learning results yet.</strong>
            </div>
          ) : (
            <div className="learning-table-wrap">
              <table className="learning-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Test</th>
                    <th>Type</th>
                    <th>Score</th>
                    <th>Submitted</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((result) => (
                    <tr key={result.id}>
                      <td>{result.student.fullName}</td>
                      <td>
                        {result.title}
                        <div className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
                          {result.topic?.title}
                        </div>
                      </td>
                      <td>{result.kind === 'topic_mock' ? 'Mock' : 'Practice'}</td>
                      <td>
                        <Badge variant={result.percent >= 50 ? 'secondary' : 'warning'}>
                          {result.percent}%
                        </Badge>
                      </td>
                      <td>{formatLearningDate(result.submittedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
