import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import { env } from '../config/env.js';
import { HttpError } from '../middleware/errorHandler.js';

export const ALLOWED_FILE_EXTENSIONS = [
  'pdf',
  'doc',
  'docx',
  'ppt',
  'pptx',
  'png',
  'jpg',
  'jpeg',
  'webp',
  'txt',
];

const ALLOWED_EXTENSION_SET = new Set(ALLOWED_FILE_EXTENSIONS);
const MAX_UPLOAD_BYTES = env.MAX_UPLOAD_SIZE_MB * 1024 * 1024;

export const UPLOAD_ROOT = path.isAbsolute(env.UPLOAD_DIR)
  ? env.UPLOAD_DIR
  : path.resolve(process.cwd(), env.UPLOAD_DIR);

mkdirSync(UPLOAD_ROOT, { recursive: true });

const diskStorage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, UPLOAD_ROOT);
  },
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    callback(null, `${randomUUID()}${extension}`);
  },
});

function fileFilter(
  _req: Express.Request,
  file: Express.Multer.File,
  callback: multer.FileFilterCallback
) {
  const extension = path.extname(file.originalname).slice(1).toLowerCase();

  if (!ALLOWED_EXTENSION_SET.has(extension)) {
    callback(
      new HttpError(
        400,
        'UNSUPPORTED_FILE_TYPE',
        'This file type is not supported. Upload a PDF, DOCX, PPTX, image, or text file.'
      )
    );
    return;
  }

  callback(null, true);
}

export const upload = multer({
  storage: diskStorage,
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 5,
    fields: 20,
  },
  fileFilter,
});

export function resolveStoredFile(storageKey: string) {
  if (!/^[a-f0-9-]+\.[a-z0-9]+$/i.test(storageKey)) {
    throw new HttpError(400, 'INVALID_FILE_KEY', 'The file reference is invalid.');
  }

  const resolved = path.resolve(UPLOAD_ROOT, storageKey);
  if (!resolved.startsWith(`${UPLOAD_ROOT}${path.sep}`)) {
    throw new HttpError(400, 'INVALID_FILE_KEY', 'The file reference is invalid.');
  }

  return resolved;
}

export async function removeStoredFile(storageKey: string) {
  try {
    await rm(resolveStoredFile(storageKey), { force: true });
  } catch {
    // A missing file must not prevent the associated database record from being removed.
  }
}

export function validateUploadAgainstPolicy(
  file: Express.Multer.File,
  acceptedFileTypes: string[],
  maxFileSizeMb: number
) {
  const extension = path.extname(file.originalname).slice(1).toLowerCase();
  const accepted = acceptedFileTypes.map((type) => type.toLowerCase().replace(/^\./, ''));

  if (!accepted.includes(extension)) {
    throw new HttpError(
      400,
      'FILE_TYPE_NOT_ALLOWED',
      `This assignment accepts: ${accepted.join(', ').toUpperCase()}.`
    );
  }

  if (file.size > Math.min(maxFileSizeMb, env.MAX_UPLOAD_SIZE_MB) * 1024 * 1024) {
    throw new HttpError(
      400,
      'FILE_TOO_LARGE',
      `Each file must be ${Math.min(maxFileSizeMb, env.MAX_UPLOAD_SIZE_MB)} MB or smaller.`
    );
  }
}

export function validateFileSize(file: Express.Multer.File) {
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new HttpError(
      400,
      'FILE_TOO_LARGE',
      `Each file must be ${env.MAX_UPLOAD_SIZE_MB} MB or smaller.`
    );
  }
}
