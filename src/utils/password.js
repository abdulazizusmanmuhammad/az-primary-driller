/**
 * Password hashing utilities for AZ Primary Drill.
 *
 * Uses bcryptjs for secure password hashing. Only bcrypt hashes are supported;
 * legacy plaintext password comparison has been removed for security.
 *
 * @module src/utils/password
 */

import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;

/**
 * Hash a plaintext password using bcrypt.
 *
 * @param {string} password - The plaintext password to hash.
 * @returns {Promise<string>} A bcrypt hash string (e.g. `$2a$10$...`).
 */
export async function hashPassword(password) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * Verify a plaintext password against a stored bcrypt hash.
 *
 * @param {string} password - The plaintext password to verify.
 * @param {string} stored - The stored bcrypt hash.
 * @returns {Promise<boolean>} True if the password matches.
 */
export async function verifyPassword(password, stored) {
  if (!stored) return false;

  // Only bcrypt hashes are accepted; no plaintext fallback
  if (stored.startsWith('$2a$') || stored.startsWith('$2b$') || stored.startsWith('$2y$')) {
    return bcrypt.compare(password, stored);
  }

  return false;
}

/**
 * Check whether a stored password value is already a bcrypt hash.
 *
 * @param {string} stored - The stored password value.
 * @returns {boolean} True if the value is a bcrypt hash.
 */
export function isHashed(stored) {
  return Boolean(stored) && (stored.startsWith('$2a$') || stored.startsWith('$2b$') || stored.startsWith('$2y$'));
}