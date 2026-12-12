import { useState } from 'react';
import { BookOpen, School, GraduationCap, Trash2, Edit3 } from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import StateDisplay from '../../components/ui/StateDisplay';
import { useCurriculum } from '../../hooks/useCurriculum';
import '../public/PublicPages.css';

export default function AdminCurriculumManagement() {
  const { classes, subjects, topics, reloadCurriculum } = useCurriculum();
  const [tab, setTab] = useState('classes');
  const [editedTopic, setEditedTopic] = useState(null);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <div>
        <Badge variant="neutral">Curriculum Management</Badge>
        <h1 style={{ marginTop: 'var(--space-3)' }}>Classes, Subjects & Topics</h1>
        <p className="text-secondary" style={{ maxWidth: '64ch' }}>
          Organise the Class → Subject → Topic hierarchy.
        </p>
      </div>

      <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}>
        {['classes', 'subjects', 'topics'].map((t) => (
          <button
            key={t}
            type="button"
            className={`filter-pill ${tab === t ? 'filter-pill--active' : ''}`.trim()}
            onClick={() => setTab(t)}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>
      {tab === 'classes' && (
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
            <h2 style={{ fontSize: 'var(--text-lg)', marginBottom: 0 }}>Primary Classes (1–5)</h2>
            <Button variant="outline" size="sm" onClick={reloadCurriculum}>
              <BookOpen size={14} aria-hidden="true" />
              Reset to Default
            </Button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 'var(--space-4)' }}>
            {classes.map((cls) => (
              <Card key={cls.id} variant="playful" interactive style={{ padding: 'var(--space-4)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <GraduationCap size={20} aria-hidden="true" />
                  <span style={{ fontWeight: 700 }}>{cls.name}</span>
                </div>
                <p className="text-secondary" style={{ fontSize: 'var(--text-xs)', marginTop: 'var(--space-2)', marginBottom: 0 }}>{cls.ageRange}</p>
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', marginTop: 'var(--space-2)' }}>{cls.focus}</p>
              </Card>
            ))}
          </div>
        </Card>
      )}
      {tab === 'subjects' && (
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
            <h2 style={{ fontSize: 'var(--text-lg)', marginBottom: 0 }}>Core Subjects</h2>
            <Button variant="outline" size="sm" onClick={reloadCurriculum}>
              <BookOpen size={14} aria-hidden="true" />
              Reset to Default
            </Button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 'var(--space-4)' }}>
            {subjects.map((subj) => (
              <Card key={subj.id} interactive style={{ padding: 'var(--space-4)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
                  <div style={{ width: 40, height: 40, borderRadius: 'var(--radius-lg)', backgroundColor: subj.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: subj.color }}>
                    <School size={18} aria-hidden="true" />
                  </div>
                  <div>
                    <span style={{ fontWeight: 700 }}>{subj.name}</span>
                    <Badge variant="neutral" style={{ marginLeft: 'var(--space-2)', fontSize: 'var(--text-xs)' }}>{subj.shortDesc.split(' ').slice(0, 3).join(' ')}…</Badge>
                  </div>
                </div>
                <p className="text-secondary" style={{ fontSize: 'var(--text-sm)', marginBottom: 0 }}>{subj.shortDesc}</p>
              </Card>
            ))}
          </div>
        </Card>
      )}
      {tab === 'topics' && (
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
            <h2 style={{ fontSize: 'var(--text-lg)', marginBottom: 0 }}>Topics ({topics.length})</h2>
            <Button variant="outline" size="sm" onClick={reloadCurriculum}>
              <BookOpen size={14} aria-hidden="true" />
              Reset to Default
            </Button>
          </div>
          {topics.length === 0 ? (
            <StateDisplay type="empty" title="No topics" message="No curriculum topics found." />
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-sm)' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--color-border)' }}>
                    {['Topic', 'Class', 'Subject', 'Difficulty', 'Est. Mins', 'Actions'].map((h) => (
                      <th key={h} style={{ textAlign: 'left', padding: 'var(--space-2) var(--space-3)', fontWeight: 700, color: 'var(--color-text-secondary)', fontSize: 'var(--text-xs)', textTransform: 'uppercase' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {topics.map((topic) => {
                    const cls = classes.find((c) => c.id === topic.classId);
                    const subj = subjects.find((s) => s.id === topic.subjectId);
                    return (
                      <tr key={topic.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                        <td style={{ padding: 'var(--space-2) var(--space-3)', fontWeight: 600 }}>{topic.title}</td>
                        <td style={{ padding: 'var(--space-2) var(--space-3)', color: 'var(--color-text-secondary)' }}>{cls ? cls.name : topic.classId}</td>
                        <td style={{ padding: 'var(--space-2) var(--space-3)', color: 'var(--color-text-secondary)' }}>{subj ? subj.name : topic.subjectId}</td>
                        <td style={{ padding: 'var(--space-2) var(--space-3)' }}>
                          <Badge variant={topic.difficulty === 'Challenge' ? 'accent' : topic.difficulty === 'Intermediate' ? 'primary' : 'neutral'}>{topic.difficulty}</Badge>
                        </td>
                        <td style={{ padding: 'var(--space-2) var(--space-3)', color: 'var(--color-text-secondary)' }}>{topic.estimatedMinutes}</td>
                        <td style={{ padding: 'var(--space-2) var(--space-3)' }}>
                          {editedTopic?.id === topic.id ? (
                            <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                              <input className="form-input" defaultValue={editedTopic.title} style={{ width: '150px' }} />
                              <Button size="sm" variant="primary" onClick={() => setEditedTopic(null)}>Save</Button>
                              <Button size="sm" variant="outline" onClick={() => setEditedTopic(null)}>Cancel</Button>
                            </div>
                          ) : (
                            <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                              <Button size="sm" variant="outline" onClick={() => setEditedTopic(topic)}><Edit3 size={14} aria-hidden="true" /></Button>
                              <Button size="sm" variant="outline" onClick={() => {}} style={{ color: 'var(--color-danger)', borderColor: 'var(--color-danger)' }}><Trash2 size={14} aria-hidden="true" /></Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}