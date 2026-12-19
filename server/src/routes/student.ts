import {
  AssignmentStatus,
  AttemptMode,
  AttemptStatus,
  AttendanceStatus,
  Difficulty,
  NoteStatus,
  NotificationType,
  Prisma,
  SessionStatus,
  SubmissionStatus,
} from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import { getStudentClassId, notifyUser, writeAuditLog } from '../lib/access.js';
import {
  removeStoredFile,
  upload,
  validateUploadAgainstPolicy,
} from '../lib/storage.js';
import { requireAuth, requireCsrf, requireRole } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import { sanitizeStudentSession } from '../lib/liveClasses.js';

const router = Router();

router.use(requireAuth, requireRole('STUDENT'), requireCsrf);

function toNumber(value: Prisma.Decimal | null | undefined) {
  return value === null || value === undefined ? null : Number(value);
}

function serializeSubmission(submission: {
  id: string;
  status: SubmissionStatus;
  comments: string | null;
  submittedAt: Date | null;
  isLate: boolean;
  grade: Prisma.Decimal | null;
  feedback: string | null;
  returnedAt: Date | null;
  version: number;
  files?: { id: string; fileName: string; mimeType: string; sizeBytes: number; createdAt: Date }[];
  feedbackLog?: {
    id: string;
    grade: Prisma.Decimal | null;
    feedback: string;
    decision: string;
    createdAt: Date;
  }[];
}) {
  return {
    ...submission,
    status: submission.status.toLowerCase(),
    grade: toNumber(submission.grade),
    feedbackLog: submission.feedbackLog?.map((entry) => ({
      ...entry,
      grade: toNumber(entry.grade),
      decision: entry.decision.toLowerCase(),
    })),
  };
}

function serializeAssignment(assignment: {
  id: string;
  title: string;
  description: string | null;
  instructions: string | null;
  type: string;
  status: AssignmentStatus;
  dueAt: Date | null;
  closesAt: Date | null;
  totalMarks: Prisma.Decimal | null;
  maxFileSizeMb: number;
  acceptedFileTypes: string[];
  referenceMaterials: string | null;
  publishedAt: Date | null;
  createdAt: Date;
  class?: { id: string; name: string };
  subject?: { id: string; name: string; color: string | null; bg: string | null };
  topic?: { id: string; title: string } | null;
  teacher?: { id: string; fullName: string };
  attachments?: unknown[];
  submission?: ReturnType<typeof serializeSubmission> | null;
}) {
  const submission = assignment.submission ?? null;
  const isOverdue = Boolean(assignment.dueAt && assignment.dueAt < new Date());
  const displayStatus =
    submission?.status ??
    (isOverdue ? 'late' : assignment.status === AssignmentStatus.DRAFT ? 'not_started' : 'not_started');

  return {
    ...assignment,
    type: assignment.type.toLowerCase(),
    status: assignment.status.toLowerCase(),
    totalMarks: toNumber(assignment.totalMarks),
    displayStatus,
    isOverdue,
  };
}

router.get('/assignments', async (req, res, next) => {
  try {
    const classId = await getStudentClassId(req.authUser!.id);
    const assignments = await prisma.assignment.findMany({
      where: {
        classId,
        status: { in: [AssignmentStatus.PUBLISHED, AssignmentStatus.CLOSED] },
      },
      include: {
        class: true,
        subject: true,
        topic: true,
        teacher: { select: { id: true, fullName: true } },
        attachments: true,
        submissions: {
          where: { studentId: req.authUser!.id },
          include: { files: true, feedbackLog: { orderBy: { createdAt: 'desc' } } },
        },
      },
      orderBy: [{ dueAt: 'asc' }, { publishedAt: 'desc' }],
    });

    res.status(200).json({
      assignments: assignments.map((assignment) => {
        const { submissions, ...rest } = assignment;
        return serializeAssignment({
          ...rest,
          submission: submissions[0] ? serializeSubmission(submissions[0]) : null,
        });
      }),
    });
  } catch (error) {
    next(error);
  }
});

