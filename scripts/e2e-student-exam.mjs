import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const BASE = 'http://localhost:5173/az-primary-driller';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const examTitle = `E2E Primary 1 Mathematics ${Date.now()}`;

const browser = await chromium.launch({ headless: true, executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on('console', (msg) => { if (msg.type() === 'error') errors.push(`console: ${msg.text()}`); });
page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));

const storage = () => page.evaluate(() => ({
  exams: JSON.parse(localStorage.getItem('azpd_examinations') || '[]'),
  examQuestions: JSON.parse(localStorage.getItem('azpd_exam_questions') || '[]'),
  attempts: JSON.parse(localStorage.getItem('azpd_student_attempts') || '{}'),
  answers: JSON.parse(localStorage.getItem('azpd_student_answers') || '{}'),
  progress: JSON.parse(localStorage.getItem('azpd_student_progress') || '{}'),
  session: JSON.parse(localStorage.getItem('azpd_session') || 'null'),
  users: JSON.parse(localStorage.getItem('azpd_users') || '[]'),
}));

async function loginAdmin() {
  await page.goto(`${BASE}/admin/login`, { waitUntil: 'load' });
  await page.fill('#al-email', 'admin@azprimary.demo');
  await page.fill('#al-password', 'demo123');
  await page.getByRole('button', { name: /Sign In to Console/ }).click();
  await page.waitForURL(/\/admin$/, { timeout: 10000 });
}

async function createAndPublishExam() {
  await page.goto(`${BASE}/admin/examinations/new`, { waitUntil: 'load' });
  await page.fill('#exam-title', examTitle);
  await page.selectOption('#exam-class', 'primary-1');
  await page.selectOption('#exam-subject', 'mathematics');
  await page.fill('#exam-duration', '1');
  await page.fill('#exam-passing', '2');
  await page.getByRole('button', { name: /^Select All$/ }).click();
  await page.getByRole('button', { name: /^Create Examination$/ }).click();
  await page.waitForURL(/\/admin\/examinations$/, { timeout: 10000 });
  const row = page.locator('tr').filter({ hasText: examTitle }).first();
  await row.waitFor({ timeout: 10000 });
  await row.getByRole('button', { name: /^Publish$/ }).click();
  await row.getByText('Published').waitFor({ timeout: 10000 });
}

