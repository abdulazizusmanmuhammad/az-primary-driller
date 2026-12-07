import { SUBJECT_CATALOG } from './curriculumPreview';

/**
 * Creates a clean zero-progress structure for newly registered pupils.
 */
export function createEmptySubjectProgress() {
  return SUBJECT_CATALOG.reduce((acc, subj) => {
    acc[subj.id] = {
      masteryPercent: 0,
      drillsCompleted: 0,
      starsEarned: 0,
      milestoneLabel: 'Ready to Start',
    };
    return acc;
  }, {});
}

export function createInitialStudentProgress(studentId) {
  return {
    studentId,
    stars: 0,
    learningPoints: 0,
    streakDays: 0,
    dailyGoalTarget: 15,
    dailyGoalCompleted: 0,
    lastCheckInDate: null,
    unlockedBadgeIds: [],
    subjectProgress: createEmptySubjectProgress(),
    recentActivities: [],
  };
}

/**
 * Pre-seeded prototype progress for demo student accounts only.
 */
export const DEMO_STUDENT_PROGRESS = {
  'demo-student-1': {
    studentId: 'demo-student-1',
    stars: 28,
    learningPoints: 420,
    streakDays: 4,
    dailyGoalTarget: 15,
    dailyGoalCompleted: 10,
    lastCheckInDate: 'Demo Seed',
    unlockedBadgeIds: [
      'badge-first-drill',
      'badge-five-stars',
      'badge-streak-3',
      'badge-maths-explorer',
      'badge-english-buddy',
    ],
    subjectProgress: {
      mathematics: {
        masteryPercent: 72,
        drillsCompleted: 6,
        starsEarned: 9,
        milestoneLabel: 'Silver Scholar',
      },
      english: {
        masteryPercent: 64,
        drillsCompleted: 5,
        starsEarned: 7,
        milestoneLabel: 'Rising Star',
      },
      'basic-science': {
        masteryPercent: 48,
        drillsCompleted: 3,
        starsEarned: 4,
        milestoneLabel: 'Explorer',
      },
      'social-studies': {
        masteryPercent: 40,
        drillsCompleted: 2,
        starsEarned: 3,
        milestoneLabel: 'Explorer',
      },
      'civic-education': {
        masteryPercent: 30,
        drillsCompleted: 1,
        starsEarned: 2,
        milestoneLabel: 'Getting Started',
      },
      'computer-studies': {
        masteryPercent: 55,
        drillsCompleted: 2,
        starsEarned: 3,
        milestoneLabel: 'Rising Star',
      },
      'verbal-reasoning': {
        masteryPercent: 20,
        drillsCompleted: 1,
        starsEarned: 0,
        milestoneLabel: 'Getting Started',
      },
      'quantitative-reasoning': {
        masteryPercent: 0,
        drillsCompleted: 0,
        starsEarned: 0,
        milestoneLabel: 'Ready to Start',
      },
      'crs-irs': {
        masteryPercent: 0,
        drillsCompleted: 0,
        starsEarned: 0,
        milestoneLabel: 'Ready to Start',
      },
      'nigerian-languages': {
        masteryPercent: 0,
        drillsCompleted: 0,
        starsEarned: 0,
        milestoneLabel: 'Ready to Start',
      },
    },
    recentActivities: [
      {
        id: 'act-1',
        subjectName: 'Mathematics',
        topic: 'Fractions & Decimals',
        mode: 'Practice Mode',
        scoreText: '8 / 10 (80%)',
        starsAwarded: 4,
        dateLabel: 'Demo Record · Today',
      },
      {
        id: 'act-2',
        subjectName: 'English Language',
        topic: 'Parts of Speech & Grammar',
        mode: 'Topic Challenge',
        scoreText: '7 / 10 (70%)',
        starsAwarded: 3,
        dateLabel: 'Demo Record · Yesterday',
      },
      {
        id: 'act-3',
        subjectName: 'Computer Studies',
        topic: 'Input & Output Devices',
        mode: 'Practice Mode',
        scoreText: '9 / 10 (90%)',
        starsAwarded: 3,
        dateLabel: 'Demo Record · 2 days ago',
      },
    ],
  },
  'demo-student-2': {
    studentId: 'demo-student-2',
    stars: 14,
    learningPoints: 195,
    streakDays: 2,
    dailyGoalTarget: 10,
    dailyGoalCompleted: 5,
    lastCheckInDate: 'Demo Seed',
    unlockedBadgeIds: ['badge-first-drill', 'badge-english-buddy'],
    subjectProgress: {
      ...createEmptySubjectProgress(),
      mathematics: {
        masteryPercent: 45,
        drillsCompleted: 2,
        starsEarned: 5,
        milestoneLabel: 'Explorer',
      },
      english: {
        masteryPercent: 58,
        drillsCompleted: 3,
        starsEarned: 6,
        milestoneLabel: 'Rising Star',
      },
      'basic-science': {
        masteryPercent: 35,
        drillsCompleted: 1,
        starsEarned: 3,
        milestoneLabel: 'Getting Started',
      },
    },
    recentActivities: [
      {
        id: 'act-z1',
        subjectName: 'English Language',
        topic: 'Nouns & Simple Sentences',
        mode: 'Practice Mode',
        scoreText: '8 / 10 (80%)',
        starsAwarded: 4,
        dateLabel: 'Demo Record · Yesterday',
      },
    ],
  },
};
