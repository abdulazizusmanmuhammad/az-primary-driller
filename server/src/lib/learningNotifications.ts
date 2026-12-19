import { NotificationType, SessionStatus, SessionType } from '@prisma/client';
import { prisma } from '../db/prisma.js';
import { notifyClassStudentsDeduped } from './access.js';
import { getAcademicContext, getTopicAvailability } from './learning.js';

function formatLagosTime(date: Date) {
  return date.toLocaleString('en-NG', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Africa/Lagos',
  });
}

export async function notifyTopicRelease(topicId: string, now = new Date()) {
  const topic = await prisma.topic.findUnique({
    where: { id: topicId },
    include: { subject: { select: { name: true } } },
  });
  if (!topic || !topic.isPublished || topic.releaseNotifiedAt) return 0;

  const context = await getAcademicContext(now);
  const availability = getTopicAvailability(topic, context.currentWeek, now);
  if (!availability.available) return 0;

  const claimed = await prisma.topic.updateMany({
    where: { id: topic.id, releaseNotifiedAt: null },
    data: { releaseNotifiedAt: now },
  });
  if (claimed.count === 0) return 0;

  return notifyClassStudentsDeduped({
    classId: topic.classId,
    type: NotificationType.TOPIC,
    title: `New topic: ${topic.title}`,
    message: `${topic.subject.name}: ${topic.title} is now available${topic.weekNumber ? ` in Week ${topic.weekNumber}` : ''}.`,
    entityType: 'topic',
    entityId: topic.id,
  });
}

export async function ensureStudentLearningNotifications(
  user: { id: string; role: string; classId: string | null },
  now = new Date()
) {
  if (user.role !== 'STUDENT' || !user.classId) return;

  const context = await getAcademicContext(now);
  const pendingTopics = await prisma.topic.findMany({
    where: {
      classId: user.classId,
      isPublished: true,
      releaseNotifiedAt: null,
    },
    select: { id: true, title: true, weekNumber: true, releaseDate: true, isPublished: true },
    orderBy: { createdAt: 'asc' },
    take: 50,
  });

  for (const topic of pendingTopics) {
    const availability = getTopicAvailability(topic, context.currentWeek, now);
    if (!availability.available) continue;
    await notifyTopicRelease(topic.id, now);
  }

  const upcomingSessions = await prisma.classSession.findMany({
    where: {
      classId: user.classId,
      type: SessionType.ONLINE,
      status: SessionStatus.SCHEDULED,
      startsAt: { gte: now, lte: new Date(now.getTime() + 30 * 60 * 1000) },
      endsAt: { gt: now },
    },
    include: { subject: { select: { name: true } } },
    orderBy: { startsAt: 'asc' },
    take: 5,
  });

  for (const session of upcomingSessions) {
    const existing = await prisma.notification.findFirst({
      where: {
        userId: user.id,
        type: NotificationType.LIVE_CLASS,
        entityType: 'class_session_soon',
        entityId: session.id,
      },
      select: { id: true },
    });
    if (existing) continue;

    await prisma.notification.create({
      data: {
        userId: user.id,
        type: NotificationType.LIVE_CLASS,
        title: `Live class starting soon: ${session.title}`,
        message: `${session.subject.name} starts at ${formatLagosTime(session.startsAt)}. Open Live Classes to join when the window opens.`,
        entityType: 'class_session_soon',
        entityId: session.id,
      },
    });
  }
}