router.get('/assignments/:id', async (req, res, next) => {
  try {
    const classId = await getStudentClassId(req.authUser!.id);
    const assignment = await prisma.assignment.findFirst({
      where: {
        id: String(req.params.id),
        classId,
        status: { in: [AssignmentStatus.PUBLISHED, AssignmentStatus.CLOSED] },
      },
      include: {
        class: true,
        subject: true,
        topic: true,
        teacher: { select: { id: true, fullName: true } },
        attachments: true,
        submissions: {
          where: { studentId: req.authUser!.id },
          include: { files: true, feedbackLog: { orderBy: { createdAt: 'desc' } } },
        },
      },
    });

    if (!assignment) {
      throw new HttpError(404, 'ASSIGNMENT_NOT_FOUND', 'Assignment not found.');
    }

    const { submissions, ...rest } = assignment;
    const submission = submissions[0] ? serializeSubmission(submissions[0]) : null;

    res.status(200).json({
      assignment: serializeAssignment({ ...rest, submission }),
    });
  } catch (error) {
    next(error);
  }
});

router.post(
  '/assignments/:id/submissions',
  upload.array('files', 5),
  async (req, res, next) => {
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    try {
      const body = z
        .object({ comments: z.string().trim().max(5000).optional().nullable() })
        .parse(req.body ?? {});
      const studentId = req.authUser!.id;
      const classId = await getStudentClassId(studentId);

      const assignment = await prisma.assignment.findFirst({
        where: {
          id: String(req.params.id),
          classId,
          status: { in: [AssignmentStatus.PUBLISHED, AssignmentStatus.CLOSED] },
        },
        include: {
          submissions: { where: { studentId } },
        },
      });

      if (!assignment) {
        throw new HttpError(404, 'ASSIGNMENT_NOT_FOUND', 'Assignment not found.');
      }

      if (
        assignment.status === AssignmentStatus.CLOSED ||
        (assignment.closesAt && assignment.closesAt < new Date())
      ) {
        throw new HttpError(409, 'SUBMISSION_CLOSED', 'This assignment is no longer accepting work.');
      }

      if (!files.length && !body.comments?.trim()) {
        throw new HttpError(
          400,
          'SUBMISSION_EMPTY',
          'Attach a file or add a comment before submitting.'
        );
      }

      files.forEach((file) =>
        validateUploadAgainstPolicy(
          file,
          assignment.acceptedFileTypes,
          assignment.maxFileSizeMb
        )
      );

      const existing = assignment.submissions[0];
      if (existing?.status === SubmissionStatus.GRADED) {
        throw new HttpError(
          409,
          'ALREADY_GRADED',
          'This submission has already been graded. Contact your teacher if you need to resubmit.'
        );
      }

      const now = new Date();
      const isLate = Boolean(assignment.dueAt && now > assignment.dueAt);
      const status = isLate ? SubmissionStatus.LATE : SubmissionStatus.SUBMITTED;
      const nextVersion = (existing?.version ?? 0) + 1;

      const submission = await prisma.$transaction(async (tx) => {
        const saved = existing
          ? await tx.assignmentSubmission.update({
              where: { id: existing.id },
              data: {
                status,
                comments: body.comments || null,
                submittedAt: now,
                isLate,
                version: nextVersion,
                feedback: null,
                returnedAt: null,
              },
            })
          : await tx.assignmentSubmission.create({
              data: {
                assignmentId: assignment.id,
                studentId,
                status,
                comments: body.comments || null,
                submittedAt: now,
                isLate,
                version: nextVersion,
              },
            });

        if (files.length > 0) {
          await tx.submissionFile.createMany({
            data: files.map((file) => ({
              submissionId: saved.id,
              fileName: file.originalname.slice(0, 255),
              storageKey: file.filename,
              mimeType: file.mimetype,
              sizeBytes: file.size,
              version: nextVersion,
            })),
          });
        }

        return tx.assignmentSubmission.findUnique({
          where: { id: saved.id },
          include: { files: true, feedbackLog: { orderBy: { createdAt: 'desc' } } },
        });
      });

      await notifyUser({
        userId: assignment.teacherId,
        type: NotificationType.SUBMISSION,
        title: 'New submission received',
        message: `${req.authUser!.fullName} submitted “${assignment.title}”.`,
        entityType: 'assignment_submission',
        entityId: submission?.id,
      });

      res.status(201).json({ submission: submission ? serializeSubmission(submission) : null });
    } catch (error) {
      await Promise.all(files.map((file) => removeStoredFile(file.filename)));
      next(error);
    }
  }
);

