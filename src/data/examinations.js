/**
 * @fileoverview src/data/examinations.js
 *
 * Examination data models for AZ Primary Drill.
 *
 * Examinations are collections of questions configured by an administrator:
 *   - class, subject, topic selection
 *   - duration, total marks, question count, passing marks
 *   - published / unpublished state
 *
 * Stored in browser localStorage under STORAGE_KEYS.EXAMINATIONS and
 * STORAGE_KEYS.EXAM_QUESTIONS (examination-to-question mapping).
 * Prototype/demo storage — not production-grade multi-user security.
 */

export function createEmptyExamination() {
  return {
    id: '',
    title: '',
    classId: '',
    subjectId: '',
    topicIds: [],
    durationMinutes: 30,
    totalMarks: 0,
    questionCount: 0,
    passingMarks: 0,
    isPublished: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function createEmptyExamQuestion() {
  return {
    id: '',
    examinationId: '',
    questionId: '',
    order: 0,
    marks: 1,
  };
}