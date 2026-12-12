import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { STORAGE_KEYS } from '../src/utils/storage.js';

const DEFAULT_INPUT = 'migration-data/localstorage-export.json';

const ARRAY_KEYS = [
  'USERS',
  'CLASSES',
  'SUBJECTS',
  'TOPICS',
  'CONTACT_ENQUIRIES',
  'TEACHER_APPLICATIONS',
  'QUESTIONS',
  'EXAMINATIONS',
  'EXAM_QUESTIONS',
];

const OBJECT_KEYS = [
  'STUDENT_PROGRESS',
  'STUDENT_ATTEMPTS',
  'STUDENT_ANSWERS',
];

const inputPath = resolve(process.argv[2] ?? DEFAULT_INPUT);
const payload = JSON.parse(await readFile(inputPath, 'utf8'));
const exportedData = payload.data ?? payload;

if (!exportedData || typeof exportedData !== 'object') {
  throw new Error(`No exported localStorage data found in ${inputPath}`);
}

const errors = [];
const counts = {};

for (const key of ARRAY_KEYS) {
  const value = exportedData[key];
  const expectedName = STORAGE_KEYS[key];

  if (value === undefined) {
    counts[key] = 0;
    continue;
  }

  if (!Array.isArray(value)) {
    errors.push(`${key} (${expectedName}) must be an array.`);
    continue;
  }

  counts[key] = value.length;
}

for (const key of OBJECT_KEYS) {
  const value = exportedData[key];
  const expectedName = STORAGE_KEYS[key];

  if (value === undefined) {
    counts[key] = 0;
    continue;
  }

  if (value === null || Array.isArray(value) || typeof value !== 'object') {
    errors.push(`${key} (${expectedName}) must be an object.`);
    continue;
  }

  counts[key] = Object.keys(value).length;
}

if (exportedData.SESSION !== undefined) {
  const session = exportedData.SESSION;
  if (session !== null && (Array.isArray(session) || typeof session !== 'object')) {
    errors.push('SESSION (azpd_session) must be an object or null.');
  }
}

console.log(`Checked ${inputPath}`);
for (const key of Object.keys(STORAGE_KEYS)) {
  if (counts[key] !== undefined) {
    console.log(`  ${key}: ${counts[key]}`);
  }
}

if (errors.length) {
  console.error('\nValidation failed:');
  for (const error of errors) console.error(`  - ${error}`);
  process.exitCode = 1;
} else {
  console.log('\nShape validation passed. Database import is intentionally not implemented yet.');
}
