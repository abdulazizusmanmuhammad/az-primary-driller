import {
  AssignmentStatus,
  AttendanceStatus,
  NotificationType,
  Prisma,
  SessionStatus,
  SubmissionStatus,
} from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import { getStudentClassId, notifyUser } from '../lib/access.js';
import {
  removeStoredFile,
  upload,
  validateUploadAgainstPolicy,
} from '../lib/storage.js';
import { requireAuth, requireCsrf, requireRole } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';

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
      sessions: sessions.map((session) => ({
        ...session,
        type: session.type.toLowerCase(),
        status: session.status.toLowerCase(),
      })),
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

export default router;
