import type { NotificationType, Prisma } from '@prisma/client';
import { prisma } from '../db/prisma.js';
import { HttpError } from '../middleware/errorHandler.js';

export async function assertTeacherAssigned(teacherId: string, classId: string, subjectId: string) {
  const assignment = await prisma.teacherClassAssignment.findUnique({
    where: {
      teacherId_classId_subjectId: { teacherId, classId, subjectId },
    },
  });

  if (!assignment) {
    throw new HttpError(
      403,
      'CLASS_NOT_ASSIGNED',
      'You are not assigned to teach this class and subject.'
    );
  }
}

export async function getStudentClassId(studentId: string) {
  const profile = await prisma.studentProfile.findUnique({
    where: { userId: studentId },
    select: { classId: true },
  });

  if (!profile?.classId) {
    throw new HttpError(403, 'STUDENT_CLASS_REQUIRED', 'Your student class has not been set.');
  }

  return profile.classId;
}

export async function getClassStudentIds(classId: string) {
  const profiles = await prisma.studentProfile.findMany({
    where: { classId },
    select: { userId: true },
  });

  return profiles.map((profile) => profile.userId);
}

export async function notifyClassStudents({
  classId,
  type,
  title,
  message,
  entityType,
  entityId,
}: {
  classId: string;
  type: NotificationType;
  title: string;
  message: string;
  entityType?: string;
  entityId?: string;
}) {
  const studentIds = await getClassStudentIds(classId);

  if (studentIds.length === 0) return;

  await prisma.notification.createMany({
    data: studentIds.map((userId) => ({
      userId,
      type,
      title,
      message,
      entityType,
      entityId,
    })),
  });
}

export async function notifyClassStudentsDeduped({
  classId,
  type,
  title,
  message,
  entityType,
  entityId,
}: {
  classId: string;
  type: NotificationType;
  title: string;
  message: string;
  entityType?: string;
  entityId?: string;
}) {
  const studentIds = await getClassStudentIds(classId);
  if (studentIds.length === 0) return 0;

  const existing = await prisma.notification.findMany({
    where: {
      userId: { in: studentIds },
      type,
      title,
      ...(entityType === undefined ? {} : { entityType }),
      ...(entityId === undefined ? {} : { entityId }),
    },
    select: { userId: true },
  });
  const notified = new Set(existing.map((item) => item.userId));
  const pending = studentIds.filter((studentId) => !notified.has(studentId));
  if (pending.length === 0) return 0;

  await prisma.notification.createMany({
    data: pending.map((userId) => ({
      userId,
      type,
      title,
      message,
      entityType,
      entityId,
    })),
  });
  return pending.length;
}

export async function notifyUser({
  userId,
  type,
  title,
  message,
  entityType,
  entityId,
}: {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  entityType?: string;
  entityId?: string;
}) {
  await prisma.notification.create({
    data: { userId, type, title, message, entityType, entityId },
  });
}

export async function writeAuditLog({
  actorId,
  action,
  entityType,
  entityId,
  metadata,
  ip,
  userAgent,
}: {
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Prisma.InputJsonValue;
  ip?: string;
  userAgent?: string;
}) {
  await prisma.auditLog.create({
    data: {
      actorId,
      action,
      entityType,
      entityId,
      metadata,
      ip,
      userAgent: userAgent?.slice(0, 500),
    },
  });
}
