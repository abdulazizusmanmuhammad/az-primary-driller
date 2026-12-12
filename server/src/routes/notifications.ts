import { Router } from 'express';
import { prisma } from '../db/prisma.js';
import { requireAuth, requireCsrf } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';

const router = Router();

router.use(requireAuth, requireCsrf);

router.get('/', async (req, res, next) => {
  try {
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
    const result = await prisma.notification.updateMany({
      where: { id: req.params.id, userId: req.authUser!.id },
      data: { readAt: new Date() },
    });

    if (result.count === 0) {
      throw new HttpError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found.');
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
