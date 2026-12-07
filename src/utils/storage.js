/**
 * Safe browser LocalStorage wrapper and centralized storage keys for AZ Primary Drill.
 */

export const STORAGE_KEYS = {
  USERS: 'azpd_users',
  SESSION: 'azpd_session',
  STUDENT_PROGRESS: 'azpd_student_progress',
  CLASSES: 'azpd_classes',
  SUBJECTS: 'azpd_subjects',
  TOPICS: 'azpd_topics',
  CONTACT_ENQUIRIES: 'az_primary_drill_contact_enquiries',
  TEACHER_APPLICATIONS: 'azpd_teacher_applications',
};

export function readStorage(key, fallback = null) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeStorage(key) {
  try {
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
