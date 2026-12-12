import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  AssignmentStatus,
  AssignmentType,
  Difficulty,
  NotificationType,
  PrismaClient,
  SessionStatus,
  SessionType,
  SubmissionStatus,
  UserRole,
  LinkStatus,
  ApprovalStatus,
} from '@prisma/client';
import { DEMO_USERS } from '../../src/data/demoUsers.js';
import { PRIMARY_CLASSES, SUBJECT_CATALOG } from '../../src/data/curriculumPreview.js';
import { DEFAULT_TOPICS } from '../../src/data/curriculumTopics.js';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is required to seed the database.');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const DIFFICULTY_MAP = {
  Beginner: Difficulty.BEGINNER,
  Intermediate: Difficulty.INTERMEDIATE,
  Challenge: Difficulty.CHALLENGE,
};

const BADGES = [
  {
    id: 'first-steps',
    name: 'First Steps',
    description: 'Complete your first learning drill.',
    icon: 'Footprints',
  },
  {
    id: 'quiz-starter',
    name: 'Quiz Starter',
    description: 'Complete five drills in any subject.',
    icon: 'Sparkles',
  },
  {
    id: 'exam-ready',
    name: 'Exam Ready',
    description: 'Pass an examination with a score of 80% or higher.',
    icon: 'GraduationCap',
  },
  {
    id: 'star-collector',
    name: 'Star Collector',
    description: 'Earn your first fifty stars.',
    icon: 'Star',
  },
  {
    id: 'steady-learner',
    name: 'Steady Learner',
    description: 'Maintain a three-day learning streak.',
    icon: 'Flame',
  },
];

async function seedClasses() {
  for (const [index, primaryClass] of PRIMARY_CLASSES.entries()) {
    await prisma.class.upsert({
      where: { id: primaryClass.id },
      update: {
        name: primaryClass.name,
        ageRange: primaryClass.ageRange,
        focus: primaryClass.focus,
        sortOrder: index + 1,
      },
      create: {
        id: primaryClass.id,
        name: primaryClass.name,
        ageRange: primaryClass.ageRange,
        focus: primaryClass.focus,
        sortOrder: index + 1,
      },
    });
  }
}

async function seedSubjects() {
  for (const [index, subject] of SUBJECT_CATALOG.entries()) {
    await prisma.subject.upsert({
      where: { id: subject.id },
      update: {
        name: subject.name,
        shortDesc: subject.shortDesc,
        color: subject.color,
        bg: subject.bg,
        iconName: subject.iconName,
        sortOrder: index + 1,
      },
      create: {
        id: subject.id,
        name: subject.name,
        shortDesc: subject.shortDesc,
        color: subject.color,
        bg: subject.bg,
        iconName: subject.iconName,
        sortOrder: index + 1,
      },
    });
  }
}

async function seedTopics() {
  const counters = new Map();

  for (const topic of DEFAULT_TOPICS) {
    const key = `${topic.classId}:${topic.subjectId}`;
    const sortOrder = (counters.get(key) ?? 0) + 1;
    counters.set(key, sortOrder);

    await prisma.topic.upsert({
      where: {
        classId_subjectId_sortOrder: {
          classId: topic.classId,
          subjectId: topic.subjectId,
          sortOrder,
        },
      },
      update: {
        title: topic.title,
        description: topic.description,
        difficulty: DIFFICULTY_MAP[topic.difficulty] ?? Difficulty.BEGINNER,
        estimatedMinutes: topic.estimatedMinutes,
        learningObjective: topic.learningObjective,
      },
      create: {
        id: topic.id,
        classId: topic.classId,
        subjectId: topic.subjectId,
        title: topic.title,
        description: topic.description,
        difficulty: DIFFICULTY_MAP[topic.difficulty] ?? Difficulty.BEGINNER,
        estimatedMinutes: topic.estimatedMinutes,
        learningObjective: topic.learningObjective,
        sortOrder,
      },
    });
  }
}

async function seedBadges() {
  for (const badge of BADGES) {
    await prisma.badge.upsert({
      where: { id: badge.id },
      update: badge,
      create: badge,
    });
  }
}

