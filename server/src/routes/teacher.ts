import {
  AssignmentStatus,
  AssignmentType,
  AttendanceStatus,
  FeedbackDecision,
  NotificationType,
  Prisma,
  SessionStatus,
  SessionType,
  SubmissionStatus,
} from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import {
  assertTeacherAssigned,
  getClassStudentIds,
  notifyClassStudents,
  notifyUser,
  writeAuditLog,
} from '../lib/access.js';
import {
  removeStoredFile,
  upload,
  validateFileSize,
  validateUploadAgainstPolicy,
} from '../lib/storage.js';
import {
  requireApprovedTeacher,
  requireAuth,
  requireCsrf,
  requireRole,
} from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';

const router = Router();

router.use(requireAuth, requireRole('TEACHER'), requireApprovedTeacher, requireCsrf);

const ASSIGNMENT_TYPE_MAP: Record<string, AssignmentType> = {
  homework: AssignmentType.HOMEWORK,
  classwork: AssignmentType.CLASSWORK,
  project: AssignmentType.PROJECT,
  mock_exam: AssignmentType.MOCK_EXAM,
};

const ASSIGNMENT_STATUS_MAP: Record<string, AssignmentStatus> = {
  draft: AssignmentStatus.DRAFT,
  published: AssignmentStatus.PUBLISHED,
  scheduled: AssignmentStatus.SCHEDULED,
  closed: AssignmentStatus.CLOSED,
};

const SESSION_TYPE_MAP: Record<string, SessionType> = {
  physical: SessionType.PHYSICAL,
  online: SessionType.ONLINE,
  exam: SessionType.EXAM,
};

const SESSION_STATUS_MAP: Record<string, SessionStatus> = {
  scheduled: SessionStatus.SCHEDULED,
  cancelled: SessionStatus.CANCELLED,
  completed: SessionStatus.COMPLETED,
};

const ATTENDANCE_STATUS_MAP: Record<string, AttendanceStatus> = {
  present: AttendanceStatus.PRESENT,
  absent: AttendanceStatus.ABSENT,
  late: AttendanceStatus.LATE,
};

const DEFAULT_ACCEPTED_TYPES = ['pdf', 'docx', 'pptx', 'png', 'jpg', 'jpeg'];

const assignmentCreateSchema = z.object({
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(10000).optional().nullable(),
  instructions: z.string().trim().max(10000).optional().nullable(),
  classId: z.string().trim().min(1),
  subjectId: z.string().trim().min(1),
  topicId: z.string().trim().min(1).optional().nullable(),
  type: z.enum(['homework', 'classwork', 'project', 'mock_exam']).default('homework'),
  status: z.enum(['draft', 'published', 'scheduled']).default('draft'),
  dueAt: z.string().datetime().optional().nullable(),
  closesAt: z.string().datetime().optional().nullable(),
  totalMarks: z.coerce.number().min(0).max(1000).optional().nullable(),
  maxFileSizeMb: z.coerce.number().int().min(1).max(25).default(20),
  acceptedFileTypes: z.array(z.string().trim().min(1).max(10)).min(1).max(10).optional(),
  referenceMaterials: z.string().trim().max(10000).optional().nullable(),
});

const assignmentUpdateSchema = assignmentCreateSchema.partial().extend({
  status: z.enum(['draft', 'published', 'scheduled', 'closed']).optional(),
  classId: z.string().trim().min(1).optional(),
  subjectId: z.string().trim().min(1).optional(),
});

const sessionSchema = z.object({
  classId: z.string().trim().min(1),
  subjectId: z.string().trim().min(1),
  topicId: z.string().trim().min(1).optional().nullable(),
  type: z.enum(['physical', 'online', 'exam']).default('physical'),
  status: z.enum(['scheduled', 'cancelled', 'completed']).default('scheduled'),
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(5000).optional().nullable(),
  venue: z.string().trim().max(200).optional().nullable(),
  meetingUrl: z.string().trim().url().max(1000).optional().nullable(),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  recurrenceRule: z.string().trim().max(500).optional().nullable(),
});

const attendanceSchema = z.object({
  records: z
    .array(
      z.object({
        studentId: z.string().uuid(),
        status: z.enum(['present', 'absent', 'late']),
        note: z.string().trim().max(500).optional().nullable(),
      })
    )
    .min(1)
    .max(200),
});

const materialSchema = z.object({
  classId: z.string().trim().min(1),
  subjectId: z.string().trim().min(1),
  topicId: z.string().trim().min(1).optional().nullable(),
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(5000).optional().nullable(),
});

const messageSchema = z.object({
  classId: z.string().trim().min(1),
  subjectId: z.string().trim().min(1).optional().nullable(),
  title: z.string().trim().min(2).max(200),
  body: z.string().trim().min(2).max(10000),
});

function toDate(value: string | null | undefined) {
  return value ? new Date(value) : null;
}

function numberOrNull(value: Prisma.Decimal | number | null | undefined) {
  return value === null || value === undefined ? null : Number(value);
}

function serializeAssignment(assignment: {
  id: string;
  title: string;
  description: string | null;
  instructions: string | null;
  type: AssignmentType;
  status: AssignmentStatus;
  dueAt: Date | null;
  closesAt: Date | null;
  totalMarks: Prisma.Decimal | null;
  maxFileSizeMb: number;
  acceptedFileTypes: string[];
  referenceMaterials: string | null;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  class?: unknown;
  subject?: unknown;
  topic?: unknown;
  attachments?: unknown[];
  submissions?: { status: SubmissionStatus }[];
  _count?: { submissions?: number } | { studentProfiles?: number };
}) {
  const statuses = assignment.submissions?.map((submission) => submission.status) ?? [];
  return {
    ...assignment,
    type: assignment.type.toLowerCase(),
    status: assignment.status.toLowerCase(),
    totalMarks: numberOrNull(assignment.totalMarks),
    submissionCounts: {
      total: assignment._count && 'submissions' in assignment._count
        ? assignment._count.submissions ?? statuses.length
        : statuses.length,
      submitted: statuses.filter((status) =>
        ([SubmissionStatus.SUBMITTED, SubmissionStatus.LATE] as SubmissionStatus[]).includes(status)
      ).length,
      underReview: statuses.filter((status) => status === SubmissionStatus.UNDER_REVIEW).length,
      graded: statuses.filter((status) => status === SubmissionStatus.GRADED).length,
      returned: statuses.filter((status) => status === SubmissionStatus.RETURNED_CORRECTION)
        .length,
    },
  };
}

