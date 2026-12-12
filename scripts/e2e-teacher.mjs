import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const BASE = 'http://localhost:5173/az-primary-driller';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const stamp = Date.now();
const teacher1 = { name: 'Test Teacher One', email: `teacher.one.${stamp}@example.com`, password: 'teacher123' };
const teacher2 = { name: 'Test Teacher Two', email: `teacher.two.${stamp}@example.com`, password: 'teacher123' };

const browser = await chromium.launch({ headless: true, executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on('console', (msg) => { if (msg.type() === 'error') errors.push(`console: ${msg.text()}`); });
page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
page.on('response', (res) => { if (res.status() >= 400) errors.push(`http ${res.status()}: ${res.url()}`); });

async function submitApplication(t) {
  await page.goto(`${BASE}/teacher/register`, { waitUntil: 'load' });
  await page.fill('#tr-name', t.name);
  await page.fill('#tr-phone', '08012345678');
  await page.fill('#tr-email', t.email);
  await page.fill('#tr-school', 'E2E Test Primary School');
  await page.selectOption('#tr-experience', { label: '1–3 years' });
  await page.getByRole('button', { name: /^Mathematics$/ }).click();
  await page.getByRole('button', { name: /^Primary 4/ }).click();
  await page.fill('#tr-password', t.password);
  await page.fill('#tr-confirm-password', t.password);
  await page.getByRole('button', { name: /Submit Teacher Application/ }).click();
  await page.getByRole('heading', { name: /Thank You/ }).waitFor({ timeout: 10000 });
}

async function loginAdmin() {
  await page.goto(`${BASE}/admin/login`, { waitUntil: 'load' });
  await page.fill('#al-email', 'admin@azprimary.demo');
  await page.fill('#al-password', 'demo123');
  await page.getByRole('button', { name: /Sign In to Console/ }).click();
  await page.waitForURL(/\/admin$/, { timeout: 10000 });
}

async function decideApplication(email, action, note) {
  await page.goto(`${BASE}/admin/teachers`, { waitUntil: 'load' });
  const card = page.locator('.ui-card').filter({ hasText: email }).first();
  await card.waitFor({ timeout: 10000 });
  await card.getByRole('button', { name: /View Details/ }).click();
  if (note) await card.locator('textarea').fill(note);
  await card.getByRole('button', { name: action }).click();
  await page.getByText(new RegExp(`Application ${action === 'Reject Application' ? 'rejected' : 'approved'} successfully`)).waitFor({ timeout: 10000 });
}

const storage = () => page.evaluate(() => ({
  users: JSON.parse(localStorage.getItem('azpd_users') || '[]'),
  apps: JSON.parse(localStorage.getItem('azpd_teacher_applications') || '[]'),
  session: JSON.parse(localStorage.getItem('azpd_session') || 'null'),
}));

try {
  await page.goto(`${BASE}/`, { waitUntil: 'load' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'load' });

  await submitApplication(teacher1);
  let data = await storage();
  const app1 = data.apps.find((a) => a.email === teacher1.email);
  const user1 = data.users.find((u) => u.email === teacher1.email);
  assert(app1, 'Application 1 was not saved');
  assert.equal(app1.status, 'pending');
  assert(user1, 'Pending teacher user was not created');
  assert.equal(user1.approvalStatus, 'pending');
  assert.equal(data.session, null, 'Submitting an application should not sign anyone in');
  console.log('PASS teacher application saved to localStorage (pending)');

  await loginAdmin();
  console.log('PASS admin login');

  await page.goto(`${BASE}/admin`, { waitUntil: 'load' });
  await page.getByText(/teacher application awaiting review/i).waitFor({ timeout: 10000 });
  console.log('PASS admin overview shows pending application count');

  await decideApplication(teacher1.email, 'Approve Application', 'E2E approval note');
  data = await storage();
  assert.equal(data.apps.find((a) => a.email === teacher1.email).status, 'approved');
  const approvedUser = data.users.find((u) => u.email === teacher1.email);
  assert.equal(approvedUser.approvalStatus, 'approved');
  assert(approvedUser.approvedAt, 'approvedAt was not set');
  console.log('PASS admin approval persists to application and user record');

  await page.getByRole('button', { name: /Sign Out/ }).click();
  await page.goto(`${BASE}/teacher/login`, { waitUntil: 'load' });
  await page.fill('#tl-email', teacher1.email);
  await page.fill('#tl-password', teacher1.password);
  await page.getByRole('button', { name: /^Sign In$/ }).click();
  await page.waitForURL(/\/teacher$/, { timeout: 10000 });
  await page.getByRole('heading', { name: /Teacher/ }).first().waitFor({ timeout: 10000 });
  console.log('PASS approved teacher can log in and reach teacher dashboard');

  await page.goto(`${BASE}/teacher/register`, { waitUntil: 'load' });
  await submitApplication(teacher2);
  data = await storage();
  assert.equal(data.apps.find((a) => a.email === teacher2.email).status, 'pending');
  console.log('PASS second application submitted while a session exists');

  await page.goto(`${BASE}/teacher`, { waitUntil: 'load' });
  await page.getByRole('button', { name: /Sign Out/ }).click();
  await loginAdmin();
  await decideApplication(teacher2.email, 'Reject Application', 'E2E rejection note');
  data = await storage();
  assert.equal(data.apps.find((a) => a.email === teacher2.email).status, 'rejected');
  assert.equal(data.users.find((u) => u.email === teacher2.email).approvalStatus, 'rejected');
  console.log('PASS admin rejection persists to application and user record');

  await page.getByRole('button', { name: /Sign Out/ }).click();
  await page.goto(`${BASE}/teacher/login`, { waitUntil: 'load' });
  await page.fill('#tl-email', teacher2.email);
  await page.fill('#tl-password', teacher2.password);
  await page.getByRole('button', { name: /^Sign In$/ }).click();
  await page.getByRole('heading', { name: /Application Not Approved/ }).waitFor({ timeout: 10000 });
  console.log('PASS rejected teacher is blocked from teacher dashboard');

  if (errors.length) console.log('BROWSER ERRORS:', errors);
  else console.log('PASS no browser console/page errors');
} catch (err) {
  console.error('TEST FAILED:', err.message);
  console.error('URL:', page.url());
  await page.screenshot({ path: '/tmp/azpd-teacher-failure.png', fullPage: true });
  if (errors.length) console.error('BROWSER ERRORS:', errors);
  process.exitCode = 1;
} finally {
  await browser.close();
}
