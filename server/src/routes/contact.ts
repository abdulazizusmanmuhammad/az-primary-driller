import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../db/prisma.js';

const router = Router();

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many enquiries submitted. Please try again later.',
    },
  },
});

const CONTACT_ROLES = [
  'Parent / Guardian',
  'Primary School Teacher',
  'School Administrator',
  'Curriculum Contributor',
] as const;

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z
    .string()
    .trim()
    .email()
    .max(254)
    .transform((value) => value.toLowerCase()),
  role: z.enum(CONTACT_ROLES),
  subject: z.string().trim().min(2).max(160).optional(),
  message: z.string().trim().min(10).max(4000),
});

router.post('/', contactLimiter, async (req, res, next) => {
  try {
    const { name, email, role, subject, message } = contactSchema.parse(req.body);

    const enquiry = await prisma.contactEnquiry.create({
      data: {
        name,
        email,
        subject: subject ?? role,
        message,
      },
      select: { id: true, createdAt: true },
    });

    res.status(201).json({
      message: 'Thank you. Your message has been received.',
      enquiry,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