async function getTeacherAssignmentList(teacherId: string) {
  return prisma.teacherClassAssignment.findMany({
    where: { teacherId },
    include: { class: true, subject: true },
    orderBy: [{ class: { sortOrder: 'asc' } }, { subject: { sortOrder: 'asc' } }],
  });
}

async function ensureTeacherSession(sessionId: string, teacherId: string) {
  const session = await prisma.classSession.findUnique({
    where: { id: sessionId },
    include: { class: true, subject: true, attendance: true },
  });

  if (!session || session.teacherId !== teacherId) {
    throw new HttpError(404, 'SESSION_NOT_FOUND', 'Class session not found.');
  }

  return session;
}

async function ensureTeacherMaterial(materialId: string, teacherId: string) {
  const material = await prisma.learningMaterial.findUnique({
    where: { id: materialId },
    include: { class: true, subject: true, topic: true },
  });

  if (!material || material.teacherId !== teacherId) {
    throw new HttpError(404, 'MATERIAL_NOT_FOUND', 'Learning material not found.');
  }

  return material;
}

router.get('/dashboard', async (req, res, next) => {
  try {
    const teacherId = req.authUser!.id;
    const helperAssignments = await getTeacherAssignmentList(teacherId);
    const teacherClassIds = [...new Set(helperAssignments.map((item) => item.classId))];
    const now = new Date();

    const [
      publishedAssignments,
      pendingSubmissions,
      studentCount,
      recentSubmissions,
      upcomingSessions,
      notifications,
      recentMessages,
    ] = await Promise.all([
      prisma.assignment.count({
        where: { teacherId, status: AssignmentStatus.PUBLISHED },
      }),
      prisma.assignmentSubmission.count({
        where: {
          assignment: { teacherId },
          status: {
            in: [
              SubmissionStatus.SUBMITTED,
              SubmissionStatus.LATE,
              SubmissionStatus.UNDER_REVIEW,
            ],
          },
        },
      }),
      prisma.studentProfile.count({ where: { classId: { in: teacherClassIds } } }),
      prisma.assignmentSubmission.findMany({
        where: { assignment: { teacherId } },
        include: {
          student: { select: { id: true, fullName: true, email: true } },
          assignment: { select: { id: true, title: true, classId: true, subjectId: true } },
        },
        orderBy: { updatedAt: 'desc' },
        take: 6,
      }),
      prisma.classSession.findMany({
        where: {
          teacherId,
          startsAt: { gte: now },
          status: SessionStatus.SCHEDULED,
        },
        include: { class: true, subject: true },
        orderBy: { startsAt: 'asc' },
        take: 5,
      }),
      prisma.notification.findMany({
        where: { userId: teacherId },
        orderBy: { createdAt: 'desc' },
        take: 8,
      }),
      prisma.classMessage.findMany({
        where: { teacherId },
        include: { class: true, subject: true },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
    ]);

    res.status(200).json({
      teacher: req.authUser,
      stats: {
        classes: teacherClassIds.length,
        students: studentCount,
        publishedAssignments,
        pendingSubmissions,
      },
      classes: helperAssignments,
      recentSubmissions,
      upcomingSessions,
      notifications,
      recentMessages,
    });
  } catch (error) {
    next(error);
  }
});

router.get('/classes', async (req, res, next) => {
  try {
    const teacherId = req.authUser!.id;
    const helperAssignments = await getTeacherAssignmentList(teacherId);
    const classIds = [...new Set(helperAssignments.map((item) => item.classId))];

    const students = await prisma.studentProfile.findMany({
      where: { classId: { in: classIds } },
      include: {
        user: { select: { id: true, fullName: true, email: true, isActive: true } },
        class: true,
      },
      orderBy: { user: { fullName: 'asc' } },
    });

    const classes = classIds.map((classId) => ({
      id: classId,
      name: helperAssignments.find((item) => item.classId === classId)?.class.name ?? classId,
      subjects: helperAssignments
        .filter((item) => item.classId === classId)
        .map((item) => item.subject),
      students: students.filter((profile) => profile.classId === classId),
    }));

    res.status(200).json({ classes });
  } catch (error) {
    next(error);
  }
});

router.get('/assignments', async (req, res, next) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status.toLowerCase() : '';
    const where: Prisma.AssignmentWhereInput = { teacherId: req.authUser!.id };

    if (status && ASSIGNMENT_STATUS_MAP[status]) {
      where.status = ASSIGNMENT_STATUS_MAP[status];
    }

    const assignments = await prisma.assignment.findMany({
      where,
      include: {
        class: true,
        subject: true,
        topic: true,
        attachments: true,
        submissions: { select: { status: true } },
        _count: { select: { submissions: true } },
      },
      orderBy: [{ dueAt: 'asc' }, { createdAt: 'desc' }],
    });

    res.status(200).json({ assignments: assignments.map(serializeAssignment) });
  } catch (error) {
    next(error);
  }
});

router.get('/assignments/:id', async (req, res, next) => {
  try {
    const assignment = await prisma.assignment.findUnique({
      where: { id: req.params.id },
      include: {
        class: true,
        subject: true,
        topic: true,
        attachments: true,
        submissions: { select: { status: true } },
        _count: { select: { submissions: true } },
      },
    });

    if (!assignment || assignment.teacherId !== req.authUser!.id) {
      throw new HttpError(404, 'ASSIGNMENT_NOT_FOUND', 'Assignment not found.');
    }

    res.status(200).json({ assignment: serializeAssignment(assignment) });
  } catch (error) {
    next(error);
  }
});

