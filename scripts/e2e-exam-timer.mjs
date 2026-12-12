import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const BASE = 'http://localhost:5173/az-primary-driller';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({ headless: true, executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

try {
  await page.goto(`${BASE}/`, { waitUntil: 'load' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'load' });
  await page.goto(`${BASE}/student/login`, { waitUntil: 'load' });
  await page.fill('#sl-email', 'student@azprimary.demo');
  await page.fill('#sl-password', 'demo123');
  await page.getByRole('button', { name: /Sign In to Learn/ }).click();
  await page.waitForURL(/\/student$/, { timeout: 10000 });

  await page.evaluate(() => {
    localStorage.setItem('azpd_examinations', JSON.stringify([{
      id: 'exam-e2e-timer',
      title: 'Timer Auto Submit Check',
      classId: 'primary-1',
      subjectId: 'mathematics',
      topicIds: [],
      durationMinutes: 1,
      totalMarks: 2,
      questionCount: 2,
      passingMarks: 1,
      isPublished: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }]));
    localStorage.setItem('azpd_exam_questions', JSON.stringify([
      { id: 'eq-t-1', examinationId: 'exam-e2e-timer', questionId: 'q-math-p1-001', order: 0, marks: 1 },
      { id: 'eq-t-2', examinationId: 'exam-e2e-timer', questionId: 'q-math-p1-002', order: 1, marks: 1 },
    ]));
    const users = JSON.parse(localStorage.getItem('azpd_users') || '[]');
    const idx = users.findIndex((u) => u.email === 'student@azprimary.demo');
    users[idx] = { ...users[idx], classId: 'primary-1', className: 'Primary 1' };
    localStorage.setItem('azpd_users', JSON.stringify(users));
  });

  await page.goto(`${BASE}/student/exam/exam-e2e-timer`, { waitUntil: 'load' });
  await page.getByRole('button', { name: /Start Examination/ }).click();
  await page.getByText(/Question 1 of 2/).waitFor({ timeout: 10000 });
  await page.locator('.quiz-option').filter({ hasText: '6' }).first().click();
  const started = Date.now();
  await page.waitForURL(/\/student\/results\/attempt-/, { timeout: 75000 });
  const elapsed = Math.round((Date.now() - started) / 1000);
  assert(elapsed >= 58 && elapsed <= 70, `Auto-submit happened after ${elapsed}s`);
  await page.getByText(/Examination Not Passed|Examination Passed/).waitFor({ timeout: 10000 });
  const attempts = await page.evaluate(() => JSON.parse(localStorage.getItem('azpd_student_attempts') || '{}'));
  const attempt = (attempts['demo-student-1'] || []).find((a) => a.examId === 'exam-e2e-timer');
  assert(attempt, 'Auto-submitted attempt not saved');
  assert.equal(attempt.totalQuestions, 2);
  console.log(`PASS timer auto-submitted after ${elapsed}s and saved the result`);
} catch (err) {
  console.error('TEST FAILED:', err.message);
  console.error('URL:', page.url());
  process.exitCode = 1;
} finally {
  await browser.close();
}
