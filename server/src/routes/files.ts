import type { Response } from 'express';
import { Router } from 'express';
import { prisma } from '../db/prisma.js';
import { resolveStoredFile } from '../lib/storage.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';

const router = Router();

router.use(requireAuth);

function noStore(res: Response) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
}

router.get('/assignment-attachment/:id', async (req, res, next) => {
  try {
    const attachment = await prisma.assignmentAttachment.findUnique({
      where: { id: req.params.id },
      include: { assignment: true },
    });

    if (!attachment) {
      throw new HttpError(404, 'FILE_NOT_FOUND', 'File not found.');
    }

    const user = req.authUser!;
    const isOwner = attachment.assignment.teacherId === user.id;
    const isClassStudent = user.role === 'STUDENT' && user.classId === attachment.assignment.classId;
    const isAdmin = user.role === 'ADMIN';

    if (!isOwner && !isClassStudent && !isAdmin) {
      throw new HttpError(403, 'FILE_FORBIDDEN', 'You do not have access to this file.');
    }

    noStore(res);
    res.download(resolveStoredFile(attachment.storageKey), attachment.fileName);
  } catch (error) {
    next(error);
  }
});

router.get('/submission/:id', async (req, res, next) => {
  try {
    const file = await prisma.submissionFile.findUnique({
      where: { id: req.params.id },
      include: {
        submission: {
          include: { assignment: true },
        },
      },
    });

    if (!file) {
      throw new HttpError(404, 'FILE_NOT_FOUND', 'File not found.');
    }

    const user = req.authUser!;
    const isTeacher = file.submission.assignment.teacherId === user.id;
    const isStudent = file.submission.studentId === user.id;
    const isAdmin = user.role === 'ADMIN';

    if (!isTeacher && !isStudent && !isAdmin) {
      throw new HttpError(403, 'FILE_FORBIDDEN', 'You do not have access to this file.');
    }

    noStore(res);
    res.download(resolveStoredFile(file.storageKey), file.fileName);
  } catch (error) {
    next(error);
  }
});

router.get('/material/:id', async (req, res, next) => {
  try {
    const material = await prisma.learningMaterial.findUnique({
      where: { id: req.params.id },
    });

    if (!material) {
      throw new HttpError(404, 'FILE_NOT_FOUND', 'File not found.');
    }

    const user = req.authUser!;
    const isOwner = material.teacherId === user.id;
    const isClassStudent = user.role === 'STUDENT' && user.classId === material.classId;
    const isAdmin = user.role === 'ADMIN';

    if (!isOwner && !isClassStudent && !isAdmin) {
      throw new HttpError(403, 'FILE_FORBIDDEN', 'You do not have access to this file.');
    }

    noStore(res);
    res.download(resolveStoredFile(material.storageKey), material.fileName);
  } catch (error) {
    next(error);
  }
});

export default router;
