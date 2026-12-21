import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { pinoHttp } from 'pino-http';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { errorHandler, HttpError } from './middleware/errorHandler.js';
import adminRouter from './routes/admin.js';
import adminLearningRouter from './routes/adminLearning.js';
import classesRouter from './routes/classes.js';
import contactRouter from './routes/contact.js';
import examinationsRouter from './routes/examinations.js';
import authRouter from './routes/auth.js';
import filesRouter from './routes/files.js';
import { createLearningRouter } from './routes/learning.js';
import notificationsRouter from './routes/notifications.js';
import parentRouter from './routes/parent.js';
import questionsRouter from './routes/questions.js';
import studentRouter from './routes/student.js';
import studentLearningRouter from './routes/studentLearning.js';
import subjectsRouter from './routes/subjects.js';
import teacherRouter from './routes/teacher.js';
import topicsRouter from './routes/topics.js';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

// ── General API rate limiter ───────────────────────────────────────────
const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 120, // 120 requests per minute per IP
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.method === 'OPTIONS',
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many requests. Please slow down.',
    },
  },
});

app.use(
  pinoHttp({
    logger,
    autoLogging: {
      ignore: (req) => req.url === '/api/health',
    },
  })
);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'same-site' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
      },
    },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    hsts: env.isProduction
      ? { maxAge: 31536000, includeSubDomains: true, preload: true }
      : false,
    xContentTypeOptions: true,
    xFrameOptions: { action: 'deny' },
    xXssProtection: true,
  })
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(
        new HttpError(
          403,
          'ORIGIN_NOT_ALLOWED',
          'This origin is not allowed to access the API.'
        )
      );
    },
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
    maxAge: 600,
  })
);

app.get('/api/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'az-primary-drill-api',
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
  });
});

app.use('/api', apiLimiter);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use(cookieParser());

app.use('/api/auth', authRouter);
app.use('/api/contact', contactRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/parent', parentRouter);
app.use('/api/teacher/learning', createLearningRouter('teacher'));
app.use('/api/teacher', teacherRouter);
app.use('/api/student', studentLearningRouter);
app.use('/api/student', studentRouter);
app.use('/api/admin/learning', createLearningRouter('admin'));
app.use('/api/admin', adminLearningRouter);
app.use('/api/admin', adminRouter);
app.use('/api/classes', classesRouter);
app.use('/api/subjects', subjectsRouter);
app.use('/api/topics', topicsRouter);
app.use('/api/questions', questionsRouter);
app.use('/api/examinations', examinationsRouter);
app.use('/api/files', filesRouter);

app.use('/api', (_req, res) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'API route not found.',
    },
  });
});

app.use(errorHandler);

export { app };