router.get('/submissions', async (req, res, next) => {
  try {
    const submissions = await prisma.assignmentSubmission.findMany({
      where: { studentId: req.authUser!.id },
      include: {
        assignment: {
          include: { class: true, subject: true, teacher: { select: { fullName: true } } },
        },
        files: true,
        feedbackLog: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    res.status(200).json({ submissions: submissions.map(serializeSubmission) });
  } catch (error) {
    next(error);
  }
});

router.get('/schedule', async (req, res, next) => {
  try {
    const classId = await getStudentClassId(req.authUser!.id);
    const from = typeof req.query.from === 'string' ? new Date(req.query.from) : new Date();
    const to =
      typeof req.query.to === 'string'
        ? new Date(req.query.to)
        : new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);

    const [sessions, schedules, assignments] = await Promise.all([
      prisma.classSession.findMany({
        where: {
          classId,
          startsAt: { gte: from, lte: to },
          status: { not: SessionStatus.CANCELLED },
        },
        include: { subject: true, teacher: { select: { fullName: true } } },
        orderBy: { startsAt: 'asc' },
      }),
      prisma.classSchedule.findMany({
        where: { classId },
        include: { subject: true, teacher: { select: { fullName: true } } },
        orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
      }),
      prisma.assignment.findMany({
        where: {
          classId,
          status: AssignmentStatus.PUBLISHED,
          dueAt: { gte: from, lte: to },
        },
        include: { subject: true },
        orderBy: { dueAt: 'asc' },
      }),
    ]);

    res.status(200).json({
      sessions: sessions.map((session) => sanitizeStudentSession(session)),
      schedules,
      deadlines: assignments.map((assignment) => ({
        id: assignment.id,
        title: assignment.title,
        subject: assignment.subject.name,
        dueAt: assignment.dueAt,
      })),
    });
  } catch (error) {
    next(error);
  }
});

router.get('/attendance', async (req, res, next) => {
  try {
    const records = await prisma.attendanceRecord.findMany({
      where: { studentId: req.authUser!.id },
      include: {
        session: {
          include: { subject: true, class: true, teacher: { select: { fullName: true } } },
        },
      },
      orderBy: { recordedAt: 'desc' },
      take: 100,
    });

    const summary = {
      present: records.filter((record) => record.status === AttendanceStatus.PRESENT).length,
      late: records.filter((record) => record.status === AttendanceStatus.LATE).length,
      absent: records.filter((record) => record.status === AttendanceStatus.ABSENT).length,
    };

    res.status(200).json({
      records: records.map((record) => ({
        ...record,
        status: record.status.toLowerCase(),
      })),
      summary,
    });
  } catch (error) {
    next(error);
  }
});

router.get('/materials', async (req, res, next) => {
  try {
    const classId = await getStudentClassId(req.authUser!.id);
    const materials = await prisma.learningMaterial.findMany({
      where: { classId },
      include: {
        subject: true,
        topic: true,
        teacher: { select: { fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.status(200).json({ materials });
  } catch (error) {
    next(error);
  }
});

router.get('/messages', async (req, res, next) => {
  try {
    const classId = await getStudentClassId(req.authUser!.id);
    const messages = await prisma.classMessage.findMany({
      where: { classId },
      include: {
        subject: true,
        teacher: { select: { fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.status(200).json({ messages });
  } catch (error) {
    next(error);
  }
});

router.get('/profile', async (req, res, next) => {
  try {
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: req.authUser!.id },
      include: {
        class: true,
        user: { select: { id: true, fullName: true, email: true, createdAt: true } },
      },
    });

    res.status(200).json({
      profile: profile
        ? {
            ...profile,
            name: profile.user.fullName,
            email: profile.user.email,
          }
        : null,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/student/progress — Get student progress across subjects
router.get('/progress', async (req, res, next) => {
  try {
    const progress = await prisma.progress.findMany({
      where: { studentId: req.authUser!.id },
      include: { subject: true },
      orderBy: { updatedAt: 'desc' },
    });

    const stats = await prisma.studentStats.findUnique({
      where: { studentId: req.authUser!.id },
    });

    const badges = await prisma.studentBadge.findMany({
      where: { studentId: req.authUser!.id },
      include: { badge: true },
    });

    const activities = await prisma.recentActivity.findMany({
      where: { studentId: req.authUser!.id },
      orderBy: { occurredAt: 'desc' },
      take: 20,
    });

    res.status(200).json({
      progress: progress.map((p) => ({
        studentId: p.studentId,
        subjectId: p.subjectId,
        subjectName: p.subject?.name,
        masteryPercent: p.masteryPercent,
        drillsCompleted: p.drillsCompleted,
        starsEarned: p.starsEarned,
        milestoneLabel: p.milestoneLabel,
      })),
      stats: stats ? {
        stars: stats.stars,
        learningPoints: stats.learningPoints,
        streakDays: stats.streakDays,
        dailyGoalTarget: stats.dailyGoalTarget,
        dailyGoalCompleted: stats.dailyGoalCompleted,
        lastCheckInDate: stats.lastCheckInDate,
      } : null,
      badges: badges.map((b) => ({
        id: b.badge.id,
        name: b.badge.name,
        description: b.badge.description,
        icon: b.badge.icon,
        earnedAt: b.awardedAt,
      })),
      activities: activities.map((a) => ({
        id: a.id,
        subjectId: a.subjectId,
        topicId: a.topicId,
        mode: a.mode,
        scoreText: a.scoreText,
        starsAwarded: a.starsAwarded,
        occurredAt: a.occurredAt,
      })),
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/student/attempts — Get student attempts
router.get('/attempts', async (req, res, next) => {
  try {
    const attempts = await prisma.attempt.findMany({
      where: { studentId: req.authUser!.id },
      include: { examination: true },
      orderBy: { startedAt: 'desc' },
    });

    res.status(200).json({
      attempts: attempts.map((a) => ({
        id: a.id,
        examinationId: a.examinationId,
        examinationTitle: a.examination?.title,
        mode: a.mode.toLowerCase(),
        status: a.status.toLowerCase(),
        scoredMarks: a.scoredMarks ? Number(a.scoredMarks) : null,
        totalMarks: a.totalMarks ? Number(a.totalMarks) : null,
        passed: a.passed,
        durationSeconds: a.durationSeconds,
        startedAt: a.startedAt,
        submittedAt: a.submittedAt,
      })),
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/student/examinations/:id/attempts — Start an exam attempt
router.post('/examinations/:id/attempts', async (req, res, next) => {
  try {
    const examinationId = String(req.params.id);
    const studentId = req.authUser!.id;

    const examination = await prisma.examination.findUnique({
      where: { id: examinationId },
    });

    if (!examination) {
      throw new HttpError(404, 'EXAMINATION_NOT_FOUND', 'Examination not found.');
    }

    if (!examination.isPublished) {
      throw new HttpError(403, 'EXAMINATION_NOT_PUBLISHED', 'This examination is not published.');
    }

    const profile = await prisma.studentProfile.findUnique({
      where: { userId: studentId },
      select: { classId: true },
    });

    if (!profile?.classId || profile.classId !== examination.classId) {
      throw new HttpError(403, 'CLASS_ACCESS_DENIED', 'You are not authorized to take this examination.');
    }

    const existingAttempt = await prisma.attempt.findFirst({
      where: {
        studentId,
        mode: AttemptMode.EXAM,
        status: AttemptStatus.IN_PROGRESS,
      },
    });

    if (existingAttempt) {
      throw new HttpError(409, 'ACTIVE_ATTEMPT_EXISTS', 'You already have an in-progress attempt. Please submit it first.');
    }

    const idempotencyKey = crypto.randomUUID();

    const attempt = await prisma.attempt.create({
      data: {
        studentId,
        examinationId,
        mode: AttemptMode.EXAM,
        status: AttemptStatus.IN_PROGRESS,
        attemptSnapshot: {
          examinationId,
          title: examination.title,
          durationMinutes: examination.durationMinutes,
          totalMarks: examination.totalMarks,
          passingMarks: examination.passingMarks,
          questionCount: examination.questionCount,
          startedAt: new Date().toISOString(),
        },
        idempotencyKey,
      },
    });

    res.status(201).json({
      attempt: {
        id: attempt.id,
        mode: attempt.mode.toLowerCase(),
        status: attempt.status.toLowerCase(),
        startedAt: attempt.startedAt,
        idempotencyKey: attempt.idempotencyKey,
      },
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/student/attempts/:id/answers — Save answers for an attempt
router.post('/attempts/:id/answers', async (req, res, next) => {
  try {
    const attemptId = String(req.params.id);
    const { answers } = z.object({
      answers: z.array(
        z.object({
          questionId: z.string().uuid(),
          selectedAnswer: z.string().optional(),
        })
      ),
    }).parse(req.body);

    const attempt = await prisma.attempt.findUnique({
      where: { id: attemptId },
      include: { examination: true },
    });

    if (!attempt) {
      throw new HttpError(404, 'ATTEMPT_NOT_FOUND', 'Attempt not found.');
    }

    if (attempt.studentId !== req.authUser!.id) {
      throw new HttpError(403, 'ATTEMPT_ACCESS_DENIED', 'You are not authorized to modify this attempt.');
    }

    if (attempt.status !== AttemptStatus.IN_PROGRESS) {
      throw new HttpError(400, 'ATTEMPT_NOT_IN_PROGRESS', 'This attempt is no longer in progress.');
    }

    if (attempt.examination) {
      const startedAt = new Date(attempt.startedAt).getTime();
      const now = Date.now();
      const elapsedSeconds = (now - startedAt) / 1000;
      if (elapsedSeconds > attempt.examination.durationMinutes * 60) {
        throw new HttpError(400, 'EXAM_TIME_EXPIRED', 'The examination time has expired.');
      }
    }

    await prisma.$transaction(
      answers.map((ans) =>
        prisma.answer.upsert({
          where: {
            attemptId_questionId: { attemptId, questionId: ans.questionId },
          },
          update: {
            selectedAnswer: ans.selectedAnswer ?? null,
            answeredAt: new Date(),
          },
          create: {
            attemptId,
            questionId: ans.questionId,
            selectedAnswer: ans.selectedAnswer ?? null,
            answeredAt: new Date(),
          },
        })
      )
    );

    res.status(200).json({ ok: true });
  } catch (error) {
    next(error);
  }
});

// POST /api/student/attempts/:id/submit — Submit and grade an exam attempt
router.post('/attempts/:id/submit', async (req, res, next) => {
  try {
    const attemptId = String(req.params.id);
    const studentId = req.authUser!.id;

    const attempt = await prisma.attempt.findUnique({
      where: { id: attemptId },
      include: {
        examination: true,
        answers: { include: { question: true } },
      },
    });

    if (!attempt) {
      throw new HttpError(404, 'ATTEMPT_NOT_FOUND', 'Attempt not found.');
    }

    if (attempt.studentId !== studentId) {
      throw new HttpError(403, 'ATTEMPT_ACCESS_DENIED', 'You are not authorized to submit this attempt.');
    }

    if (attempt.status !== AttemptStatus.IN_PROGRESS) {
      throw new HttpError(400, 'ATTEMPT_NOT_IN_PROGRESS', 'This attempt has already been submitted.');
    }

    if (attempt.examination) {
      const startedAt = new Date(attempt.startedAt).getTime();
      const now = Date.now();
      const elapsedSeconds = (now - startedAt) / 1000;
      if (elapsedSeconds > attempt.examination.durationMinutes * 60) {
        throw new HttpError(400, 'EXAM_TIME_EXPIRED', 'The examination time has expired.');
      }
    }

    let scoredMarks = 0;

    const gradedAnswers = await prisma.$transaction(
      attempt.answers.map((answer) => {
        const question = answer.question;
        const isCorrect = answer.selectedAnswer !== undefined && answer.selectedAnswer !== null
          ? answer.selectedAnswer === question.correctAnswer
          : false;
        const marksAwarded = isCorrect
          ? (question.difficulty === Difficulty.BEGINNER ? 1 : question.difficulty === Difficulty.INTERMEDIATE ? 2 : 3)
          : 0;
        scoredMarks += marksAwarded;

        return prisma.answer.update({
          where: { id: answer.id },
          data: {
            isCorrect,
            marksAwarded: new Prisma.Decimal(marksAwarded),
          },
        });
      })
    );

    const passed = attempt.examination
      ? scoredMarks >= Number(attempt.examination.passingMarks)
      : scoredMarks > 0;

    const submittedAt = new Date();
    const durationSeconds = Math.round((submittedAt.getTime() - new Date(attempt.startedAt).getTime()) / 1000);

    const updatedAttempt = await prisma.attempt.update({
      where: { id: attemptId },
      data: {
        status: AttemptStatus.SUBMITTED,
        submittedAt,
        scoredMarks: new Prisma.Decimal(scoredMarks),
        totalMarks: attempt.examination ? new Prisma.Decimal(Number(attempt.examination.totalMarks)) : new Prisma.Decimal(scoredMarks),
        passed,
        durationSeconds,
      },
    });

    if (attempt.examination) {
      const subjectProgress = await prisma.progress.findUnique({
        where: {
          studentId_subjectId: {
            studentId,
            subjectId: attempt.examination.subjectId,
          },
        },
      });

      if (subjectProgress) {
        const percent = Math.round((scoredMarks / Number(attempt.examination.totalMarks)) * 100);
        const drills = subjectProgress.drillsCompleted + 1;
        const mastery = Math.round(((subjectProgress.masteryPercent || 0) * (drills - 1) + percent) / drills);
        const starsEarned = Math.floor(percent / 20);

        await prisma.progress.update({
          where: { studentId_subjectId: { studentId, subjectId: attempt.examination.subjectId } },
          data: {
            masteryPercent: mastery,
            drillsCompleted: drills,
            starsEarned: subjectProgress.starsEarned + starsEarned,
            milestoneLabel: percent >= 85 ? 'Gold Scholar' : percent >= 70 ? 'Silver Scholar' : percent >= 50 ? 'Rising Star' : percent >= 25 ? 'Explorer' : 'Ready to Start',
          },
        });

        await prisma.studentStats.upsert({
          where: { studentId },
          update: {
            stars: { increment: starsEarned },
            learningPoints: { increment: starsEarned * 10 + 20 },
          },
          create: {
            studentId,
            stars: starsEarned,
            learningPoints: starsEarned * 10 + 20,
          },
        });

        await prisma.recentActivity.create({
          data: {
            studentId,
            subjectId: attempt.examination.subjectId,
            mode: 'exam',
            scoreText: `${scoredMarks} / ${attempt.examination.totalMarks} (${percent}%)`,
            starsAwarded: starsEarned,
          },
        });
      }
    }

    await writeAuditLog({
      actorId: studentId,
      action: 'student.exam.submit',
      entityType: 'attempt',
      entityId: attemptId,
      metadata: { scoredMarks, totalMarks: Number(attempt.examination?.totalMarks || 0), passed },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(200).json({
      attempt: {
        id: updatedAttempt.id,
        status: updatedAttempt.status.toLowerCase(),
        scoredMarks: Number(updatedAttempt.scoredMarks),
        totalMarks: Number(updatedAttempt.totalMarks),
        passed: updatedAttempt.passed,
        durationSeconds: updatedAttempt.durationSeconds,
        submittedAt: updatedAttempt.submittedAt,
      },
      answers: gradedAnswers.map((a) => ({
        questionId: a.questionId,
        selectedAnswer: a.selectedAnswer,
        isCorrect: a.isCorrect,
        marksAwarded: Number(a.marksAwarded),
      })),
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/student/profile — Update student profile settings
router.patch('/profile', async (req, res, next) => {
  try {
    const { dailyGoalTarget } = z.object({
      dailyGoalTarget: z.coerce.number().int().min(5).max(100).optional(),
    }).parse(req.body);

    const studentId = req.authUser!.id;

    const stats = await prisma.studentStats.findUnique({
      where: { studentId },
    });

    if (dailyGoalTarget !== undefined) {
      if (stats) {
        await prisma.studentStats.update({
          where: { studentId },
          data: { dailyGoalTarget },
        });
      } else {
        await prisma.studentStats.create({
          data: {
            studentId,
            dailyGoalTarget,
          },
        });
      }
    }

    await writeAuditLog({
      actorId: studentId,
      action: 'student.profile.update',
      entityType: 'student_stats',
      entityId: studentId,
      metadata: { dailyGoalTarget },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(200).json({ ok: true });
  } catch (error) {
    next(error);
  }
});

const studentNoteInclude = {
  teacher: { select: { fullName: true } },
  subject: { select: { name: true } },
  class: { select: { name: true } },
} satisfies Prisma.TeacherNoteInclude;

type StudentNoteWithRelations = Prisma.TeacherNoteGetPayload<{
  include: typeof studentNoteInclude;
}>;

function serializeStudentNote(note: StudentNoteWithRelations, readAt: Date | null) {
  return {
    id: note.id,
    title: note.title,
    content: note.content,
    subjectId: note.subjectId,
    subjectName: note.subject.name,
    className: note.class.name,
    teacherName: note.teacher.fullName,
    audienceType: note.audienceType.toLowerCase(),
    publishedAt: note.publishedAt,
    createdAt: note.createdAt,
    readAt,
    isRead: readAt !== null,
  };
}

router.get('/notes', async (req, res, next) => {
  try {
    const studentId = req.authUser!.id;
    const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1);
    const pageSize = Math.min(
      50,
      Math.max(1, Number.parseInt(String(req.query.pageSize ?? '20'), 10) || 20),
    );
    const subjectId =
      typeof req.query.subjectId === 'string' && req.query.subjectId.trim()
        ? req.query.subjectId.trim()
        : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const unreadOnly = req.query.unreadOnly === 'true' || req.query.unreadOnly === '1';

    const where: Prisma.TeacherNoteWhereInput = {
      status: NoteStatus.PUBLISHED,
      recipients: {
        some: {
          studentId,
          ...(unreadOnly ? { readAt: null } : {}),
        },
      },
      ...(subjectId ? { subjectId } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { content: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [notes, total, unreadCount] = await Promise.all([
      prisma.teacherNote.findMany({
        where,
        include: {
          ...studentNoteInclude,
          recipients: { where: { studentId }, select: { readAt: true } },
        },
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.teacherNote.count({ where }),
      prisma.teacherNoteRecipient.count({
        where: { studentId, readAt: null, note: { status: NoteStatus.PUBLISHED } },
      }),
    ]);

    res.status(200).json({
      notes: notes.map((note) => {
        const serialized = serializeStudentNote(note, note.recipients[0]?.readAt ?? null);
        return {
          ...serialized,
          content:
            serialized.content.length > 180
              ? `${serialized.content.slice(0, 180)}…`
              : serialized.content,
        };
      }),
      unreadCount,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/notes/:id', async (req, res, next) => {
  try {
    const studentId = req.authUser!.id;
    const note = await prisma.teacherNote.findFirst({
      where: {
        id: req.params.id,
        status: NoteStatus.PUBLISHED,
        recipients: { some: { studentId } },
      },
      include: {
        ...studentNoteInclude,
        recipients: { where: { studentId }, select: { readAt: true } },
      },
    });

    if (!note) {
      throw new HttpError(404, 'NOTE_NOT_FOUND', 'Note not found.');
    }

    let readAt = note.recipients[0]?.readAt ?? null;

    if (readAt === null) {
      const now = new Date();
      await prisma.$transaction([
        prisma.teacherNoteRecipient.update({
          where: { noteId_studentId: { noteId: note.id, studentId } },
          data: { readAt: now },
        }),
        prisma.notification.updateMany({
          where: {
            userId: studentId,
            entityType: 'teacher_note',
            entityId: note.id,
            readAt: null,
          },
          data: { readAt: now },
        }),
      ]);
      readAt = now;
    }

    res.status(200).json({ note: serializeStudentNote(note, readAt) });
  } catch (error) {
    next(error);
  }
});

router.patch('/notes/:id/read', async (req, res, next) => {
  try {
    const studentId = req.authUser!.id;
    const recipient = await prisma.teacherNoteRecipient.findUnique({
      where: { noteId_studentId: { noteId: req.params.id, studentId } },
      include: { note: { select: { status: true } } },
    });

    if (!recipient || recipient.note.status !== NoteStatus.PUBLISHED) {
      throw new HttpError(404, 'NOTE_NOT_FOUND', 'Note not found.');
    }

    const now = new Date();
    const readAt = recipient.readAt ?? now;

    await prisma.$transaction([
      prisma.teacherNoteRecipient.update({
        where: { noteId_studentId: { noteId: recipient.noteId, studentId } },
        data: { readAt },
      }),
      prisma.notification.updateMany({
        where: {
          userId: studentId,
          entityType: 'teacher_note',
          entityId: recipient.noteId,
          readAt: null,
        },
        data: { readAt },
      }),
    ]);

    res.status(200).json({ noteId: recipient.noteId, readAt });
  } catch (error) {
    next(error);
  }
});

export default router;
