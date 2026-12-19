import { Router } from 'express';
import { prisma } from '../db/prisma.js';
import { requireAuth, requireCsrf } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import { ensureStudentLearningNotifications } from '../lib/learningNotifications.js';

const router = Router();

router.use(requireAuth, requireCsrf);

router.get('/', async (req, res, next) => {
  try {
    await ensureStudentLearningNotifications(req.authUser!);
    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId: req.authUser!.id },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.notification.count({
        where: { userId: req.authUser!.id, readAt: null },
      }),
    ]);

    res.status(200).json({ notifications, unreadCount });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id/read', async (req, res, next) => {
  try {
    const userId = req.authUser!.id;
    const notification = await prisma.notification.findFirst({
      where: { id: req.params.id, userId },
    });

    if (!notification) {
      throw new HttpError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found.');
    }

    const now = new Date();
    await prisma.notification.update({
      where: { id: notification.id },
      data: { readAt: notification.readAt ?? now },
    });

    if (notification.entityType === 'teacher_note' && notification.entityId) {
      await prisma.teacherNoteRecipient.updateMany({
        where: { noteId: notification.entityId, studentId: userId, readAt: null },
        data: { readAt: now },
      });
    }

    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

router.post('/read-all', async (req, res, next) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.authUser!.id, readAt: null },
      data: { readAt: new Date() },
    });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;
