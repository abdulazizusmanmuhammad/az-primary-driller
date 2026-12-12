/**
 * Password hashing utilities for AZ Primary Drill.
 *
 * Uses bcryptjs for secure password hashing. Supports verification of both
 * bcrypt hashes (new accounts) and plaintext passwords (legacy demo accounts
 * created before hashing was introduced) so existing users can still log in
 * without a forced password reset.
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
 * Verify a plaintext password against a stored value.
 *
 * The stored value may be either a bcrypt hash (new accounts) or a plaintext
 * password (legacy demo accounts). Returns true if the password matches.
 *
 * @param {string} password - The plaintext password to verify.
 * @param {string} stored - The stored hash or plaintext password.
 * @returns {Promise<boolean>} True if the password matches.
 */
export async function verifyPassword(password, stored) {
  if (!stored) return false;

  // bcrypt hashes always start with '$2a$', '$2b$', or '$2y$'
  if (stored.startsWith('$2a$') || stored.startsWith('$2b$') || stored.startsWith('$2y$')) {
    return bcrypt.compare(password, stored);
  }

  // Legacy plaintext comparison for pre-hashing demo accounts
  return password === stored;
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