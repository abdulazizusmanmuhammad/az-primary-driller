/**
 * @fileoverview src/data/questions.js
 *
 * Question bank data models and seed data for AZ Primary Drill.
 *
 * Question types supported:
 *   - 'mcq'      Multiple choice (4 options, one correct)
 *   - 'true_false' True / False (2 options)
 *
 * All timestamps are ISO 8601 strings. IDs are flat strings so the data
 * layer can migrate to Supabase PostgreSQL without restructuring.
 *
 * Questions are stored in browser localStorage under STORAGE_KEYS.QUESTIONS.
 * This is prototype/demo storage — not production-grade multi-user security.
 */

import { PRIMARY_CLASSES } from './curriculumPreview';
import { SUBJECT_CATALOG } from './curriculumPreview';
import { DEFAULT_TOPICS } from './curriculumTopics';

export const QUESTION_TYPES = {
  MCQ: 'mcq',
  TRUE_FALSE: 'true_false',
};

export const DIFFICULTY_LEVELS = ['Beginner', 'Intermediate', 'Challenge'];

/**
 * Creates a blank question template.
 */
export function createEmptyQuestion() {
  return {
    id: '',
    classId: '',
    subjectId: '',
    topicId: '',
    type: QUESTION_TYPES.MCQ,
    question: '',
    options: ['', '', '', ''],
    correctAnswer: '',
    explanation: '',
    difficulty: 'Beginner',
    isPublished: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Seed question bank — a small set of realistic demo questions across
 * Primary 1–5, Mathematics and English, so the engine works out of the box.
 * Administrators can add, edit, publish, and delete questions via the UI.
 */
export const SEED_QUESTIONS = [
  {
    id: 'q-math-p1-001',
    classId: 'primary-1',
    subjectId: 'mathematics',
    topicId: 'primary-1-mathematics-topic-1',
    type: QUESTION_TYPES.MCQ,
    question: 'What comes after 5?',
    options: ['3', '4', '6', '7'],
    correctAnswer: '6',
    explanation: 'Counting forward: 1, 2, 3, 4, 5, 6. The number after 5 is 6.',
    difficulty: 'Beginner',
    isPublished: true,
    createdAt: '2026-01-15T09:00:00.000Z',
    updatedAt: '2026-01-15T09:00:00.000Z',
  },
  {
    id: 'q-math-p1-002',
    classId: 'primary-1',
    subjectId: 'mathematics',
    topicId: 'primary-1-mathematics-topic-1',
    type: QUESTION_TYPES.MCQ,
    question: 'How many apples are shown if you have 2 apples and add 3 more?',
    options: ['4', '5', '6', '7'],
    correctAnswer: '5',
    explanation: '2 + 3 = 5. You have 5 apples altogether.',
    difficulty: 'Beginner',
    isPublished: true,
    createdAt: '2026-01-15T09:05:00.000Z',
    updatedAt: '2026-01-15T09:05:00.000Z',
  },
  {
    id: 'q-math-p2-001',
    classId: 'primary-2',
    subjectId: 'mathematics',
    topicId: 'primary-2-mathematics-topic-1',
    type: QUESTION_TYPES.MCQ,
    question: 'What is 14 + 27?',
    options: ['31', '41', '42', '37'],
    correctAnswer: '41',
    explanation: '14 + 27: 4 + 7 = 11 (write 1, carry 1); 1 + 2 + 1 = 4. Answer: 41.',
    difficulty: 'Intermediate',
    isPublished: true,
    createdAt: '2026-01-15T09:10:00.000Z',
    updatedAt: '2026-01-15T09:10:00.000Z',
  },
  {
    id: 'q-eng-p1-001',
    classId: 'primary-1',
    subjectId: 'english',
    topicId: 'primary-1-english-topic-1',
    type: QUESTION_TYPES.MCQ,
    question: 'Which word starts with the letter "A"?',
    options: ['Ball', 'Apple', 'Cat', 'Dog'],
    correctAnswer: 'Apple',
    explanation: 'Apple begins with the letter A.',
    difficulty: 'Beginner',
    isPublished: true,
    createdAt: '2026-01-15T09:15:00.000Z',
    updatedAt: '2026-01-15T09:15:00.000Z',
  },
  {
    id: 'q-eng-p2-001',
    classId: 'primary-2',
    subjectId: 'english',
    topicId: 'primary-2-english-topic-1',
    type: QUESTION_TYPES.MCQ,
    question: 'Choose the correct plural of "cat".',
    options: ['cat', 'cats', 'cates', 'caties'],
    correctAnswer: 'cats',
    explanation: 'Most nouns add -s to form the plural: cat → cats.',
    difficulty: 'Beginner',
    isPublished: true,
    createdAt: '2026-01-15T09:20:00.000Z',
    updatedAt: '2026-01-15T09:20:00.000Z',
  },
  {
    id: 'q-sci-p3-001',
    classId: 'primary-3',
    subjectId: 'basic-science',
    topicId: 'primary-3-basic-science-topic-1',
    type: QUESTION_TYPES.TRUE_FALSE,
    question: 'Plants need sunlight to grow.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    explanation: 'Plants use sunlight to make food through a process called photosynthesis.',
    difficulty: 'Beginner',
    isPublished: true,
    createdAt: '2026-01-15T09:25:00.000Z',
    updatedAt: '2026-01-15T09:25:00.000Z',
  },
  {
    id: 'q-math-p4-001',
    classId: 'primary-4',
    subjectId: 'mathematics',
    topicId: 'primary-4-mathematics-topic-1',
    type: QUESTION_TYPES.MCQ,
    question: 'What is 0.5 + 0.25?',
    options: ['0.75', '0.55', '0.7', '1.0'],
    correctAnswer: '0.75',
    explanation: '0.5 + 0.25 = 0.75.',
    difficulty: 'Intermediate',
    isPublished: false,
    createdAt: '2026-01-15T09:30:00.000Z',
    updatedAt: '2026-01-15T09:30:00.000Z',
  },
];