import { useQuery } from '@tanstack/react-query';
import { Download, FolderOpen } from 'lucide-react';
import { api } from '../../api/client';
import {
  PageHeader,
  QueryState,
  apiFileUrl,
  fileSize,
  formatDateTime,
} from '../../components/teacher/TeacherUI';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import '../teacher/TeacherPages.css';

export default function StudentMaterialsPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['student', 'materials'],
    queryFn: () => api.get('/student/materials'),
  });

  const materials = data?.materials ?? [];

  return (
    <div className="teacher-page">
      <PageHeader
        eyebrow="Learning materials"
        title="Class resources"
        description="Worksheets, slides, notes, and revision guides shared by your teacher."
      />

      <QueryState
        isLoading={isLoading}
        error={error}
        isEmpty={materials.length === 0}
        emptyTitle="No learning materials yet"
        emptyMessage="Your teacher has not uploaded any class resources."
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
                  <p>
                    {material.subject.name}
                    {material.topic ? ` · ${material.topic.title}` : ''}
                  </p>
                </div>
              </div>
              {material.description && <p>{material.description}</p>}
              <span className="teacher-table__subtext">
                {material.fileName} · {fileSize(material.sizeBytes)} ·{' '}
                {formatDateTime(material.createdAt)}
              </span>
              <span className="teacher-table__subtext">
                Shared by {material.teacher.fullName}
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
              </div>
            </Card>
          ))}
        </div>
      </QueryState>
    </div>
  );
}