try {
  await page.goto(`${BASE}/`, { waitUntil: 'load' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'load' });

  await loginAdmin();
  await createAndPublishExam();
  let data = await storage();
  const exam = data.exams.find((e) => e.title === examTitle);
  assert(exam, 'Exam was not saved');
  assert.equal(exam.isPublished, true);
  assert.equal(exam.questionCount, 2);
  assert.equal(data.examQuestions.filter((eq) => eq.examinationId === exam.id).length, 2);
  console.log('PASS admin created and published a 2-question exam');

  await page.getByRole('button', { name: /Sign Out/ }).click();
  await page.goto(`${BASE}/student/login`, { waitUntil: 'load' });
  await page.fill('#sl-email', 'student@azprimary.demo');
  await page.fill('#sl-password', 'demo123');
  await page.getByRole('button', { name: /Sign In to Learn/ }).click();
  await page.waitForURL(/\/student$/, { timeout: 10000 });
  console.log('PASS student login');

  await page.goto(`${BASE}/student/profile`, { waitUntil: 'load' });
  await page.selectOption('#student-class', 'primary-1');
  await page.getByRole('button', { name: /Save Profile Changes/ }).click();
  await page.getByText(/Profile Updated/).waitFor({ timeout: 10000 });
  data = await storage();
  assert.equal(data.users.find((u) => u.email === 'student@azprimary.demo').classId, 'primary-1');
  console.log('PASS student profile class change persisted');

  await page.goto(`${BASE}/student/exams`, { waitUntil: 'load' });
  const examCard = page.locator('.ui-card').filter({ hasText: examTitle }).first();
  await examCard.waitFor({ timeout: 10000 });
  await examCard.getByRole('link', { name: /Start Exam/ }).click();
  await page.getByRole('heading', { name: examTitle }).waitFor({ timeout: 10000 });
  await page.getByText('2', { exact: true }).first().waitFor();
  console.log('PASS My Exams lists published class exam and opens instructions');

  await page.getByRole('button', { name: /Start Examination/ }).click();
  await page.getByText(/Question 1 of 2/).waitFor({ timeout: 10000 });
  const timerBefore = (await page.getByRole('timer').innerText()).trim();
  await page.waitForTimeout(2200);
  const timerAfter = (await page.getByRole('timer').innerText()).trim();
  assert.notEqual(timerBefore, timerAfter, 'Timer did not change');
  console.log(`PASS exam timer counts down (${timerBefore} -> ${timerAfter})`);

  await page.locator('.quiz-option').filter({ hasText: '6' }).first().click();
  await page.getByRole('button', { name: /^Next$/ }).click();
  await page.getByText(/Question 2 of 2/).waitFor({ timeout: 10000 });
  await page.getByRole('button', { name: /^Previous$/ }).click();
  await page.getByText(/Question 1 of 2/).waitFor({ timeout: 10000 });
  await page.getByRole('button', { name: /^Next$/ }).click();
  console.log('PASS previous/next question navigation works');

  await page.locator('.quiz-option').filter({ hasText: '5' }).first().click();
  await page.getByRole('button', { name: /Submit Examination/ }).click();
  await page.getByRole('heading', { name: /Submit your examination/ }).waitFor({ timeout: 10000 });
  await page.getByRole('button', { name: /Yes, Submit Now/ }).click();
  await page.waitForURL(/\/student\/results\/attempt-/, { timeout: 10000 });
  await page.getByText('100%').first().waitFor({ timeout: 10000 });
  console.log('PASS exam submitted and 100% score displayed');

  data = await storage();
  const attempts = data.attempts['demo-student-1'] || [];
  const attempt = attempts.find((a) => a.examId === exam.id);
  assert(attempt, 'Attempt was not saved');
  assert.equal(attempt.scorePercent, 100);
  assert.equal(attempt.correctCount, 2);
  assert.equal(attempt.passed, true);
  assert.equal(attempt.mode, 'exam');
  assert.equal((data.answers[attempt.id] || []).length, 2);
  const activities = data.progress['demo-student-1']?.recentActivities || [];
  const matching = activities.filter((activity) => activity.id === attempt.id);
  assert.equal(matching.length, 1, 'Attempt activity should be recorded exactly once');
  console.log('PASS score and answers persisted to localStorage, and progress activity is not duplicated');

  await page.goto(`${BASE}/student`, { waitUntil: 'load' });
  const dashCard = page.locator('.ui-card').filter({ hasText: examTitle }).first();
  await dashCard.waitFor({ timeout: 10000 });
  await dashCard.getByText(/Best score: 100%/).waitFor({ timeout: 10000 });
  await dashCard.getByRole('link', { name: /View Result/ }).waitFor({ timeout: 10000 });
  console.log('PASS dashboard shows completed exam with best score and result link');

  await page.goto(`${BASE}/student/history`, { waitUntil: 'load' });
  await page.getByText(examTitle).first().waitFor({ timeout: 10000 });
  console.log('PASS result is accessible later in exam history');

  if (errors.length) console.log('BROWSER ERRORS:', errors);
  else console.log('PASS no browser console/page errors');
} catch (err) {
  console.error('TEST FAILED:', err.message);
  console.error('URL:', page.url());
  await page.screenshot({ path: '/tmp/azpd-student-failure.png', fullPage: true });
  if (errors.length) console.error('BROWSER ERRORS:', errors);
  process.exitCode = 1;
} finally {
  await browser.close();
}
