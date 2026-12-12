import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const BASE = 'http://localhost:5173/az-primary-driller';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({ headless: true, executablePath: CHROME });

async function seedAndLogin(page) {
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
      id: 'exam-e2e-responsive',
      title: 'Responsive Maths Check',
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
      { id: 'eq-r-1', examinationId: 'exam-e2e-responsive', questionId: 'q-math-p1-001', order: 0, marks: 1 },
      { id: 'eq-r-2', examinationId: 'exam-e2e-responsive', questionId: 'q-math-p1-002', order: 1, marks: 1 },
    ]));
    const users = JSON.parse(localStorage.getItem('azpd_users') || '[]');
    const idx = users.findIndex((u) => u.email === 'student@azprimary.demo');
    users[idx] = { ...users[idx], classId: 'primary-1', className: 'Primary 1' };
    localStorage.setItem('azpd_users', JSON.stringify(users));
    const session = JSON.parse(localStorage.getItem('azpd_session'));
    localStorage.setItem('azpd_session', JSON.stringify(session));
  });
  await page.reload({ waitUntil: 'load' });
}

async function assertNoOverflow(page, label) {
  const metrics = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
    viewport: window.innerWidth,
  }));
  assert(metrics.doc <= metrics.viewport + 1 && metrics.body <= metrics.viewport + 1,
    `${label} overflows horizontally: ${JSON.stringify(metrics)}`);
}

for (const vp of [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1280, height: 900 },
]) {
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  try {
    await seedAndLogin(page);
    for (const [path, label] of [
      ['/student', 'dashboard'],
      ['/student/exams', 'my exams'],
      ['/student/history', 'history'],
      ['/student/profile', 'profile'],
    ]) {
      await page.goto(`${BASE}${path}`, { waitUntil: 'load' });
      await assertNoOverflow(page, `${vp.name} ${label}`);
    }

    await page.goto(`${BASE}/student/exams`, { waitUntil: 'load' });
    const card = page.locator('.ui-card').filter({ hasText: 'Responsive Maths Check' }).first();
    await card.waitFor({ timeout: 10000 });
    await card.getByRole('link', { name: /Start Exam/ }).click();
    await page.getByRole('button', { name: /Start Examination/ }).click();
    await page.getByText(/Question 1 of 2/).waitFor({ timeout: 10000 });
    await assertNoOverflow(page, `${vp.name} exam question`);
    await page.locator('.quiz-option').first().click();
    await page.getByRole('button', { name: /^Next$/ }).click();
    await page.getByText(/Question 2 of 2/).waitFor({ timeout: 10000 });
    await assertNoOverflow(page, `${vp.name} exam question 2`);
    await page.screenshot({ path: `/tmp/azpd-${vp.name}-exam.png`, fullPage: true });
    assert.equal(errors.length, 0, `${vp.name} page errors: ${errors.join('; ')}`);
    console.log(`PASS ${vp.name} (${vp.width}x${vp.height}) layouts have no horizontal overflow and exam is usable`);
  } catch (err) {
    console.error(`FAIL ${vp.name}:`, err.message);
    await page.screenshot({ path: `/tmp/azpd-${vp.name}-failure.png`, fullPage: true }).catch(() => {});
    process.exitCode = 1;
  } finally {
    await context.close();
  }
}

await browser.close();