const DEMO_IDS = {
  admin: '00000000-0000-4000-8000-000000000001',
  teacher: '00000000-0000-4000-8000-000000000002',
  student: '00000000-0000-4000-8000-000000000003',
  sibling: '00000000-0000-4000-8000-000000000004',
  parent: '00000000-0000-4000-8000-000000000005',
};

const ROLE_MAP = {
  student: UserRole.STUDENT,
  teacher: UserRole.TEACHER,
  parent: UserRole.PARENT,
  admin: UserRole.ADMIN,
};

const TEACHER_SUBJECTS = ['mathematics', 'quantitative-reasoning'];
const TEACHER_CLASSES = ['primary-3', 'primary-4', 'primary-5'];
const DEMO_PASSWORD = 'demo123';

async function seedDemoUsers() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const idsByEmail = new Map();

  for (const demo of DEMO_USERS) {
    const id =
      demo.email === 'admin@azprimary.demo'
        ? DEMO_IDS.admin
        : demo.email === 'teacher@azprimary.demo'
          ? DEMO_IDS.teacher
          : demo.email === 'student@azprimary.demo'
            ? DEMO_IDS.student
            : demo.email === 'zainab@azprimary.demo'
              ? DEMO_IDS.sibling
              : DEMO_IDS.parent;

    idsByEmail.set(demo.email, id);

    await prisma.user.upsert({
      where: { email: demo.email },
      update: {
        passwordHash,
        fullName: demo.name,
        role: ROLE_MAP[demo.role],
        isDemo: true,
        isActive: true,
      },
      create: {
        id,
        email: demo.email,
        passwordHash,
        fullName: demo.name,
        role: ROLE_MAP[demo.role],
        isDemo: true,
      },
    });
  }

  const teacherId = idsByEmail.get('teacher@azprimary.demo');
  const studentId = idsByEmail.get('student@azprimary.demo');
  const siblingId = idsByEmail.get('zainab@azprimary.demo');
  const parentId = idsByEmail.get('parent@azprimary.demo');

  await prisma.teacherProfile.upsert({
    where: { userId: teacherId },
    update: { specialtySubject: 'Mathematics & Quantitative Reasoning' },
    create: { userId: teacherId, specialtySubject: 'Mathematics & Quantitative Reasoning' },
  });

  await prisma.studentProfile.upsert({
    where: { userId: studentId },
    update: { classId: 'primary-4', schoolName: 'Sunrise Model Primary School (Demo)' },
    create: {
      userId: studentId,
      classId: 'primary-4',
      schoolName: 'Sunrise Model Primary School (Demo)',
    },
  });

  await prisma.studentProfile.upsert({
    where: { userId: siblingId },
    update: { classId: 'primary-2', schoolName: 'Sunrise Model Primary School (Demo)' },
    create: {
      userId: siblingId,
      classId: 'primary-2',
      schoolName: 'Sunrise Model Primary School (Demo)',
    },
  });

  await prisma.parentProfile.upsert({
    where: { userId: parentId },
    update: {},
    create: { userId: parentId },
  });

  await prisma.teacherApplication.upsert({
    where: { userId: teacherId },
    update: {
      status: ApprovalStatus.APPROVED,
      schoolName: 'Sunrise Model Primary School (Demo)',
      subjectsTaught: TEACHER_SUBJECTS,
      classLevels: TEACHER_CLASSES,
      decidedAt: new Date('2026-01-08T10:00:00.000Z'),
    },
    create: {
      userId: teacherId,
      phone: '08012345678',
      schoolName: 'Sunrise Model Primary School (Demo)',
      experience: '5–10 years',
      subjectsTaught: TEACHER_SUBJECTS,
      classLevels: TEACHER_CLASSES,
      status: ApprovalStatus.APPROVED,
      submittedAt: new Date('2026-01-08T08:00:00.000Z'),
      decidedAt: new Date('2026-01-08T10:00:00.000Z'),
      decisionNote: 'Verified credentials. Welcome aboard.',
    },
  });

  for (const classId of TEACHER_CLASSES) {
    for (const subjectId of TEACHER_SUBJECTS) {
      await prisma.teacherClassAssignment.upsert({
        where: {
          teacherId_classId_subjectId: { teacherId, classId, subjectId },
        },
        update: {},
        create: { teacherId, classId, subjectId },
      });
    }
  }

  for (const student of [studentId, siblingId]) {
    await prisma.parentStudentLink.upsert({
      where: { parentId_studentId: { parentId, studentId: student } },
      update: { status: LinkStatus.ACTIVE, approvedAt: new Date() },
      create: {
        id: student === studentId
          ? '00000000-0000-4000-8000-000000000011'
          : '00000000-0000-4000-8000-000000000012',
        parentId,
        studentId: student,
        status: LinkStatus.ACTIVE,
        approvedAt: new Date(),
      },
    });
  }
}

