# AZ Primary Driller — Deep Codebase Investigation

> Read-only investigation of the AZ Primary Driller student/teacher/parent/admin platform.
> No project source files were modified during this audit; findings are evidence-based and reference `file:line`.

## Executive Summary

- **This is a frontend-only React SPA.** There is **no backend, no server, no database, no API layer, and no network calls.** All "persistence" is browser `localStorage`, and all "authentication/authorization" runs in the browser.
- **The code does not build.** `vite build` fails with **7 unresolved-import errors**, and **3 admin page files are syntactically corrupted** (scrambled JSX that ESLint also rejects). The committed `dist/` is stale (predates these broken imports).
- **Security model is demo-grade by design**: users, password hashes, session, roles, and all academic data live in `localStorage`, which any client can read and edit. Role escalation is trivial (and even offered in the UI via a demo role-switcher).
- Several features are **stubs** (save/edit buttons that don't persist), **orphaned** (curriculum selection pages are not routed), or **missing entirely** (the entire practice/exam/results engine is imported but absent).

---

## Phase 1 — Project Discovery

| Aspect | Finding |
|---|---|
| Framework | React **19.3** SPA, Vite **8.4**, React Router DOM **7.18** |
| Language | JavaScript (ESM, JSX), no TypeScript |
| Backend | **None** |
| Database | **None** — `localStorage` wrapper (`src/utils/storage.js`) |
| Auth | Client-side only: bcryptjs hashing (`src/utils/password.js`) + `localStorage` session key |
| API structure | **No HTTP API.** "Operations" are React hooks over `localStorage` |
| External services | Google Fonts (CDN), GitHub Pages hosting |
| Key deps | `bcryptjs`, `lucide-react`, `recharts`, `react-router-dom` |
| Env config | **No `.env`.** Base path hardcoded `'/az-primary-driller/'` in `vite.config.js:6` |
| Deployment | GitHub Actions → `gh-pages` branch (`.github/workflows/deploy.yml`) |
| Testing | Only a manual node script `scripts/test-password-utils.mjs`; **no test runner/CI test step** |
| Entry | `index.html` → `src/main.jsx` → `App.jsx` |

**Folder inventory** (101 source files under `src/` + `scripts/`):

```
src/
  main.jsx, App.jsx
  context/        AuthContext.jsx, authContextObject.js
  hooks/          useAuth, useCurriculum, useExaminations, useQuestions,
                  useStudentAttempts, useStudentProgress
  utils/          password.js, routes.js, storage.js
  data/           demoUsers, curriculumPreview, curriculumTopics, questions,
                  examinations, studentProgress, achievements, adminBootstrapSeed(ignored)
  components/ui/  Alert, Badge, BadgeIcon, Button, Card, CurriculumBreadcrumb,
                  ProgressBar, SectionHeading, StateDisplay, SubjectIcon (+ .css)
  components/auth/ ProtectedRoute, RoleAccountCard, RoleSwitcherBar (+ .css)
  components/illustrations/ HeroIllustration, StudentWelcomeIllustration
  layouts/        PublicLayout, StudentLayout, DashboardLayout (+ .css)
  pages/auth/     Student/Teacher/Admin login, TeacherRegister (+ .css)
  pages/public/   Landing, About, Features, HowItWorks, Contact, Login, Register, NotFound (+ .css)
  pages/student/  Dashboard, Achievements, Profile, Class/Subject/Topic selection (+ .css)
  pages/admin/    Overview, Dashboard, User/Teacher/Curriculum/Question/Examination
                  management, QuestionForm, CreateAdmin, TeacherApplications
  pages/teacher/  TeacherPortalEntry
  pages/parent/   ParentPortalEntry
scripts/          bootstrap-admin.js, test-password-utils.mjs
```

---

## Phase 2 — Critical Structural Findings (read this first)

### 2.1 Build is broken — 7 imports point to non-existent files

`src/App.jsx` imports pages that **do not exist** (verified by file check and `vite build`):

| Import (App.jsx) | Status |
|---|---|
| `pages/admin/AdminExaminationForm` (line 23) | **MISSING** |
| `pages/admin/AdminReports` (line 24) | **MISSING** |
| `pages/student/StudentPracticePage` (line 45) | **MISSING** |
| `pages/student/StudentChallengePage` (line 46) | **MISSING** |
| `pages/student/StudentExamPage` (line 47) | **MISSING** |
| `pages/student/StudentResultsPage` (line 48) | **MISSING** |
| `pages/student/StudentHistoryPage` (line 49) | **MISSING** |

Build result:

```
Build failed with 7 errors:
[UNRESOLVED_IMPORT] Could not resolve './pages/admin/AdminExaminationForm' ...
... (7 total)
```

The entire examination engine (practice, challenge, exam, results, history) is referenced but unimplemented, and the admin examination-edit and reports screens are absent. Since `deploy.yml` runs `npm run build`, **GitHub Pages deployment is currently broken too**.

### 2.2 Three admin files are syntactically corrupted (won't compile)

ESLint (`npm run lint`) confirms parse errors:

- **`AdminUserManagement.jsx:64`** — `Parsing error: Unexpected token visible`. The JSX inside the role-filter `.map()` is interleaved with the table/`StateDisplay` block (lines ~62–117 and ~160–179 are scrambled; closing tags appear after the final `</div>`).
- **`AdminQuestionForm.jsx:53`** — `Adjacent JSX elements must be wrapped`. The `validate()` function (declared line 43) contains raw JSX for the whole form (lines 44–140), then the real `validate()` JS logic appears at lines 141–155, then a second `return (...)` at line 183. The component body is duplicated/misplaced.
- **`AdminExaminationManagement.jsx:111`** — `Unexpected token }`. Dangling JSX fragments `Create Examination </Button> </div>` appear **after** the component's closing `}` (lines 112–114), and the header/stat/search blocks are interleaved (lines 37–57).

These are not logic bugs — they are broken files. Any one of them fails the build even after the 7 missing modules are added.

### 2.3 Orphaned (unreachable) pages

`ClassSelectionPage`, `SubjectSelectionPage`, and `TopicSelectionPage` exist and link to `ROUTES.STUDENT_CLASSES/SUBJECTS/TOPICS`, but **`App.jsx` registers no routes for those pages** (the constants appear nowhere in `App.jsx`). Navigating to `/student/subjects/:classId` falls through to the public `*` route → `NotFoundPage`. The curriculum browser is dead code as wired.

### 2.4 Broken "detail/edit" navigation

`ROUTES.ADMIN_QUESTION_DETAIL = '/admin/questions/:questionId'` (a **param template**). Callers do:

- `AdminQuestionBank.jsx:127`: `to={`${ROUTES.ADMIN_QUESTION_DETAIL}/${q.id}`}` → `/admin/questions/:questionId/q-…` — **extra segment, no route match**.
- `AdminQuestionBank.jsx:66` "Add": `to={ROUTES.ADMIN_QUESTION_DETAIL}` → literal `/admin/questions/:questionId` → param value is the string `:questionId`.
- Same pattern in `AdminExaminationManagement.jsx:55,97` for exams.

So question/exam viewing, editing, and "Add new" are all broken even if the files compiled.

### 2.5 Lint also fails independently

`eslint src` reports 9 errors, including unused vars (`answers`, `saveQuestion`, `getQuestionsByTopic`, `users`, `counts`, `currentUser`) plus the 3 parse errors above. `npm run lint` is red.

---

## Phase 3 — Frontend Investigation

### Routing (`App.jsx`, `utils/routes.js`)

- Public shell `PublicLayout` wraps Home/About/Features/HowItWorks/Contact/Login/Register/NotFound.
- Role logins (`/student/login`, `/teacher/login`, `/admin/login`, `/teacher/register`) are **outside** the public shell (full-screen).
- `ProtectedRoute allowedRoles=[…]` wraps Student (in `StudentLayout`), Parent, Teacher, Admin (in `DashboardLayout`).
- Admin `ADMIN_NAV` (`App.jsx:56`) has both "Dashboard" and "Overview" pointing to `/admin` (duplicate), and "Teacher Applications" → `ADMIN_TEACHERS` while `AdminDashboardPage` links to `ADMIN_APPLICATIONS` (`/admin/applications`) → **two separate teacher-application screens** (`AdminTeacherManagement` vs `TeacherApplicationsPage`), redundant.

### Layouts

- **`PublicLayout`** — navbar with role-aware actions, responsive mobile drawer, footer, scroll-to-top on route change. Clean.
- **`StudentLayout`** — topbar nav (Dashboard/Badges/Profile/Home), `RoleSwitcherBar`, `<Outlet key={dataVersion}>` (remount on demo reset).
- **`DashboardLayout`** — sidebar/topbar for Parent/Teacher/Admin, mobile drawer, logout, `RoleSwitcherBar`.

### Auth-based rendering

- `ProtectedRoute` (`components/auth/ProtectedRoute.jsx`): redirects unauthenticated → role login; shows "Access Restricted" on wrong role; shows "Application Under Review"/"Not Approved" for teacher pending/rejected. Logic is correct, but reads `currentUser` entirely from client state (see Phase 7).
- Login pages call `login()`, then verify `result.role`. **Bug:** `login()` already commits the session (`persistSession`) *before* the page's role check (`AuthContext.jsx:141`). Logging into the "wrong" portal with valid credentials still logs you in as your real role while showing "this portal is for X only" — confusing/misleading.
- Login pages call `navigate()` **during render** when already authenticated (`StudentLoginPage.jsx:42`, `TeacherLoginPage.jsx:39`, `AdminLoginPage.jsx:42`) — a React anti-pattern.

### Student area

- `StudentDashboardPage` — rich but **decorative**: shows stars/points/streak/goal and subject mastery from `useStudentProgress`, with explicit "Coming in Phases 5–7" alerts. It does **not** link into practice/exam (those routes are broken/missing).
- `StudentAchievementsPage`, `StudentProfilePage` — functional; profile updates name/class/school and daily goal.
- `ClassSelectionPage` / `SubjectSelectionPage` / `TopicSelectionPage` — complete-looking UI, **but unrouted** (2.3). `TopicSelectionPage` also shows a "Phases 6–7" placeholder instead of launching quizzes.

### Admin area

- `AdminOverviewPage` — Recharts bar/pie from users/questions/exams, **but uses its own hook instances** (`useQuestions`, `useExaminations`) separate from the management pages, so cross-page edits won't reflect until remount.
- `AdminUserManagement` — **corrupted** (2.2). Even ignoring corruption, "Save Changes" just closes the modal without persisting, and uses uncontrolled `defaultValue` inputs.
- `AdminCurriculumManagement` — topic Edit/Delete buttons are non-functional; only "Reset to Default" works.
- `AdminQuestionBank` — list/filter/publish/delete work, but "Add" and "View/Edit" links are broken (2.4); empty-state action is a no-op.
- `AdminQuestionForm` — **corrupted** (2.2).
- `AdminExaminationManagement` — **corrupted** (2.2); imported `saveExamination`/`deleteExamination` unused, and the delete-confirmation UI never renders.
- `CreateAdminPage` — functional; guards non-admins; creates a hashed admin via `createAdmin`.
- `TeacherApplicationsPage` & `AdminTeacherManagement` — both functional for approve/reject (see Phase 6).

### Parent/Teacher portals

- `ParentPortalEntry` and `TeacherPortalEntry` are **placeholder Phase-summary cards**, not real dashboards.
- **Parent login gap:** `ROLE_LOGIN_ROUTES.parent = '/login'`, but the `/login` portal chooser lists only Student/Teacher/Admin — **no Parent login entry exists**. A real parent can't reach `/parent` through the UI except via the demo role-switcher.

### Forms / validation / states

- Consistent client-side validation (email regex, min lengths, confirm-password) across register/login/contact. Good.
- `StateDisplay` provides empty/error/loading presentations; used unevenly (some `onAction` are no-ops).
- Loading states: only `CreateAdminPage` tracks `isSubmitting`; login buttons don't disable during async bcrypt verify.
- Heavy inline styles; accessibility efforts present (skip links, `aria-*`, roles), but some `aria-controls` reference elements that only exist when open.

---

## Phase 4 — "Backend" Investigation (there is none)

Because there is no server, the "backend" is the hooks + `AuthContext`, documented here as the data-operations layer.

### Data-access layer

- **`utils/storage.js`** — `readStorage/writeStorage/removeStorage` swallow all errors and return fallbacks silently (quota/parse failures cause **silent data loss**).
- **`context/AuthContext.jsx`** (496 lines) — the de-facto auth "server":
  - State: `users`, `currentUser`, `teacherApplications`, `dataVersion`.
  - Seeds `DEMO_USERS` and a demo teacher application on first load (`loadSeededUsers`, `loadTeacherApplications`).
  - `login` — find by email, `verifyPassword` (bcrypt or legacy plaintext), `persistSession`.
  - `loginAsDemoRole` — logs in any role's demo user.
  - `registerStudent`, `applyAsTeacher`, `decideTeacherApplication`, `createAdmin`, `updateCurrentUserProfile`, `resetDemoData`, `refreshFromStorage`, cross-tab `storage` listener.
  - Session = `{ userId, loggedInAt }` in `azpd_session`; user resolved by id each load.
- Hooks:
  - `useQuestions` — seed `SEED_QUESTIONS`, CRUD + publish over `azpd_questions`.
  - `useExaminations` — CRUD over `azpd_examinations` + `azpd_exam_questions` mapping.
  - `useCurriculum` — seeds classes/subjects/topics; read-only in practice (reset only).
  - `useStudentProgress` — per-student progress map over `azpd_student_progress`.
  - `useStudentAttempts` — attempts/answers over `azpd_student_attempts`/`azpd_student_answers`; **defined but imported nowhere** (dead until exam pages exist).

### Data-operation catalogue (no HTTP endpoints exist)

| Operation | Handler | Auth/permission | Storage key(s) | Errors |
|---|---|---|---|---|
| Login | `login` | public; role checked by page (too late) | USERS, SESSION | generic bad-creds msg |
| Demo login | `loginAsDemoRole` | **public, any role** | USERS, SESSION | none |
| Register student | `registerStudent` | public | USERS, SESSION | duplicate email |
| Apply teacher | `applyAsTeacher` | public | USERS, TEACHER_APPLICATIONS | duplicate email |
| Decide application | `decideTeacherApplication` | checks `currentUser.role==='admin'` | TEACHER_APPLICATIONS, USERS | self-approval blocked |
| Create admin | `createAdmin` | checks admin | USERS | duplicate email |
| Update profile | `updateCurrentUserProfile` | signed-in only | USERS | none |
| Reset demo | `resetDemoData` | **any signed-in user** | wipes many keys | none |
| Questions CRUD | `useQuestions.*` | **no guard** | QUESTIONS | none |
| Exams CRUD | `useExaminations.*` | **no guard** | EXAMINATIONS, EXAM_QUESTIONS | none |
| Save attempt/answer | `useStudentAttempts.*` | **no guard** | ATTEMPTS, ANSWERS | none |

Key gap: **authorization is enforced only at the route level** (`ProtectedRoute`). The data operations themselves (`saveQuestion`, `deleteQuestion`, `saveExamination`, `resetDemoData`, etc.) perform **no role check**.

---

## Phase 5 — Database Deep Investigation

No DB exists; the "schema" is `localStorage` keys (`storage.js`):

| Key | Shape | Written by | Notes |
|---|---|---|---|
| `azpd_users` | `User[]` | AuthContext | Includes **passwords (bcrypt hashes or plaintext)** |
| `azpd_session` | `{userId, loggedInAt}` | AuthContext | No token/signature |
| `azpd_teacher_applications` | `Application[]` | AuthContext | linked by string ids (not enforced) |
| `azpd_questions` | `Question[]` | useQuestions | links via classId/subjectId/topicId strings |
| `azpd_examinations` | `Exam[]` | useExaminations | |
| `azpd_exam_questions` | `{examinationId,questionId,order,marks}[]` | useExaminations | client-side join table |
| `azpd_student_attempts` | `{ [studentId]: Attempt[] }` | useStudentAttempts | unused |
| `azpd_student_answers` | `{ [attemptId]: Answer[] }` | useStudentAttempts | unused |
| `azpd_student_progress` | `{ [studentId]: Progress }` | useStudentProgress | |
| `azpd_classes/subjects/topics` | arrays | useCurriculum | seeded from static data |
| `az_primary_drill_contact_enquiries` | `Enquiry[]` | ContactPage | local only |

**Conceptual relationships:**

- Roles: `student | parent | teacher | admin` (`demoUsers.js`).
- Student → `classId/className`; Parent → `linkedStudentIds[]`; Teacher → `assignedClassIds[]`, `approvalStatus`, `applicationId`.
- Question belongs to Class→Subject→Topic (string ids). Exam → many questions via `exam_questions`.
- No foreign keys, constraints, indexes, or migrations. Referential integrity is conventional only.

**Defects / data-loss risks:**

- **Passwords stored client-side** (hashed or plaintext) — readable/extractable.
- **No transactional integrity:** each hook reads-then-writes whole arrays; concurrent tabs overwrite each other (last-write-wins). `refreshFromStorage` is manual, not live for most keys.
- **Silent failures:** `writeStorage` returns `false` on quota but callers ignore it.
- **Seeding asymmetry:** `loadSeededUsers` re-seeds demo users when the stored array is empty, so clearing users silently restores demos; `loadInitialSession` calls `loadSeededUsers()` a **second time** on init (`AuthContext.jsx:64-65`).
- **ID collisions:** ids from `Date.now()` can collide for same-ms creation.
- **Progress keyed by studentId** while demo progress is merged as fallback; changing a student's class does not migrate/segment progress.
- **Teachers without `approvalStatus`** (legacy) are treated as approved (`ProtectedRoute.jsx`).

---

## Phase 6 — Complete Workflow Traces

1. **Student registration/login** → `RegisterPage`/`StudentLoginPage` → `useAuth.registerStudent`/`login` → `hashPassword`/`verifyPassword` → write `azpd_users`,`azpd_session` → `navigate(ROLE_HOME_ROUTES.student)` → `StudentDashboardPage` reads `useStudentProgress`.
2. **Teacher registration/login** → `TeacherRegisterPage` → `applyAsTeacher` (creates **pending** user + application) → success screen → later `TeacherLoginPage` → `login` → `/teacher` → `ProtectedRoute` compares `approvalStatus` → pending screen or dashboard.
3. **Admin login** → `AdminLoginPage` → `login` → `/admin` → `AdminOverviewPage` (note: `AdminDashboardPage` is imported but **not routed**; `/admin` renders `AdminOverviewPage`).
4. **Teacher request lifecycle** → teacher submits → `azpd_teacher_applications` written → admin opens `AdminTeacherManagement` (`/admin/teachers`) **or** `TeacherApplicationsPage` (`/admin/applications`) → `decideTeacherApplication` updates application + corresponding user (`approvalStatus`) → teacher's next navigation passes `ProtectedRoute`. Cross-tab updates via `storage` listener; mount refresh via `refreshFromStorage`.
5. **Student practice** → **UNREACHABLE/BROKEN**: selection routes not registered; `StudentPracticePage` missing.
6. **Take exam / submit / results** → **NOT IMPLEMENTED** (`StudentExamPage`, `StudentResultsPage` imports missing; `useStudentAttempts` unused). Data layer exists but nothing calls it.
7. **Admin managing questions/users** → question list CRUD partially works (`AdminQuestionBank`) but add/edit broken (2.4); user edit does not persist; exam creation impossible (`AdminExaminationForm` missing + corrupted management file).

---

## Phase 7 — Security Audit

Severity ordered. This is a prototype, but the weaknesses are real if ever treated as production.

1. **CRITICAL — All authorization is client-side.** `ProtectedRoute` trusts `currentUser.role` from `localStorage`. A user can edit `azpd_users`/`azpd_session` in DevTools to become `admin`. No server validates anything.
2. **CRITICAL — Built-in privilege escalation.** `RoleSwitcherBar` is rendered on every dashboard (`DashboardLayout`, `StudentLayout`) and lets any signed-in user `loginAsDemoRole('admin')` in one click. Also `loginAsDemoRole` is public.
3. **HIGH — Credentials stored in `localStorage`.** Demo accounts use a single shared plaintext password (not printed here), and `verifyPassword` still accepts **legacy plaintext** (`password.js`). Real accounts are bcrypt-hashed but the hash set is readable/offline-crackable.
4. **HIGH — Data operations have no auth checks** (`saveQuestion`, `deleteQuestion`, `resetDemoData`, `saveExamination`, etc.). `resetDemoData` is available to any role.
5. **MEDIUM — Misleading login behavior** (session committed before role check) and **false security claims** in copy: admin login says "Unauthorised access attempts are logged" — no logging exists.
6. **MEDIUM — Bootstrap script doesn't hide password.** `scripts/bootstrap-admin.js` claims input is not echoed, but the "disable echo" line is a **no-op** (`process.stdin.isTTY && process.stdin.setRawMode ? null : null;`), so the password is echoed. It does hash before writing (good).
7. **MEDIUM — Parent login path missing** (no parent login UI) — functional/authorization gap.
8. **LOW — No session expiry:** session is just `{userId}`, never expires; logout only removes the key.
9. **LOW — XSS:** React auto-escapes and there is **no `dangerouslySetInnerHTML`**, so stored-XSS risk is low.
10. **SQL injection:** **N/A** — no SQL/database.
11. **Secrets:** No API keys present. Contact/bootstrap emails are public contact info, not secrets. No `.env`.

---

## Phase 8 — Bug & Functionality Audit (consolidated)

**Blockers**

- Build fails: 7 missing modules (2.1).
- Corrupted files: `AdminUserManagement.jsx`, `AdminQuestionForm.jsx`, `AdminExaminationManagement.jsx` (2.2).
- Lint fails: `no-unused-vars` + parse errors.

**Broken / missing features**

- Entire practice/challenge/exam/results/history engine referenced but absent; `useStudentAttempts` dead code.
- Admin examination **form** and **reports** pages missing.
- Curriculum selection pages present but **not routed**.
- Question/exam **detail & edit** links malformed.
- AdminUser edit "Save" doesn't persist; Curriculum topic edit/delete are no-ops; exam delete confirmation dialog never rendered.
- Parent has no login entry; Parent/Teacher portals are placeholders.
- Student dashboard is cosmetic — no path to actually practise.

**Correctness / logic**

- Session persisted before role check in login flow.
- `navigate()` called during render in three login pages.
- `AdminDashboardPage` imported but unrouted (dead); `/admin` uses `AdminOverviewPage`.
- Duplicate teacher-application screens; duplicate "Dashboard/Overview" nav entries.
- Hooks create independent state instances → admin pages can show stale data relative to each other.
- Double `loadSeededUsers()` on init.
- Empty-state `onAction` no-ops in question/exam management.

**Data integrity**

- Silent storage write failures; last-write-wins across tabs; no relational constraints; `Date.now()` id collisions; demo accounts silently reseeded when user list is empty.

---

## Prioritized Remediation

1. Make it compile: add the 7 missing pages (or remove their imports/routes) and rewrite the 3 corrupted admin files.
2. Fix routing: register Class/Subject/Topic selection routes; correct detail/edit link construction; remove the duplicate teacher-app screen or repoint nav.
3. Fix login flow: run role check before `persistSession`; move `navigate()` out of render; add a Parent login path.
4. Either implement or clearly stub the exam engine end-to-end (`useStudentAttempts` → practice/exam/results pages → progress updates).
5. Persist admin user-edit and curriculum edit/delete, or mark them read-only.
6. For any non-demo use: move auth/data to a real backend with server-side authorization; stop storing credentials client-side; drop legacy plaintext password acceptance; fix the bootstrap password echo.

---

_Investigation was read-only; no project source files were created or modified by the audit itself._
