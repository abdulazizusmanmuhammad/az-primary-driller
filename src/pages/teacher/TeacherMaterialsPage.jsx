import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, FolderOpen, Trash2, Upload } from 'lucide-react';
import { useState } from 'react';
import { api } from '../../api/client';
import {
  PageHeader,
  QueryState,
  apiFileUrl,
  fileSize,
  formatDateTime,
} from '../../components/teacher/TeacherUI';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import './TeacherPages.css';

const EMPTY_FORM = {
  classId: '',
  subjectId: '',
  topicId: '',
  title: '',
  description: '',
};

export default function TeacherMaterialsPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(EMPTY_FORM);
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');

  const classesQuery = useQuery({
    queryKey: ['teacher', 'classes'],
    queryFn: () => api.get('/teacher/classes'),
  });

  const materialsQuery = useQuery({
    queryKey: ['teacher', 'materials'],
    queryFn: () => api.get('/teacher/materials'),
  });

  const selectedClass = classesQuery.data?.classes?.find((item) => item.id === form.classId);
  const subjectOptions = selectedClass?.subjects ?? [];

  const topicsQuery = useQuery({
    queryKey: ['teacher', 'topics', form.classId, form.subjectId],
    queryFn: () =>
      api.get(`/teacher/topics?classId=${encodeURIComponent(form.classId)}&subjectId=${encodeURIComponent(form.subjectId)}`),
    enabled: Boolean(form.classId && form.subjectId),
  });

  const uploadMutation = useMutation({
    mutationFn: (formData) => api.post('/teacher/materials', formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher'] });
      setForm(EMPTY_FORM);
      setFile(null);
      setError('');
      const input = document.getElementById('material-file');
      if (input) input.value = '';
    },
    onError: (mutationError) => setError(mutationError.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/teacher/materials/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['teacher'] }),
    onError: (mutationError) => setError(mutationError.message),
  });

  function update(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
      ...(field === 'classId' ? { subjectId: '', topicId: '' } : {}),
      ...(field === 'subjectId' ? { topicId: '' } : {}),
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!file) {
      setError('Select a file to upload.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('classId', form.classId);
    formData.append('subjectId', form.subjectId);
    if (form.topicId) formData.append('topicId', form.topicId);
    formData.append('title', form.title);
    formData.append('description', form.description);
    uploadMutation.mutate(formData);
  }

  const materials = materialsQuery.data?.materials ?? [];

  return (
    <div className="teacher-page">
      <PageHeader
        eyebrow="Learning materials"
        title="Share lesson resources"
        description="Upload worksheets, slides, notes, and revision guides. Files are private and limited to the selected class."
      />

      {error && (
        <div className="teacher-alert">
          <Alert variant="error" title="Material action failed">
            {error}
          </Alert>
        </div>
      )}

      <Card className="teacher-form-card">
        <h2>Upload material</h2>
        <form className="teacher-form" onSubmit={handleSubmit}>
          <div className="teacher-form-grid">
            <label>
              <span>Class</span>
              <select required value={form.classId} onChange={(event) => update('classId', event.target.value)}>
                <option value="">Select class</option>
                {(classesQuery.data?.classes ?? []).map((classGroup) => (
                  <option key={classGroup.id} value={classGroup.id}>{classGroup.name}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Subject</span>
              <select
                required
                value={form.subjectId}
                onChange={(event) => update('subjectId', event.target.value)}
                disabled={!form.classId}
              >
                <option value="">Select subject</option>
                {subjectOptions.map((subject) => (
                  <option key={subject.id} value={subject.id}>{subject.name}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Topic (optional)</span>
              <select
                value={form.topicId}
                onChange={(event) => update('topicId', event.target.value)}
                disabled={!form.subjectId}
              >
                <option value="">No specific topic</option>
                {(topicsQuery.data?.topics ?? []).map((topic) => (
                  <option key={topic.id} value={topic.id}>{topic.title}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="teacher-form-grid">
            <label>
              <span>Title</span>
              <input
                required
                value={form.title}
                onChange={(event) => update('title', event.target.value)}
                placeholder="e.g. Fractions revision worksheet"
              />
            </label>
            <label>
              <span>File</span>
              <input
                id="material-file"
                required
                type="file"
                accept=".pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg,.webp,.txt"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              />
            </label>
          </div>

          <label>
            <span>Description</span>
            <textarea
              rows={2}
              value={form.description}
              onChange={(event) => update('description', event.target.value)}
            />
          </label>

          <div className="teacher-form-actions">
            <Button type="submit" variant="primary" disabled={uploadMutation.isPending}>
              <Upload size={16} aria-hidden="true" />
              {uploadMutation.isPending ? 'Uploading…' : 'Upload material'}
            </Button>
          </div>
        </form>
      </Card>

      <QueryState
        isLoading={materialsQuery.isLoading}
        error={materialsQuery.error}
        isEmpty={materials.length === 0}
        emptyTitle="No learning materials"
        emptyMessage="Upload a resource to make it available to students in the selected class."
      >
        <div className="teacher-class-grid">
          {materials.map((material) => (
            <Card key={material.id} className="teacher-material-card">
              <div className="teacher-card-heading">
                <div>
                  <span className="teacher-class-card__icon">
                    <FolderOpen size={20} aria-hidden="true" />
                  </span>
                  <h2>{material.title}</h2>
                  <p>{material.class.name} · {material.subject.name}</p>
                </div>
              </div>
              {material.description && <p>{material.description}</p>}
              <span className="teacher-table__subtext">
                {material.fileName} · {fileSize(material.sizeBytes)} · {formatDateTime(material.createdAt)}
              </span>
              <div className="teacher-form-actions">
                <Button
                  href={apiFileUrl(`/files/material/${material.id}`)}
                  variant="outline"
                  size="sm"
                  target="_blank"
                  rel="noreferrer"
                >
                  <Download size={14} aria-hidden="true" />
                  Download
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (window.confirm('Delete this material?')) deleteMutation.mutate(material.id);
                  }}
                >
                  <Trash2 size={14} aria-hidden="true" />
                  Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </QueryState>
    </div>
  );
}