async function seedTeacherPortalDemo() {
  const teacherId = DEMO_IDS.teacher;
  const studentId = DEMO_IDS.student;
  const assignmentId = '10000000-0000-4000-8000-000000000001';
  const sessionId = '10000000-0000-4000-8000-000000000002';
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(9, 0, 0, 0);
  const tomorrowEnd = new Date(tomorrow);
  tomorrowEnd.setHours(10, 0, 0, 0);

  await prisma.assignment.upsert({
    where: { id: assignmentId },
    update: {
      status: AssignmentStatus.PUBLISHED,
      publishedAt: new Date(),
    },
    create: {
      id: assignmentId,
      teacherId,
      classId: 'primary-4',
      subjectId: 'mathematics',
      title: 'Place Value and Decimals Practice',
      description: 'Complete the practice questions on place value and decimal fractions.',
      instructions: 'Show your working clearly. Submit a PDF, DOCX, or image of your work.',
      type: AssignmentType.HOMEWORK,
      status: AssignmentStatus.PUBLISHED,
      dueAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      totalMarks: 20,
      maxFileSizeMb: 20,
      acceptedFileTypes: ['pdf', 'docx', 'png', 'jpg', 'jpeg'],
      publishedAt: new Date(),
    },
  });

  await prisma.assignmentSubmission.upsert({
    where: {
      assignmentId_studentId: { assignmentId, studentId },
    },
    update: {},
    create: {
      id: '20000000-0000-4000-8000-000000000001',
      assignmentId,
      studentId,
      status: SubmissionStatus.SUBMITTED,
      comments: 'I completed questions 1–10. I would like feedback on question 7.',
      submittedAt: new Date(),
    },
  });

  await prisma.classSession.upsert({
    where: { id: sessionId },
    update: {
      startsAt: tomorrow,
      endsAt: tomorrowEnd,
      status: SessionStatus.SCHEDULED,
    },
    create: {
      id: sessionId,
      classId: 'primary-4',
      subjectId: 'mathematics',
      teacherId,
      type: SessionType.PHYSICAL,
      status: SessionStatus.SCHEDULED,
      title: 'Decimal Fractions Workshop',
      description: 'Bring your mathematics exercise book and a pencil.',
      venue: 'Primary 4 Classroom',
      startsAt: tomorrow,
      endsAt: tomorrowEnd,
    },
  });

  await prisma.notification.upsert({
    where: { id: '30000000-0000-4000-8000-000000000001' },
    update: {},
    create: {
      id: '30000000-0000-4000-8000-000000000001',
      userId: teacherId,
      type: NotificationType.SUBMISSION,
      title: 'New submission received',
      message: 'Tunde Adeyemi submitted “Place Value and Decimals Practice”.',
      entityType: 'assignment_submission',
      entityId: '20000000-0000-4000-8000-000000000001',
    },
  });
}

async function main() {
  await seedClasses();
  await seedSubjects();
  await seedTopics();
  await seedBadges();
  await seedDemoUsers();
  await seedTeacherPortalDemo();

  console.log(
    `Seeded ${PRIMARY_CLASSES.length} classes, ${SUBJECT_CATALOG.length} subjects, ` +
      `${DEFAULT_TOPICS.length} topics, ${BADGES.length} badges, and ${DEMO_USERS.length} demo users.`
  );
}

main()
  .catch((error) => {
    console.error('Database seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
