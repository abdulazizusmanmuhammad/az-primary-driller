import { ACHIEVEMENT_BADGES } from './achievements';
import { SUBJECT_CATALOG } from './curriculumPreview';

const MODE_LABELS = {
  practice: 'Practice Mode',
  challenge: 'Topic Challenge',
  exam: 'Mock Examination',
};

const MILESTONE_THRESHOLDS = [
  { min: 85, label: 'Gold Scholar' },
  { min: 70, label: 'Silver Scholar' },
  { min: 50, label: 'Rising Star' },
  { min: 25, label: 'Explorer' },
  { min: 1, label: 'Getting Started' },
];

export function milestoneLabelFor(masteryPercent) {
  const match = MILESTONE_THRESHOLDS.find((threshold) => masteryPercent >= threshold.min);
  return match ? match.label : 'Ready to Start';
}

function subjectNameFor(subjectId) {
  const subject = SUBJECT_CATALOG.find((item) => item.id === subjectId);
  return subject ? subject.name : subjectId;
}

/**
 * Applies a completed learning attempt to a student's progress snapshot.
 * Pure function: returns a new progress object without mutating the input.
 */
export function applyAttemptToProgress(current, attempt) {
  const base = current || createInitialStudentProgress(attempt.studentId);
  if ((base.recentActivities || []).some((activity) => activity.id === attempt.id)) {
    return base;
  }
  const total = Math.max(1, attempt.totalQuestions || attempt.questionIds?.length || 0);
  const correct = attempt.correctCount || 0;
  const percent = attempt.scorePercent ?? Math.round((correct / total) * 100);
  const stars = attempt.starsEarned ?? Math.round((percent / 100) * 5);

  const progress = {
    ...base,
    subjectProgress: { ...(base.subjectProgress || {}) },
    unlockedBadgeIds: [...(base.unlockedBadgeIds || [])],
    recentActivities: [...(base.recentActivities || [])],
  };

  progress.stars = (progress.stars || 0) + stars;
  progress.learningPoints =
    (progress.learningPoints || 0) + stars * 10 + (attempt.mode === 'exam' ? 20 : 0);
  progress.dailyGoalCompleted = (progress.dailyGoalCompleted || 0) + total;

  const today = new Date().toISOString().slice(0, 10);
  const lastRaw = progress.lastCheckInDate;
  const last =
    typeof lastRaw === 'string' && /^\d{4}-\d{2}-\d{2}/.test(lastRaw)
      ? lastRaw.slice(0, 10)
      : null;
  if (last === today) {
    // Already checked in today — keep the existing streak.
  } else if (last) {
    const lastDate = new Date(`${last}T00:00:00`);
    const todayDate = new Date(`${today}T00:00:00`);
    const dayGap = Math.round((todayDate - lastDate) / 86400000);
    progress.streakDays = dayGap === 1 ? (progress.streakDays || 0) + 1 : 1;
  } else {
    progress.streakDays = 1;
  }
  progress.lastCheckInDate = today;

  if (attempt.subjectId) {
    const prev = progress.subjectProgress[attempt.subjectId] || {
      masteryPercent: 0,
      drillsCompleted: 0,
      starsEarned: 0,
      milestoneLabel: 'Ready to Start',
    };
    const drills = prev.drillsCompleted || 0;
    const mastery = Math.round(((prev.masteryPercent || 0) * drills + percent) / (drills + 1));
    progress.subjectProgress[attempt.subjectId] = {
      ...prev,
      masteryPercent: mastery,
      drillsCompleted: drills + 1,
      starsEarned: (prev.starsEarned || 0) + stars,
      milestoneLabel: milestoneLabelFor(mastery),
    };
  }

  const unlocked = new Set(progress.unlockedBadgeIds);
  function unlock(badgeId) {
    if (unlocked.has(badgeId)) return;
    unlocked.add(badgeId);
    const badge = ACHIEVEMENT_BADGES.find((item) => item.id === badgeId);
    if (badge) progress.learningPoints += badge.pointsReward;
  }

  unlock('badge-first-drill');
  if (progress.stars >= 15) unlock('badge-five-stars');
  if ((progress.streakDays || 0) >= 3) unlock('badge-streak-3');
  if ((progress.dailyGoalCompleted || 0) >= (progress.dailyGoalTarget || 15)) {
    unlock('badge-daily-goal');
  }
  if ((progress.subjectProgress.mathematics?.masteryPercent || 0) >= 50) {
    unlock('badge-maths-explorer');
  }
  if ((progress.subjectProgress.english?.masteryPercent || 0) >= 50) {
    unlock('badge-english-buddy');
  }
  if ((progress.subjectProgress['basic-science']?.drillsCompleted || 0) >= 1) {
    unlock('badge-science-curious');
  }
  if (attempt.mode === 'exam') unlock('badge-exam-ready');
  progress.unlockedBadgeIds = [...unlocked];

  const activity = {
    id: attempt.id,
    subjectName: attempt.subjectName || subjectNameFor(attempt.subjectId) || 'Learning',
    topic: attempt.topicTitle || attempt.examTitle || 'Practice',
    mode: MODE_LABELS[attempt.mode] || 'Practice Mode',
    scoreText: `${correct} / ${total} (${percent}%)`,
    starsAwarded: stars,
    dateLabel: new Date(attempt.completedAt || Date.now()).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
  };
  progress.recentActivities = [
    activity,
    ...progress.recentActivities.filter((item) => item.id !== activity.id),
  ].slice(0, 10);

  return progress;
}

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
