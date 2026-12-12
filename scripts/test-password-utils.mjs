import { hashPassword, verifyPassword, isHashed } from '../src/utils/password.js';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  PASS: ${message}`);
    passed++;
  } else {
    console.error(`  FAIL: ${message}`);
    failed++;
  }
}

async function runTests() {
  console.log('Password Utility Tests\n======================');

  // Test 1: hashPassword produces a bcrypt hash
  const hash = await hashPassword('TestPassword123!');
  assert(hash.startsWith('$2a$') || hash.startsWith('$2b$') || hash.startsWith('$2y$'), 'hashPassword produces a bcrypt hash');
  assert(isHashed(hash), 'isHashed returns true for bcrypt hash');

  // Test 2: verifyPassword with correct password against bcrypt hash
  const valid = await verifyPassword('TestPassword123!', hash);
  assert(valid === true, 'verifyPassword returns true for correct password');

  // Test 3: verifyPassword with wrong password
  const invalid = await verifyPassword('WrongPassword!', hash);
  assert(invalid === false, 'verifyPassword returns false for wrong password');

  // Test 4: verifyPassword with legacy plaintext (demo accounts)
  const legacyValid = await verifyPassword('demo123', 'demo123');
  assert(legacyValid === true, 'verifyPassword returns true for legacy plaintext match');

  // Test 5: verifyPassword with wrong legacy plaintext
  const legacyInvalid = await verifyPassword('wrong', 'demo123');
  assert(legacyInvalid === false, 'verifyPassword returns false for legacy plaintext mismatch');

  // Test 6: isHashed returns false for plaintext
  assert(isHashed('demo123') === false, 'isHashed returns false for plaintext');

  // Test 7: verifyPassword with empty/null stored value
  const nullStored = await verifyPassword('password', null);
  assert(nullStored === false, 'verifyPassword returns false for null stored');

  const emptyStored = await verifyPassword('password', '');
  assert(emptyStored === false, 'verifyPassword returns false for empty stored');

  console.log(`\nResults: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch((err) => {
  console.error('Test suite error:', err.message);
  process.exit(1);
});