router.post('/assignments', async (req, res, next) => {
  try {
    const body = assignmentCreateSchema.parse(req.body);
    const teacherId = req.authUser!.id;
    await assertTeacherAssigned(teacherId, body.classId, body.subjectId);

    if (body.topicId) {
      const topic = await prisma.topic.findFirst({
        where: { id: body.topicId, classId: body.classId, subjectId: body.subjectId },
      });
      if (!topic) throw new HttpError(400, 'INVALID_TOPIC', 'The selected topic is invalid.');
    }

    const status = ASSIGNMENT_STATUS_MAP[body.status];
    const assignment = await prisma.assignment.create({
      data: {
        teacherId,
        classId: body.classId,
        subjectId: body.subjectId,
        topicId: body.topicId || null,
        title: body.title,
        description: body.description || null,
        instructions: body.instructions || null,
        type: ASSIGNMENT_TYPE_MAP[body.type],
        status,
        dueAt: toDate(body.dueAt),
        closesAt: toDate(body.closesAt),
        totalMarks:
          body.totalMarks === null || body.totalMarks === undefined
            ? null
            : new Prisma.Decimal(body.totalMarks),
        maxFileSizeMb: body.maxFileSizeMb,
        acceptedFileTypes: (body.acceptedFileTypes ?? DEFAULT_ACCEPTED_TYPES).map((type) =>
          type.toLowerCase().replace(/^\./, '')
        ),
        referenceMaterials: body.referenceMaterials || null,
        publishedAt: status === AssignmentStatus.PUBLISHED ? new Date() : null,
      },
      include: { class: true, subject: true, topic: true, attachments: true },
    });

    if (status === AssignmentStatus.PUBLISHED) {
      await notifyClassStudents({
        classId: assignment.classId,
        type: NotificationType.ASSIGNMENT,
        title: 'New assignment published',
        message: `${assignment.subject.name}: ${assignment.title}`,
        entityType: 'assignment',
        entityId: assignment.id,
      });
    }

    await writeAuditLog({
      actorId: teacherId,
      action: 'assignment.create',
      entityType: 'assignment',
      entityId: assignment.id,
      metadata: { classId: assignment.classId, subjectId: assignment.subjectId },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(201).json({ assignment: serializeAssignment(assignment) });
  } catch (error) {
    next(error);
  }
});

router.patch('/assignments/:id', async (req, res, next) => {
  try {
    const body = assignmentUpdateSchema.parse(req.body);
    const teacherId = req.authUser!.id;
    const existing = await prisma.assignment.findUnique({ where: { id: req.params.id } });

    if (!existing || existing.teacherId !== teacherId) {
      throw new HttpError(404, 'ASSIGNMENT_NOT_FOUND', 'Assignment not found.');
    }

    const classId = body.classId ?? existing.classId;
    const subjectId = body.subjectId ?? existing.subjectId;
    await assertTeacherAssigned(teacherId, classId, subjectId);

    if (body.topicId) {
      const topic = await prisma.topic.findFirst({
        where: { id: body.topicId, classId, subjectId },
      });
      if (!topic) throw new HttpError(400, 'INVALID_TOPIC', 'The selected topic is invalid.');
    }

    const nextStatus = body.status ? ASSIGNMENT_STATUS_MAP[body.status] : existing.status;
    const assignment = await prisma.assignment.update({
      where: { id: existing.id },
      data: {
        ...(body.classId ? { classId } : {}),
        ...(body.subjectId ? { subjectId } : {}),
        ...(body.topicId !== undefined ? { topicId: body.topicId || null } : {}),
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.description !== undefined ? { description: body.description || null } : {}),
        ...(body.instructions !== undefined ? { instructions: body.instructions || null } : {}),
        ...(body.type ? { type: ASSIGNMENT_TYPE_MAP[body.type] } : {}),
        status: nextStatus,
        ...(body.dueAt !== undefined ? { dueAt: toDate(body.dueAt) } : {}),
        ...(body.closesAt !== undefined ? { closesAt: toDate(body.closesAt) } : {}),
        ...(body.totalMarks !== undefined
          ? {
              totalMarks:
                body.totalMarks === null ? null : new Prisma.Decimal(body.totalMarks),
            }
          : {}),
        ...(body.maxFileSizeMb !== undefined ? { maxFileSizeMb: body.maxFileSizeMb } : {}),
        ...(body.acceptedFileTypes !== undefined
          ? {
              acceptedFileTypes: body.acceptedFileTypes.map((type) =>
                type.toLowerCase().replace(/^\./, '')
              ),
            }
          : {}),
        ...(body.referenceMaterials !== undefined
          ? { referenceMaterials: body.referenceMaterials || null }
          : {}),
        ...(nextStatus === AssignmentStatus.PUBLISHED && !existing.publishedAt
          ? { publishedAt: new Date() }
          : {}),
      },
      include: {
        class: true,
        subject: true,
        topic: true,
        attachments: true,
        submissions: { select: { status: true } },
        _count: { select: { submissions: true } },
      },
    });

    if (nextStatus === AssignmentStatus.PUBLISHED && existing.status !== AssignmentStatus.PUBLISHED) {
      await notifyClassStudents({
        classId: assignment.classId,
        type: NotificationType.ASSIGNMENT,
        title: 'New assignment published',
        message: `${assignment.subject.name}: ${assignment.title}`,
        entityType: 'assignment',
        entityId: assignment.id,
      });
    }

    await writeAuditLog({
      actorId: teacherId,
      action: 'assignment.update',
      entityType: 'assignment',
      entityId: assignment.id,
      metadata: { fields: Object.keys(body) },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(200).json({ assignment: serializeAssignment(assignment) });
  } catch (error) {
    next(error);
  }
});

router.post('/assignments/:id/publish', async (req, res, next) => {
  try {
    const teacherId = req.authUser!.id;
    const existing = await prisma.assignment.findUnique({ where: { id: req.params.id } });
    if (!existing || existing.teacherId !== teacherId) {
      throw new HttpError(404, 'ASSIGNMENT_NOT_FOUND', 'Assignment not found.');
    }

    const assignment = await prisma.assignment.update({
      where: { id: existing.id },
      data: { status: AssignmentStatus.PUBLISHED, publishedAt: new Date() },
      include: { class: true, subject: true, topic: true, attachments: true },
    });

    await notifyClassStudents({
      classId: assignment.classId,
      type: NotificationType.ASSIGNMENT,
      title: 'New assignment published',
      message: `${assignment.subject.name}: ${assignment.title}`,
      entityType: 'assignment',
      entityId: assignment.id,
    });

    await writeAuditLog({
      actorId: teacherId,
      action: 'assignment.publish',
      entityType: 'assignment',
      entityId: assignment.id,
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(200).json({ assignment: serializeAssignment(assignment) });
  } catch (error) {
    next(error);
  }
});

router.post('/assignments/:id/close', async (req, res, next) => {
  try {
    const teacherId = req.authUser!.id;
    const existing = await prisma.assignment.findUnique({ where: { id: req.params.id } });
    if (!existing || existing.teacherId !== teacherId) {
      throw new HttpError(404, 'ASSIGNMENT_NOT_FOUND', 'Assignment not found.');
    }

    const assignment = await prisma.assignment.update({
      where: { id: existing.id },
      data: { status: AssignmentStatus.CLOSED, closesAt: new Date() },
      include: { class: true, subject: true, topic: true, attachments: true },
    });

    await writeAuditLog({
      actorId: teacherId,
      action: 'assignment.close',
      entityType: 'assignment',
      entityId: assignment.id,
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(200).json({ assignment: serializeAssignment(assignment) });
  } catch (error) {
    next(error);
  }
});

router.post('/assignments/:id/duplicate', async (req, res, next) => {
  try {
    const teacherId = req.authUser!.id;
    const existing = await prisma.assignment.findUnique({ where: { id: req.params.id } });
    if (!existing || existing.teacherId !== teacherId) {
      throw new HttpError(404, 'ASSIGNMENT_NOT_FOUND', 'Assignment not found.');
    }

    const copy = await prisma.assignment.create({
      data: {
        teacherId,
        classId: existing.classId,
        subjectId: existing.subjectId,
        topicId: existing.topicId,
        title: `${existing.title} (Copy)`,
        description: existing.description,
        instructions: existing.instructions,
        type: existing.type,
        status: AssignmentStatus.DRAFT,
        dueAt: existing.dueAt,
        closesAt: existing.closesAt,
        totalMarks: existing.totalMarks,
        maxFileSizeMb: existing.maxFileSizeMb,
        acceptedFileTypes: existing.acceptedFileTypes,
        referenceMaterials: existing.referenceMaterials,
      },
      include: { class: true, subject: true, topic: true, attachments: true },
    });

    await writeAuditLog({
      actorId: teacherId,
      action: 'assignment.duplicate',
      entityType: 'assignment',
      entityId: copy.id,
      metadata: { sourceAssignmentId: existing.id },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(201).json({ assignment: serializeAssignment(copy) });
  } catch (error) {
    next(error);
  }
});

router.delete('/assignments/:id', async (req, res, next) => {
  try {
    const teacherId = req.authUser!.id;
    const existing = await prisma.assignment.findUnique({
      where: { id: req.params.id },
      include: { attachments: true, _count: { select: { submissions: true } } },
    });

    if (!existing || existing.teacherId !== teacherId) {
      throw new HttpError(404, 'ASSIGNMENT_NOT_FOUND', 'Assignment not found.');
    }

    if (existing._count.submissions > 0) {
      throw new HttpError(
        409,
        'ASSIGNMENT_HAS_SUBMISSIONS',
        'Close this assignment instead of deleting it because students have submitted work.'
      );
    }

    await prisma.assignment.delete({ where: { id: existing.id } });
    await Promise.all(existing.attachments.map((file) => removeStoredFile(file.storageKey)));

    await writeAuditLog({
      actorId: teacherId,
      action: 'assignment.delete',
      entityType: 'assignment',
      entityId: existing.id,
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

router.post('/assignments/:id/attachments', upload.array('files', 5), async (req, res, next) => {
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  try {
    const teacherId = req.authUser!.id;
    const assignment = await prisma.assignment.findUnique({ where: { id: String(req.params.id) } });
    if (!assignment || assignment.teacherId !== teacherId) {
      throw new HttpError(404, 'ASSIGNMENT_NOT_FOUND', 'Assignment not found.');
    }

    if (files.length === 0) {
      throw new HttpError(400, 'FILE_REQUIRED', 'Select at least one file to upload.');
    }

    files.forEach((file) =>
      validateUploadAgainstPolicy(
        file,
        assignment.acceptedFileTypes,
        assignment.maxFileSizeMb
      )
    );

    const attachments = await prisma.$transaction(
      files.map((file) =>
        prisma.assignmentAttachment.create({
          data: {
            assignmentId: assignment.id,
            uploadedBy: teacherId,
            fileName: file.originalname.slice(0, 255),
            storageKey: file.filename,
            mimeType: file.mimetype,
            sizeBytes: file.size,
          },
        })
      )
    );

    res.status(201).json({ attachments });
  } catch (error) {
    await Promise.all(files.map((file) => removeStoredFile(file.filename)));
    next(error);
  }
});

router.delete('/assignments/:id/attachments/:attachmentId', async (req, res, next) => {
  try {
    const teacherId = req.authUser!.id;
    const assignment = await prisma.assignment.findUnique({ where: { id: req.params.id } });
    if (!assignment || assignment.teacherId !== teacherId) {
      throw new HttpError(404, 'ASSIGNMENT_NOT_FOUND', 'Assignment not found.');
    }

    const attachment = await prisma.assignmentAttachment.findUnique({
      where: { id: req.params.attachmentId },
    });
    if (!attachment || attachment.assignmentId !== assignment.id) {
      throw new HttpError(404, 'ATTACHMENT_NOT_FOUND', 'Attachment not found.');
    }

    await prisma.assignmentAttachment.delete({ where: { id: attachment.id } });
    await removeStoredFile(attachment.storageKey);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

router.get('/assignments/:id/submissions', async (req, res, next) => {
  try {
    const assignment = await prisma.assignment.findUnique({
      where: { id: req.params.id },
      include: { class: true, subject: true },
    });
    if (!assignment || assignment.teacherId !== req.authUser!.id) {
      throw new HttpError(404, 'ASSIGNMENT_NOT_FOUND', 'Assignment not found.');
    }

    const submissions = await prisma.assignmentSubmission.findMany({
      where: { assignmentId: assignment.id },
      include: {
        student: { select: { id: true, fullName: true, email: true } },
        files: true,
        feedbackLog: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: [{ status: 'asc' }, { submittedAt: 'asc' }],
    });

    res.status(200).json({
      assignment: serializeAssignment(assignment),
      submissions: submissions.map((submission) => ({
        ...submission,
        status: submission.status.toLowerCase(),
        grade: numberOrNull(submission.grade),
        feedbackLog: submission.feedbackLog.map((entry) => ({
          ...entry,
          grade: numberOrNull(entry.grade),
          decision: entry.decision.toLowerCase(),
        })),
      })),
    });
  } catch (error) {
    next(error);
  }
});

async function ensureTeacherSubmission(submissionId: string, teacherId: string) {
  const submission = await prisma.assignmentSubmission.findUnique({
    where: { id: submissionId },
    include: { assignment: { include: { class: true, subject: true } }, student: true },
  });

  if (!submission || submission.assignment.teacherId !== teacherId) {
    throw new HttpError(404, 'SUBMISSION_NOT_FOUND', 'Submission not found.');
  }

  return submission;
}

router.patch('/submissions/:id/grade', async (req, res, next) => {
  try {
    const body = z
      .object({
        grade: z.coerce.number().min(0),
        feedback: z.string().trim().min(1).max(10000),
      })
      .parse(req.body);
    const teacherId = req.authUser!.id;
    const existing = await ensureTeacherSubmission(req.params.id, teacherId);
    const maxMarks = existing.assignment.totalMarks ? Number(existing.assignment.totalMarks) : null;

    if (maxMarks !== null && body.grade > maxMarks) {
      throw new HttpError(400, 'GRADE_TOO_HIGH', `The grade cannot exceed ${maxMarks}.`);
    }

    const [submission] = await prisma.$transaction([
      prisma.assignmentSubmission.update({
        where: { id: existing.id },
        data: {
          status: SubmissionStatus.GRADED,
          grade: new Prisma.Decimal(body.grade),
          feedback: body.feedback,
          gradedBy: teacherId,
          gradedAt: new Date(),
        },
        include: { student: true, files: true, feedbackLog: true },
      }),
      prisma.submissionFeedback.create({
        data: {
          submissionId: existing.id,
          teacherId,
          grade: new Prisma.Decimal(body.grade),
          feedback: body.feedback,
          decision: FeedbackDecision.GRADE,
        },
      }),
    ]);

    await notifyUser({
      userId: existing.studentId,
      type: NotificationType.GRADE,
      title: 'Assignment graded',
      message: `${existing.assignment.subject.name}: ${existing.assignment.title}`,
      entityType: 'assignment',
      entityId: existing.assignmentId,
    });

    await writeAuditLog({
      actorId: teacherId,
      action: 'submission.grade',
      entityType: 'assignment_submission',
      entityId: existing.id,
      metadata: { grade: body.grade },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(200).json({
      submission: { ...submission, status: submission.status.toLowerCase(), grade: body.grade },
    });
  } catch (error) {
    next(error);
  }
});

router.patch('/submissions/:id/return', async (req, res, next) => {
  try {
    const body = z
      .object({ feedback: z.string().trim().min(1).max(10000) })
      .parse(req.body);
    const teacherId = req.authUser!.id;
    const existing = await ensureTeacherSubmission(req.params.id, teacherId);

    const [submission] = await prisma.$transaction([
      prisma.assignmentSubmission.update({
        where: { id: existing.id },
        data: {
          status: SubmissionStatus.RETURNED_CORRECTION,
          feedback: body.feedback,
          grade: null,
          gradedBy: teacherId,
          gradedAt: new Date(),
          returnedAt: new Date(),
        },
        include: { student: true, files: true, feedbackLog: true },
      }),
      prisma.submissionFeedback.create({
        data: {
          submissionId: existing.id,
          teacherId,
          feedback: body.feedback,
          decision: FeedbackDecision.RETURN,
        },
      }),
    ]);

    await notifyUser({
      userId: existing.studentId,
      type: NotificationType.RETURN,
      title: 'Assignment returned for correction',
      message: `${existing.assignment.subject.name}: ${existing.assignment.title}`,
      entityType: 'assignment',
      entityId: existing.assignmentId,
    });

    await writeAuditLog({
      actorId: teacherId,
      action: 'submission.return',
      entityType: 'assignment_submission',
      entityId: existing.id,
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(200).json({
      submission: { ...submission, status: submission.status.toLowerCase(), grade: null },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/sessions', async (req, res, next) => {
  try {
    const teacherId = req.authUser!.id;
    const type = typeof req.query.type === 'string' ? req.query.type.toLowerCase() : '';
    const from = typeof req.query.from === 'string' ? new Date(req.query.from) : null;
    const to = typeof req.query.to === 'string' ? new Date(req.query.to) : null;

    const sessions = await prisma.classSession.findMany({
      where: {
        teacherId,
        ...(SESSION_TYPE_MAP[type] ? { type: SESSION_TYPE_MAP[type] } : {}),
        ...(from || to
          ? {
              startsAt: {
                ...(from ? { gte: from } : {}),
                ...(to ? { lte: to } : {}),
              },
            }
          : {}),
      },
      include: {
        class: true,
        subject: true,
        topic: true,
        _count: { select: { attendance: true } },
      },
      orderBy: { startsAt: 'asc' },
    });

    res.status(200).json({
      sessions: sessions.map((session) => ({
        ...session,
        type: session.type.toLowerCase(),
        status: session.status.toLowerCase(),
      })),
    });
  } catch (error) {
    next(error);
  }
});

async function assertSessionConflict({
  teacherId,
  classId,
  venue,
  startsAt,
  endsAt,
  excludeId,
}: {
  teacherId: string;
  classId: string;
  venue?: string | null;
  startsAt: Date;
  endsAt: Date;
  excludeId?: string;
}) {
  const conflict = await prisma.classSession.findFirst({
    where: {
      id: excludeId ? { not: excludeId } : undefined,
      status: { not: SessionStatus.CANCELLED },
      startsAt: { lt: endsAt },
      endsAt: { gt: startsAt },
      OR: [
        { teacherId },
        { classId },
        ...(venue ? [{ venue: { equals: venue, mode: 'insensitive' as const } }] : []),
      ],
    },
    include: { class: true, subject: true },
  });

  if (conflict) {
    throw new HttpError(
      409,
      'SCHEDULE_CONFLICT',
      `This time clashes with ${conflict.class.name} · ${conflict.subject.name} (${conflict.title}).`
    );
  }
}

router.post('/sessions', async (req, res, next) => {
  try {
    const body = sessionSchema.parse(req.body);
    const teacherId = req.authUser!.id;
    const startsAt = new Date(body.startsAt);
    const endsAt = new Date(body.endsAt);

    if (endsAt <= startsAt) {
      throw new HttpError(400, 'INVALID_TIME_RANGE', 'The end time must be after the start time.');
    }
    if (body.type === 'online' && !body.meetingUrl) {
      throw new HttpError(400, 'MEETING_URL_REQUIRED', 'Add an external meeting link.');
    }
    if (body.type === 'physical' && !body.venue) {
      throw new HttpError(400, 'VENUE_REQUIRED', 'Add a physical venue for this class.');
    }

    await assertTeacherAssigned(teacherId, body.classId, body.subjectId);
    await assertSessionConflict({
      teacherId,
      classId: body.classId,
      venue: body.venue,
      startsAt,
      endsAt,
    });

    const session = await prisma.classSession.create({
      data: {
        teacherId,
        classId: body.classId,
        subjectId: body.subjectId,
        topicId: body.topicId || null,
        type: SESSION_TYPE_MAP[body.type],
        status: SESSION_STATUS_MAP[body.status],
        title: body.title,
        description: body.description || null,
        venue: body.venue || null,
        meetingUrl: body.meetingUrl || null,
        startsAt,
        endsAt,
        recurrenceRule: body.recurrenceRule || null,
      },
      include: { class: true, subject: true, topic: true },
    });

    await notifyClassStudents({
      classId: session.classId,
      type: NotificationType.CLASS,
      title: 'New class scheduled',
      message: `${session.subject.name}: ${session.title}`,
      entityType: 'class_session',
      entityId: session.id,
    });

    await writeAuditLog({
      actorId: teacherId,
      action: 'session.create',
      entityType: 'class_session',
      entityId: session.id,
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(201).json({
      session: { ...session, type: session.type.toLowerCase(), status: session.status.toLowerCase() },
    });
  } catch (error) {
    next(error);
  }
});

router.patch('/sessions/:id', async (req, res, next) => {
  try {
    const body = sessionSchema.partial().parse(req.body);
    const teacherId = req.authUser!.id;
    const existing = await ensureTeacherSession(req.params.id, teacherId);
    const classId = body.classId ?? existing.classId;
    const subjectId = body.subjectId ?? existing.subjectId;
    const startsAt = body.startsAt ? new Date(body.startsAt) : existing.startsAt;
    const endsAt = body.endsAt ? new Date(body.endsAt) : existing.endsAt;
    const venue = body.venue !== undefined ? body.venue : existing.venue;
    const type = body.type ? SESSION_TYPE_MAP[body.type] : existing.type;
    const meetingUrl = body.meetingUrl !== undefined ? body.meetingUrl : existing.meetingUrl;

    if (endsAt <= startsAt) {
      throw new HttpError(400, 'INVALID_TIME_RANGE', 'The end time must be after the start time.');
    }
    if (type === SessionType.ONLINE && !meetingUrl) {
      throw new HttpError(400, 'MEETING_URL_REQUIRED', 'Add an external meeting link.');
    }
    if (type === SessionType.PHYSICAL && !venue) {
      throw new HttpError(400, 'VENUE_REQUIRED', 'Add a physical venue for this class.');
    }

    await assertTeacherAssigned(teacherId, classId, subjectId);
    await assertSessionConflict({
      teacherId,
      classId,
      venue,
      startsAt,
      endsAt,
      excludeId: existing.id,
    });

    const nextStatus = body.status ? SESSION_STATUS_MAP[body.status] : existing.status;
    const session = await prisma.classSession.update({
      where: { id: existing.id },
      data: {
        ...(body.classId ? { classId } : {}),
        ...(body.subjectId ? { subjectId } : {}),
        ...(body.topicId !== undefined ? { topicId: body.topicId || null } : {}),
        ...(body.type ? { type } : {}),
        status: nextStatus,
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.description !== undefined ? { description: body.description || null } : {}),
        ...(body.venue !== undefined ? { venue: body.venue || null } : {}),
        ...(body.meetingUrl !== undefined ? { meetingUrl: body.meetingUrl || null } : {}),
        ...(body.startsAt ? { startsAt } : {}),
        ...(body.endsAt ? { endsAt } : {}),
        ...(body.recurrenceRule !== undefined
          ? { recurrenceRule: body.recurrenceRule || null }
          : {}),
      },
      include: { class: true, subject: true, topic: true },
    });

    await notifyClassStudents({
      classId: session.classId,
      type:
        nextStatus === SessionStatus.CANCELLED
          ? NotificationType.CANCELLATION
          : NotificationType.TIMETABLE,
      title:
        nextStatus === SessionStatus.CANCELLED
          ? 'Class cancelled'
          : 'Class schedule updated',
      message: `${session.subject.name}: ${session.title}`,
      entityType: 'class_session',
      entityId: session.id,
    });

    await writeAuditLog({
      actorId: teacherId,
      action: 'session.update',
      entityType: 'class_session',
      entityId: session.id,
      metadata: { fields: Object.keys(body) },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(200).json({
      session: { ...session, type: session.type.toLowerCase(), status: session.status.toLowerCase() },
    });
  } catch (error) {
    next(error);
  }
});

router.delete('/sessions/:id', async (req, res, next) => {
  try {
    const teacherId = req.authUser!.id;
    const session = await ensureTeacherSession(req.params.id, teacherId);

    await prisma.classSession.delete({ where: { id: session.id } });
    await notifyClassStudents({
      classId: session.classId,
      type: NotificationType.CANCELLATION,
      title: 'Class cancelled',
      message: `${session.subject.name}: ${session.title}`,
      entityType: 'class_session',
      entityId: session.id,
    });

    await writeAuditLog({
      actorId: teacherId,
      action: 'session.delete',
      entityType: 'class_session',
      entityId: session.id,
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

router.get('/sessions/:id/attendance', async (req, res, next) => {
  try {
    const teacherId = req.authUser!.id;
    const session = await ensureTeacherSession(req.params.id, teacherId);
    const students = await prisma.studentProfile.findMany({
      where: { classId: session.classId },
      include: { user: { select: { id: true, fullName: true, email: true } } },
      orderBy: { user: { fullName: 'asc' } },
    });

    const recordsByStudent = new Map(
      session.attendance.map((record) => [record.studentId, record])
    );

    res.status(200).json({
      session: {
        ...session,
        type: session.type.toLowerCase(),
        status: session.status.toLowerCase(),
      },
      students: students.map((profile) => {
        const record = recordsByStudent.get(profile.userId);
        return {
          studentId: profile.userId,
          name: profile.user.fullName,
          email: profile.user.email,
          status: record?.status.toLowerCase() ?? null,
          note: record?.note ?? null,
          recordedAt: record?.recordedAt ?? null,
        };
      }),
    });
  } catch (error) {
    next(error);
  }
});

router.put('/sessions/:id/attendance', async (req, res, next) => {
  try {
    const body = attendanceSchema.parse(req.body);
    const teacherId = req.authUser!.id;
    const session = await ensureTeacherSession(req.params.id, teacherId);
    const classStudentIds = await getClassStudentIds(session.classId);
    const allowed = new Set(classStudentIds);

    for (const record of body.records) {
      if (!allowed.has(record.studentId)) {
        throw new HttpError(
          400,
          'STUDENT_NOT_IN_CLASS',
          'One or more students are not in this class.'
        );
      }
    }

    const records = await prisma.$transaction(
      body.records.map((record) =>
        prisma.attendanceRecord.upsert({
          where: {
            sessionId_studentId: {
              sessionId: session.id,
              studentId: record.studentId,
            },
          },
          update: {
            status: ATTENDANCE_STATUS_MAP[record.status]!,
            note: record.note || null,
            recordedBy: teacherId,
            recordedAt: new Date(),
          },
          create: {
            sessionId: session.id,
            studentId: record.studentId,
            status: ATTENDANCE_STATUS_MAP[record.status]!,
            note: record.note || null,
            recordedBy: teacherId,
          },
        })
      )
    );

    await writeAuditLog({
      actorId: teacherId,
      action: 'attendance.record',
      entityType: 'class_session',
      entityId: session.id,
      metadata: { records: records.length },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(200).json({
      records: records.map((record) => ({
        ...record,
        status: record.status.toLowerCase(),
      })),
    });
  } catch (error) {
    next(error);
  }
});

router.get('/materials', async (req, res, next) => {
  try {
    const materials = await prisma.learningMaterial.findMany({
      where: { teacherId: req.authUser!.id },
      include: { class: true, subject: true, topic: true },
      orderBy: { createdAt: 'desc' },
    });
    res.status(200).json({ materials });
  } catch (error) {
    next(error);
  }
});

router.post('/materials', upload.single('file'), async (req, res, next) => {
  const file = req.file;
  try {
    const body = materialSchema.parse(req.body);
    const teacherId = req.authUser!.id;

    if (!file) throw new HttpError(400, 'FILE_REQUIRED', 'Select a file to upload.');
    validateFileSize(file);
    await assertTeacherAssigned(teacherId, body.classId, body.subjectId);

    const material = await prisma.learningMaterial.create({
      data: {
        teacherId,
        classId: body.classId,
        subjectId: body.subjectId,
        topicId: body.topicId || null,
        title: body.title,
        description: body.description || null,
        fileName: file.originalname.slice(0, 255),
        storageKey: file.filename,
        mimeType: file.mimetype,
        sizeBytes: file.size,
      },
      include: { class: true, subject: true, topic: true },
    });

    await notifyClassStudents({
      classId: material.classId,
      type: NotificationType.MESSAGE,
      title: 'New learning material',
      message: `${material.subject.name}: ${material.title}`,
      entityType: 'learning_material',
      entityId: material.id,
    });

    await writeAuditLog({
      actorId: teacherId,
      action: 'material.create',
      entityType: 'learning_material',
      entityId: material.id,
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(201).json({ material });
  } catch (error) {
    if (file) await removeStoredFile(file.filename);
    next(error);
  }
});

router.delete('/materials/:id', async (req, res, next) => {
  try {
    const teacherId = req.authUser!.id;
    const material = await ensureTeacherMaterial(req.params.id, teacherId);
    await prisma.learningMaterial.delete({ where: { id: material.id } });
    await removeStoredFile(material.storageKey);

    await writeAuditLog({
      actorId: teacherId,
      action: 'material.delete',
      entityType: 'learning_material',
      entityId: material.id,
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

router.get('/messages', async (req, res, next) => {
  try {
    const messages = await prisma.classMessage.findMany({
      where: { teacherId: req.authUser!.id },
      include: { class: true, subject: true },
      orderBy: { createdAt: 'desc' },
    });
    res.status(200).json({ messages });
  } catch (error) {
    next(error);
  }
});

router.post('/messages', async (req, res, next) => {
  try {
    const body = messageSchema.parse(req.body);
    const teacherId = req.authUser!.id;

    if (body.subjectId) {
      await assertTeacherAssigned(teacherId, body.classId, body.subjectId);
    } else {
      const assignment = await prisma.teacherClassAssignment.findFirst({
        where: { teacherId, classId: body.classId },
      });
      if (!assignment) {
        throw new HttpError(403, 'CLASS_NOT_ASSIGNED', 'You are not assigned to this class.');
      }
    }

    const message = await prisma.classMessage.create({
      data: {
        teacherId,
        classId: body.classId,
        subjectId: body.subjectId || null,
        title: body.title,
        body: body.body,
      },
      include: { class: true, subject: true },
    });

    await notifyClassStudents({
      classId: message.classId,
      type: NotificationType.MESSAGE,
      title: message.title,
      message: message.body.slice(0, 240),
      entityType: 'class_message',
      entityId: message.id,
    });

    res.status(201).json({ message });
  } catch (error) {
    next(error);
  }
});

router.get('/performance', async (req, res, next) => {
  try {
    const teacherId = req.authUser!.id;
    const helperAssignments = await getTeacherAssignmentList(teacherId);
    const classIds = [...new Set(helperAssignments.map((item) => item.classId))];

    const [students, assignments, sessions] = await Promise.all([
      prisma.studentProfile.findMany({
        where: { classId: { in: classIds } },
        include: {
          user: { select: { id: true, fullName: true, email: true } },
          class: true,
        },
        orderBy: { user: { fullName: 'asc' } },
      }),
      prisma.assignment.findMany({
        where: { teacherId },
        include: {
          class: true,
          subject: true,
          submissions: { include: { student: { select: { id: true, fullName: true } } } },
        },
      }),
      prisma.classSession.findMany({
        where: { teacherId },
        include: { attendance: true, class: true, subject: true },
      }),
    ]);

    const classReports = classIds.map((classId) => {
      const classAssignments = assignments.filter((assignment) => assignment.classId === classId);
      const classStudents = students.filter((student) => student.classId === classId);
      const submissions = classAssignments.flatMap((assignment) => assignment.submissions);
      const graded = submissions.filter(
        (submission) =>
          submission.status === SubmissionStatus.GRADED && submission.grade !== null
      );
      const classSessions = sessions.filter((session) => session.classId === classId);
      const attendance = classSessions.flatMap((session) => session.attendance);
      const present = attendance.filter(
        (record) => record.status === AttendanceStatus.PRESENT || record.status === AttendanceStatus.LATE
      ).length;

      return {
        classId,
        className: classStudents[0]?.class?.name ?? classAssignments[0]?.class?.name ?? classId,
        studentCount: classStudents.length,
        assignmentCount: classAssignments.length,
        submissionCount: submissions.filter((submission) =>
          ([SubmissionStatus.SUBMITTED, SubmissionStatus.LATE, SubmissionStatus.GRADED] as SubmissionStatus[]).includes(
            submission.status
          )
        ).length,
        gradedCount: graded.length,
        averageGrade:
          graded.length === 0
            ? null
            : Math.round(
                (graded.reduce((total, submission) => total + Number(submission.grade), 0) /
                  graded.length) *
                  10
              ) / 10,
        attendanceRate:
          attendance.length === 0 ? null : Math.round((present / attendance.length) * 100),
      };
    });

    const studentReports = students.map((student) => {
      const studentSubmissions = assignments
        .flatMap((assignment) =>
          assignment.submissions.map((submission) => ({ ...submission, assignment }))
        )
        .filter((submission) => submission.studentId === student.userId);
      const graded = studentSubmissions.filter(
        (submission) =>
          submission.status === SubmissionStatus.GRADED && submission.grade !== null
      );
      const attendance = sessions
        .flatMap((session) => session.attendance.map((record) => ({ ...record, session })))
        .filter((record) => record.studentId === student.userId);
      const present = attendance.filter(
        (record) => record.status === AttendanceStatus.PRESENT || record.status === AttendanceStatus.LATE
      ).length;

      return {
        studentId: student.userId,
        name: student.user.fullName,
        email: student.user.email,
        className: student.class?.name ?? null,
        submissions: studentSubmissions.length,
        graded: graded.length,
        averageGrade:
          graded.length === 0
            ? null
            : Math.round(
                (graded.reduce((total, submission) => total + Number(submission.grade), 0) /
                  graded.length) *
                  10
              ) / 10,
        attendanceRate:
          attendance.length === 0 ? null : Math.round((present / attendance.length) * 100),
      };
    });

    res.status(200).json({ classReports, studentReports });
  } catch (error) {
    next(error);
  }
});

router.get('/topics', async (req, res, next) => {
  try {
    const classId = String(req.query.classId ?? '');
    const subjectId = String(req.query.subjectId ?? '');

    if (!classId || !subjectId) {
      throw new HttpError(400, 'CLASS_AND_SUBJECT_REQUIRED', 'Select a class and subject first.');
    }

    await assertTeacherAssigned(req.authUser!.id, classId, subjectId);
    const topics = await prisma.topic.findMany({
      where: { classId, subjectId },
      orderBy: { sortOrder: 'asc' },
      select: { id: true, title: true },
    });

    res.status(200).json({ topics });
  } catch (error) {
    next(error);
  }
});

router.get('/submissions', async (req, res, next) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status.toLowerCase() : '';
    const statusMap: Record<string, SubmissionStatus> = {
      not_started: SubmissionStatus.NOT_STARTED,
      in_progress: SubmissionStatus.IN_PROGRESS,
      submitted: SubmissionStatus.SUBMITTED,
      late: SubmissionStatus.LATE,
      under_review: SubmissionStatus.UNDER_REVIEW,
      graded: SubmissionStatus.GRADED,
      returned_for_correction: SubmissionStatus.RETURNED_CORRECTION,
    };

    const submissions = await prisma.assignmentSubmission.findMany({
      where: {
        assignment: { teacherId: req.authUser!.id },
        ...(statusMap[status] ? { status: statusMap[status] } : {}),
      },
      include: {
        assignment: { include: { class: true, subject: true } },
        student: { select: { id: true, fullName: true, email: true } },
        files: true,
        feedbackLog: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: [{ submittedAt: 'desc' }, { updatedAt: 'desc' }],
      take: 100,
    });

    res.status(200).json({
      submissions: submissions.map((submission) => ({
        ...submission,
        status: submission.status.toLowerCase(),
        grade: numberOrNull(submission.grade),
        feedbackLog: submission.feedbackLog.map((entry) => ({
          ...entry,
          grade: numberOrNull(entry.grade),
          decision: entry.decision.toLowerCase(),
        })),
      })),
    });
  } catch (error) {
    next(error);
  }
});

router.get('/profile', async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.authUser!.id },
      include: {
        teacherProfile: true,
        teacherApplication: true,
        teacherAssignments: { include: { class: true, subject: true } },
      },
    });

    res.status(200).json({
      profile: {
        id: user?.id,
        name: user?.fullName,
        email: user?.email,
        phone: user?.phone,
        specialtySubject: user?.teacherProfile?.specialtySubject ?? null,
        application: user?.teacherApplication
          ? {
              ...user.teacherApplication,
              status: user.teacherApplication.status.toLowerCase(),
            }
          : null,
        assignments:
          user?.teacherAssignments.map((assignment) => ({
            classId: assignment.classId,
            className: assignment.class.name,
            subjectId: assignment.subjectId,
            subjectName: assignment.subject.name,
          })) ?? [],
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
