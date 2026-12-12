# AZ Primary Driller — Production Transformation Roadmap

**Status:** Planning document (approved architecture). This document is the roadmap only; no application code has been changed.
**Audience:** Engineering, product, and operations.
**Scope:** Transform the existing browser-only prototype into a secure, multi-device, production platform for Students, Parents, Teachers, and Administrators.

---

## Table of Contents

1. Current architecture
2. Existing problems
3. Recommended architecture
4. Database design
5. Authentication and authorization design
6. User-role functionality
7. Migration strategy
8. Implementation phases
9. Testing strategy
10. Deployment strategy
11. Risks and priorities
- Appendix A: Verification status (verified vs. assumed)
- Appendix B: Preserve vs. rebuild inventory

---

## 0. Verification status (verified vs. assumed)

**Verified by direct inspection of the repository:**

- Frontend-only React 19 / Vite 8 / React Router 7 single-page app. There is **no backend, no API, and no network calls**; all persistence is browser `localStorage` (`src/utils/storage.js`).
- **The build is currently broken**: `src/App.jsx` imports 7 non-existent page modules, three admin files have JSX parse errors, and `npm run lint` fails.
- Persisted data shapes were captured from `src/data/*`, `src/hooks/*`, and `src/context/AuthContext.jsx` (see §4).
- Authentication is client-side with `bcryptjs`, a `{ userId }` session stored in `localStorage`, a `loginAsDemoRole` helper, a legacy plaintext password fallback (`src/utils/password.js`), and a dynamically imported admin bootstrap seed.
- CI (`.github/workflows/deploy.yml`) runs `npm run build` and deploys `dist/` to the `gh-pages` branch. The local Node runtime reports v26.x while CI pins Node 20.
- Vite base path is hardcoded to `/az-primary-driller/`; SPA routing on GitHub Pages relies on `public/404.html` + a sessionStorage redirect.

**Assumptions (not yet validated — confirm before implementation):**

- Primary users are Nigerian Primary 1–5 pupils; expected scale is up to tens of thousands of accounts with modest concurrency.
- The existing UI, design system, and branding must be preserved almost entirely.
- Existing stored data is synthetic/demo only (no real PII to migrate).
- Budget favors low-ops managed hosting over self-hosted infrastructure.

---

## 1. Current architecture

```
[Browser SPA: React 19 + Vite + React Router]
   │  AuthContext (client) ── bcryptjs executed in browser
   │  hooks: useQuestions / useExaminations / useStudentAttempts /
   │         useStudentProgress / useCurriculum
   ▼
[localStorage: azpd_users, azpd_session, azpd_questions, ...]
   (single source of truth; no server involvement)
        │
        └── static deploy → GitHub Pages (gh-pages); CI builds dist/
```

| Layer | Current reality |
|---|---|
| Frontend | React 19, Vite 8, React Router 7, lucide-react, recharts, custom CSS (`src/styles/tokens.css`, `global.css`); no UI framework. |
| Backend/API | None. |
| Database | None (localStorage key-value store). |
| Authentication | Client-side; bcryptjs hashes stored in `localStorage`; session = `{ userId, loggedInAt }`; route guards in `ProtectedRoute` read client state. |
| File storage | None (static SVG in `public/`). |
| Deployment | GitHub Actions → GitHub Pages. |
| Security posture | Client-trusted roles; no server validation; least-secure design by construction. |

**Persisted localStorage keys** (`src/utils/storage.js`): `azpd_users`, `azpd_session`, `azpd_student_progress`, `azpd_classes`, `azpd_subjects`, `azpd_topics`, `az_primary_drill_contact_enquiries`, `azpd_teacher_applications`, `azpd_questions`, `azpd_examinations`, `azpd_exam_questions`, `azpd_student_attempts`, `azpd_student_answers`.

---

## 2. Existing problems (prioritized)

| # | Severity | Problem | Evidence |
|---|---|---|---|
| P1 | Critical | Build fails (7 missing modules); cannot deploy | `src/App.jsx` imports; `vite build` |
| P2 | Critical | 3 corrupted admin files (JSX syntax) | `AdminUserManagement.jsx`, `AdminQuestionForm.jsx`, `AdminExaminationManagement.jsx` |
| P3 | Critical | Client-only auth/roles; trivial privilege escalation | `ProtectedRoute`, `AuthContext`, `RoleSwitcherBar` |
| P4 | Critical | Credentials and role data in `localStorage`; plaintext legacy fallback | `src/utils/password.js`, `storage.js` |
| P5 | High | No backend/DB; no cross-device use or multi-user integrity | §1 |
| P6 | High | Data operations unguarded; `resetDemoData` open to any signed-in user | `AuthContext.jsx` |
| P7 | High | Exam engine absent (practice/exam/results/history pages missing; `useStudentAttempts` unused) | hooks/imports |
| P8 | High | Curriculum selection pages unrouted; broken detail/edit links | `App.jsx`, `routes.js` callers |
| P9 | Medium | Parent has no login path; Parent/Teacher portals are placeholders | `demoUsers.js`, portal pages |
| P10 | Medium | Stub features (admin user save, curriculum edit/delete, exam delete dialog) | admin pages |
| P11 | Medium | Lint failures; silent storage write failures; `Date.now()` ID collisions; double seed | eslint, hooks |
| P12 | Low | Stale `dist/`; hardcoded base path; Node version drift | repo, CI |

---

## 3. Recommended architecture

**Committed stack (single recommendation):**

| Layer | Decision |
|---|---|
| Frontend | React 19 + Vite 8 + React Router 7 (retained) |
| Backend | **Node.js + Express + TypeScript** (modular monolith) |
| Database | **PostgreSQL**, managed on **Supabase** |
| ORM / migrations | **Prisma** |
| File storage | **Supabase Storage** (private buckets; access authorized by the backend) |
| Authentication | **Backend-managed**, secure host-only httpOnly cookies, Argon2id, server-side RBAC |
| Frontend hosting | **Vercel** |
| Backend hosting | **Render** |
| Not used | Supabase Auth/GoTrue, Supabase Edge Functions, RLS as the security boundary (the backend is authoritative) |

```
Browser ──same-origin /api/*──▶ Vercel proxy ──HTTPS──▶ Render (Express API, TS)
   │   (host-only httpOnly cookie)                          │
   │                                                        ├─ Prisma ─▶ Supabase Postgres
   ▼                                                        ├─ Supabase Storage (signed URLs)
app.<domain>                                                └─ Sentry + audit logs
```

### 3.1 Why this stack

- The requirement is that the **backend is the authority** for authentication, authorization, validation, and sensitive operations. A conventional Express API makes this explicit and auditable; nothing relies on client trust or database-level policies.
- **TypeScript end-to-end** with zod request/response contracts at the boundary catches schema drift between frontend, API, and Prisma.
- **Prisma** provides typed queries and versioned migrations for a strongly relational domain (Class → Subject → Topic → Question → Attempt → Answer).
- **Supabase is used only as managed Postgres + Storage.** This avoids operating a database server while keeping full application control. Database credentials exist only on Render.
- **Modular monolith** matches the scale and team: one deployable unit with clear module boundaries and no microservice overhead. Modules can be extracted later only if genuinely warranted.
- **Render + Vercel** are low-ops, Git-driven, and offer preview environments. A **dedicated Supabase project** keeps AZ Primary Driller data isolated from other projects, as required.

### 3.2 Same-origin delivery (required for host-only cookies)

Session cookies are **host-only** (no `Domain` attribute). Browsers only send host-only cookies to the exact host that set them, so the frontend and API must appear on one origin. We achieve this with a **same-origin proxy**:

- The frontend calls relative `/api/*` on its own origin.
- A Vercel function/rewrite proxies `/api/*` to the Render API.
- The backend sets the cookie **without a `Domain` attribute**, so the browser stores it host-only on the frontend host.

Benefits: no third-party-cookie dependence, no `SameSite=None`, no cross-site CORS in the normal browser path, and a simpler CSRF model. Strict credentialed CORS is still configured on the API for any legitimate direct (non-proxied) callers (see §5.2).

### 3.3 Costs and migration implications of this architecture

See §10.7 for the completed cost estimate. Migration implications are detailed in §7 and summarized here:

- All browser storage becomes server data; the browser holds only a **host-only httpOnly session cookie** and a CSRF token — never passwords, hashes, or trusted roles.
- Existing bcrypt hashes can be verified at import and **upgraded to Argon2id on next login**; plaintext demo passwords are dropped or reset.
- Existing slug IDs (classes/subjects/topics) map directly to text primary keys; user/question/exam/attempt IDs move to UUIDs via an old→new mapping table.
- No RLS dependency: since the backend is the sole database client (server-held credentials), authorization is enforced in Express middleware/services and recorded in audit logs. RLS may be added later as defense-in-depth but is not the security boundary.
- Remove from the client: demo bootstrap seed, plaintext fallback, `loginAsDemoRole` (dev-only), and localStorage schemas.

### 3.4 Backend module design (modular monolith)

```
server/
  src/
    config/           env schema (zod), constants
    db/               prisma client, seed
    middleware/       authenticate, authorize(role/perm), validate(zod),
                      csrf, rateLimit, errorHandler, requestContext, audit
    storage/          Supabase Storage client, signed URL helpers
    modules/
      auth/           register, login, logout, refresh/rotate, reset, verify
      users/          profiles, admin user CRUD
      students/       student profile, class assignment
      teachers/       applications, approval, class/subject assignments
      parents/        parent profile, parent-child linking
      curriculum/     classes, subjects, topics
      questions/      CRUD, publish, scoping
      examinations/   CRUD, exam-questions mapping, publish
      results/        attempts, answers, grading, history, progress
      reports/        admin analytics, teacher-scoped reports
      settings/       platform settings
      audit/          write/query audit logs
    app.ts / server.ts
  prisma/schema.prisma, migrations/
```

Each module contains `router.ts` → `controller.ts` → `service.ts` → `schema.ts` (zod). Shared middleware enforces authentication, RBAC, validation, CSRF, and rate limiting first; services never trust the client.

---

## 4. Database design

PostgreSQL (Supabase). UUID primary keys (text slugs for curriculum where stable), `created_at`/`updated_at` on mutable tables, `citext` (or normalized) email uniqueness.

Enums: `user_role = student | parent | teacher | admin`; `approval_status = pending | approved | rejected`; `attempt_mode = practice | challenge | exam`; `attempt_status = in_progress | submitted | graded`; `question_type = mcq | true_false`; `difficulty = Beginner | Intermediate | Challenge`; `link_status = pending | active | revoked`.

### 4.1 Identity and profiles

```sql
users(
  id uuid PK, email citext UNIQUE NOT NULL, password_hash text NOT NULL,
  role user_role NOT NULL, full_name text NOT NULL, phone text,
  is_active bool DEFAULT true, is_demo bool DEFAULT false,
  email_verified_at timestamptz, last_login_at timestamptz,
  created_at, updated_at
)
student_profiles(user_id uuid PK FK users ON DELETE CASCADE, class_id text FK classes, school_name text)
parent_profiles(user_id uuid PK FK users ON DELETE CASCADE)
teacher_profiles(
  user_id uuid PK FK users ON DELETE CASCADE, specialty_subject text
  -- approval state is authoritative in teacher_applications.status; do not duplicate it here
)
teacher_applications(
  id uuid PK, user_id uuid FK users UNIQUE, phone, school_name, experience,
  subjects_taught text[], class_levels text[], status approval_status DEFAULT 'pending',
  submitted_at, decided_at, decided_by uuid FK users, decision_note text
)
teacher_class_assignments(
  teacher_id uuid FK users, class_id text FK classes, subject_id text FK subjects,
  PK(teacher_id, class_id, subject_id)
)
parent_student_links(
  id uuid PK, parent_id uuid FK users, student_id uuid FK users,
  status link_status NOT NULL DEFAULT 'pending',
  link_code_hash text UNIQUE,            -- single-use, high-entropy code; only the hash is stored
  link_code_expires_at timestamptz, link_code_used_at timestamptz,
  requested_at, approved_at, approved_by uuid FK users,
  UNIQUE(parent_id, student_id)
)
guardian_consents(
  id uuid PK, user_id uuid FK users ON DELETE CASCADE, guardian_email citext,
  scope text NOT NULL, policy_version text NOT NULL,
  granted_at timestamptz DEFAULT now(), revoked_at timestamptz, ip inet
)
```

### 4.2 Curriculum and content

```sql
classes(id text PK, name text, age_range text, focus text, sort_order int)
subjects(id text PK, name text, short_desc text, color text, bg text, icon_name text, sort_order int)
topics(
  id text PK, class_id text FK classes, subject_id text FK subjects,
  title text, description text, difficulty difficulty, estimated_minutes int,
  learning_objective text, sort_order int, UNIQUE(class_id, subject_id, sort_order)
)
questions(
  id uuid PK, class_id text FK, subject_id text FK, topic_id text FK topics,
  type question_type NOT NULL, prompt text NOT NULL, options jsonb NOT NULL,
  correct_answer text NOT NULL, explanation text, difficulty difficulty,
  is_published bool DEFAULT false, created_by uuid FK users, created_at, updated_at
)
examinations(
  id uuid PK, title text, class_id text FK, subject_id text FK,
  duration_minutes int, total_marks numeric, passing_marks numeric, question_count int,
  is_published bool DEFAULT false, created_by uuid FK users, created_at, updated_at
)
examination_topics(
  examination_id uuid FK examinations ON DELETE CASCADE, topic_id text FK topics,
  PK(examination_id, topic_id)
)
exam_questions(
  examination_id uuid FK examinations ON DELETE CASCADE, question_id uuid FK questions,
  sort_order int, marks numeric DEFAULT 1, PK(examination_id, question_id)
)
```

### 4.3 Activity, answers, progress

```sql
attempts(
  id uuid PK, student_id uuid FK users, examination_id uuid FK examinations NULL,
  mode attempt_mode NOT NULL, status attempt_status NOT NULL DEFAULT 'in_progress',
  attempt_snapshot jsonb NOT NULL,  -- frozen exam settings + question set/marks at start; never includes answer keys
  idempotency_key text,             -- client-generated UUID; makes submission retries safe
  started_at timestamptz DEFAULT now(), submitted_at, scored_marks numeric,
  total_marks numeric, passed bool, duration_seconds int,
  UNIQUE(student_id, idempotency_key)
)
answers(
  id uuid PK, attempt_id uuid FK attempts ON DELETE CASCADE, question_id uuid FK questions,
  selected_answer text, is_correct bool, marks_awarded numeric, answered_at,
  UNIQUE(attempt_id, question_id)
)
progress(
  student_id uuid FK users, subject_id text FK subjects,
  mastery_percent int DEFAULT 0, drills_completed int DEFAULT 0,
  stars_earned int DEFAULT 0, milestone_label text, updated_at,
  PK(student_id, subject_id)
)
student_stats(
  student_id uuid PK FK users, stars int, learning_points int, streak_days int,
  daily_goal_target int, daily_goal_completed int, last_check_in_date date
)
badges(id text PK, name text, description text, icon text)
student_badges(student_id uuid FK users, badge_id text FK badges, awarded_at, PK(student_id, badge_id))
recent_activities(
  id uuid PK, student_id uuid FK users, subject_id text, topic_id text,
  mode text, score_text text, stars_awarded int, occurred_at timestamptz
)
```

### 4.4 Auth and supporting tables

```sql
sessions(
  id uuid PK, user_id uuid FK users ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE, -- server stores only a hash of the opaque session token
  csrf_token_hash text NOT NULL,   -- server stores a hash of the session-bound CSRF token
  ip inet, user_agent text,
  created_at, last_seen_at, expires_at, revoked_at
)
password_reset_tokens(
  id uuid PK, user_id uuid FK users ON DELETE CASCADE,
  token_hash text NOT NULL, expires_at, used_at
)
email_verification_tokens(
  id uuid PK, user_id uuid FK users ON DELETE CASCADE,
  token_hash text NOT NULL, expires_at, used_at
)
contact_enquiries(id uuid PK, name, email, subject, message, status text DEFAULT 'new', created_at)
platform_settings(key text PK, value jsonb, updated_at, updated_by uuid FK users)
audit_logs(
  id uuid PK, actor_id uuid FK users NULL, action text, entity_type text, entity_id text,
  metadata jsonb, ip inet, user_agent text, created_at timestamptz DEFAULT now()
)
```

### 4.5 Relationships and constraints (summary)

- One-to-one: `users ↔ student_profiles / parent_profiles / teacher_profiles`; `users ↔ teacher_applications` (unique).
- Teacher approval state has a single source of truth: `teacher_applications.status`. `teacher_profiles` stores no duplicate approval flags.
- One-to-many: `users(parent) → parent_student_links → users(student)` (explicit, approved links).
- `classes → topics → questions`; `examinations ⇄ questions` via `exam_questions`; `examinations ⇄ topics` via `examination_topics`.
- `users(student) → attempts → answers`; unique answer per question per attempt.
- FKs use `ON DELETE RESTRICT` for content and `CASCADE` for owned child rows.

### 4.6 Indexes

- `UNIQUE users(email)`, `UNIQUE teacher_applications(user_id)`, `UNIQUE parent_student_links(parent_id, student_id)`, `UNIQUE answers(attempt_id, question_id)`, `UNIQUE sessions(token_hash)`, `UNIQUE attempts(student_id, idempotency_key)`.
- Partial/standard indexes: `questions(topic_id) WHERE is_published`, `attempts(student_id, started_at DESC)`, `answers(attempt_id)`, `progress(student_id)`, `audit_logs(created_at DESC)`, `audit_logs(actor_id)`, `parent_student_links(student_id, status)`, `examination_topics(topic_id)`, `guardian_consents(user_id, scope)`, `sessions(user_id)`, `sessions(expires_at)`.
- Integrity indexes: `UNIQUE attempts(student_id, mode) WHERE status = 'in_progress'` (one active attempt per student per mode); `UNIQUE parent_student_links(link_code_hash) WHERE link_code_hash IS NOT NULL` (single-use link codes).

### 4.7 Authorization model (backend-authoritative)

- The backend is the only database client; credentials never reach the browser.
- Every request: authenticate session → load role → authorize role/permission → verify resource ownership/scope in the service layer.
- Scope rules: teachers limited to `teacher_class_assignments`; parents limited to `active` parent-student links; students limited to their own rows; admins full access with audit logging.
- RLS is not the boundary; it may later be enabled for defense-in-depth without changing this design.

### 4.8 Prisma connection strategy (Prisma 7: pooled runtime adapter vs. direct migrations)

Supabase exposes two connection types; use both correctly:

- **Runtime (pooled):** `DATABASE_URL` points to the **Supabase pooler** (PgBouncer, transaction mode, port `6543`) with `?pgbouncer=true&connection_limit=1`. The Prisma Client uses `@prisma/adapter-pg` with this pooled URL.
- **Migrations (direct):** `DIRECT_URL` points to the **direct** database connection (port `5432`, session mode), used only by `prisma migrate` / introspection.
- Prisma 7 no longer accepts `url` or `directUrl` in `schema.prisma`; migration URLs belong in `prisma.config.ts`, and the runtime `PrismaClient` requires a driver adapter.

```prisma
datasource db {
  provider = "postgresql"
}
```

```ts
// server/prisma.config.ts
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'tsx prisma/seed.ts' },
  datasource: { url: env('DIRECT_URL') },
});
```

```ts
// server/src/db/prisma.ts
const adapter = new PrismaPg({ connectionString: env.DATABASE_URL });
export const prisma = new PrismaClient({ adapter });
```

- Render runtime uses `DATABASE_URL` (pooled). Migration/release steps load `prisma.config.ts` and use `DIRECT_URL` (direct).
- Never run migrations through the transaction pooler (it breaks prepared statements / advisory locks).
- Store both values as Render secrets; keep them out of the frontend and out of source control.

---

## 5. Authentication and authorization design

### 5.1 Passwords

- **Argon2id** hashing, server-side only.
- Verify-and-upgrade: if a stored hash is legacy bcrypt, verify with bcrypt and rehash to Argon2id on successful login.
- Password policy + breached-password check (optional), email verification, and secure reset flows.

### 5.2 Sessions and cookies (correction: host-only cookies + strict CORS + session-bound CSRF)

- **Host-only session cookie**: `Set-Cookie: azpd_sid=<opaque>; HttpOnly; Secure; SameSite=Lax; Path=/` — **no `Domain` attribute**, so it is bound to the exact host.
- **Same-origin delivery** via the Vercel `/api/*` proxy (§3.2) means the browser sends the host-only cookie normally; no third-party cookies, no `SameSite=None`.
- **Session storage**: opaque session ID stored in the `sessions` table as `token_hash` (hashed, `UNIQUE` server-side; the raw token never touches the DB), with idle and absolute expiry, rotation on privilege change, and revocation on logout.
- **Strict credentialed CORS (for direct callers only)**: explicit origin allowlist (exact match, echo the origin; never `*` when credentials are enabled), `Access-Control-Allow-Credentials: true`, `Vary: Origin`, restricted methods/headers, and short preflight caching. The primary browser path is same-origin via the proxy, so CORS is defense-in-depth for legitimate direct clients.
- **Session-bound CSRF protection**:
  - At session creation, generate a cryptographically random CSRF token, store a hash of it bound to the session row, and expose the token to the client (readable non-HttpOnly CSRF cookie and/or returned via a same-origin JSON response).
  - For every state-changing request (POST/PUT/PATCH/DELETE), require the `X-CSRF-Token` header to match the token bound to the **current session** (server-side comparison against `sessions.csrf_token_hash`), not merely a cookie echo.
  - Rotate the CSRF token with the session on login and reject on mismatch.
  - Combine with `SameSite=Lax` as defense-in-depth. `GET`/`HEAD`/`OPTIONS` are exempt.
- **Rate limiting**: login, register, and reset endpoints limited per IP and per email with exponential backoff; temporary lockout after repeated failures; admin accounts optionally support TOTP MFA.

### 5.3 Authorization (defense in depth)

1. **Frontend route guards (UX only)** — `ProtectedRoute` redirects unauthenticated/wrong-role users but is never the security boundary.
2. **API middleware** — `authenticate` → `authorize(role, permission)` on every endpoint.
3. **Service-layer scope checks** — ownership/relationship validation (teacher↔class, parent↔student, student↔own data).
4. **Audit logging** — all privileged writes append `audit_logs` (actor, action, entity, IP, user-agent).

### 5.4 Existing problem → resolution mapping

| Existing problem | Resolution | Phase |
|---|---|---|
| Client-only role checks (`ProtectedRoute`) | Server + middleware authoritative; frontend guard cosmetic | 3 |
| `loginAsDemoRole` privilege escalation | Remove in production; demo mode gated behind `import.meta.env.DEV` + explicit flag | 1/3 |
| Passwords/hashes in `localStorage` | Move to server DB; browser holds only host-only session cookie + CSRF token | 2/3 |
| Plaintext legacy fallback | Import-time rehash; drop fallback; force reset for any plaintext | 3/7 |
| Unguarded data operations | All writes go through authorized API services | 4–7 |
| False "unauthorised attempts are logged" claim | Implement real audit logging | 3/8 |
| Bootstrap password echo | Server-side CLI only; no echo; no seed in client bundle | 2 |

### 5.5 Parent↔child secure linking (correction: single-use hashed codes + rate limiting)

- A parent requests a link; the **student/guardian or a school admin** approves it. A requester may never approve their own link.
- The student/guardian may instead generate a one-time, high-entropy `link_code`; the server stores only `link_code_hash`, expires it quickly (e.g. 15 minutes), and records `link_code_used_at` atomically on redemption (replay attempts fail).
- On approval, `parent_student_links.status = 'active'`.
- Parents can then read only whitelisted progress/results; revocation is immediate and audited.
- Code generation and redemption are rate-limited per account and per IP, return generic errors to prevent enumeration, and log failures to `audit_logs`.
- For school-managed accounts, a school admin approval path is supported in addition to the guardian approval path.

### 5.6 Examination integrity (correction: server-authoritative exam delivery)

- **Answer-key hiding:** exam/practice question payloads sent to the browser never include `correct_answer` or `explanation`; those columns are selected only inside the grading service.
- **Server-side scoring:** the client submits selected answers only; the server grades against stored keys and writes `answers.is_correct` / `marks_awarded` and `attempts.scored_marks` / `passed`.
- **Attempt snapshots:** when an attempt starts, freeze the exam configuration and question set/marks into `attempts.attempt_snapshot` so later content edits or deletion cannot change a completed attempt's grading or history.
- **Idempotent submission:** submissions carry a client-generated `idempotency_key`; the `UNIQUE(student_id, idempotency_key)` constraint makes retries safe and prevents double scoring.
- **Single active attempt:** the partial unique index `UNIQUE(student_id, mode) WHERE status = 'in_progress'` prevents starting a second attempt before the first is submitted/expired; server-side timing enforces exam duration.

### 5.7 Child-data protection (NDPA 2023)

- **Consent:** verifiable parental/guardian consent before creating an under-18 account or linking a guardian; record scope, policy version, timestamp, actor, and IP in `guardian_consents`; allow revocation.
- **Data minimization:** collect only what the learning journey needs — no precise location, no free-form chat, no advertising trackers; use pseudonymous IDs for analytics.
- **Purpose limitation and sharing:** student data is used only to deliver learning, progress, and results; no sale or ad sharing; any processor operates under a data-processing agreement.
- **Retention and deletion:** document retention windows per data class; support guardian-initiated export and deletion; hard-delete or irreversibly anonymize owned rows within a defined SLA (cascade via `ON DELETE CASCADE`), keeping only legally required audit records.
- **Access and visibility:** children's data is visible only to the child, active linked guardians, assigned teachers, and admins under audit — never to unrelated users.
- **Governance:** publish a plain-language privacy notice, name a data-protection contact/DPO, and maintain an incident-response process aligned with NDPA 2023 and NDPC guidance.

---

## 6. User-role functionality

| Role | Capabilities delivered |
|---|---|
| **Administrator** | Manage students, teachers, parents; approve/reject teacher applications (audited); manage classes/subjects/topics/questions/exams; publish content; view performance and platform reports; manage settings; create admin accounts; revoke links/access. |
| **Teacher** | Register → pending → approved → log in; manage permitted learning materials; create/edit questions and examinations **within authorized classes/subjects**; view performance for students in assigned classes. |
| **Student** | Register/login on any device; browse assigned class→subject→topic; practice, take examinations, submit, receive graded results; view history, progress, badges. |
| **Parent** | Register/login; securely link to child accounts; view permitted academic progress and examination results only. |

Teacher scoping uses `teacher_class_assignments`; the server enforces scope on question/exam writes and student reads. Parent reads are restricted to active links. All enforcement is server-side.

---

## 7. Migration strategy (localStorage → PostgreSQL)

1. **Freeze and export.** Provide an admin/developer export tool that dumps every `STORAGE_KEYS.*` value to JSON. This reads existing data only; no source changes are required to run it.
2. **Classify data.** Separate synthetic/demo records (mark `is_demo = true` or discard) from any real accounts. Rehash any plaintext legacy passwords or force reset; preserve bcrypt hashes and upgrade to Argon2id on next login.
3. **Transform.** Keep slug IDs for classes/subjects/topics. Build an `old_id → new_uuid` map for users/questions/exams/attempts/answers and rewrite all cross-references through it. Split flat `users` into `users` + role profile tables; map `assignedClassIds`, `linkedStudentIds`, and `parentId` into `teacher_class_assignments` / `parent_student_links`. Convert `teacher_applications`, `exam_questions`, `examination_topics` (from each exam's `topicIds` array), and `studentProgress { studentId: {...} }` (→ `progress` rows + `student_stats`; `recentActivities` prefer derived from attempts). Derive teacher approval state solely into `teacher_applications.status`.
4. **Load order (respect FKs).** classes → subjects → topics → users → profiles → teacher_applications → assignments → parent_links → questions → examinations → examination_topics → exam_questions → progress/stats → attempts → answers.
5. **Validate.** Row-count parity vs. export, FK/orphan checks, scoring spot-checks, checksum of an anonymized sample. Run against **staging** first.
6. **Cut over.** Switch the frontend to the API; archive the localStorage export; keep a rollback window before decommissioning demo mode.
7. **Never** import real plaintext passwords into production; require a secure reset flow.

Migration uses the **direct (non-pooled) connection** (`DIRECT_URL`) via Prisma, and is executed as part of the forward-only migration/recovery procedure in §10.5.

---

## 8. Implementation phases

Each phase lists files (illustrative targets), features, dependencies, risks, tests, and completion criteria.

### Phase 1 — Restore build and green baseline (no behavior change)

- **Files:** `src/App.jsx`; `src/pages/admin/{AdminUserManagement,AdminQuestionForm,AdminExaminationManagement}.jsx`; add stubs or remove imports/routes for the 7 missing pages; register `Class/Subject/Topic` routes or remove orphaned links; fix `${ROUTES.*_DETAIL}/${id}` link construction; fix lint (unused vars, `navigate`-in-render).
- **Features:** none new; restore a compiling, lint-clean, deployable SPA.
- **Dependencies:** none new. Decide **stub vs. delete** for missing pages (must confirm intent).
- **Risks:** touching work-in-progress files; accidental behavior change.
- **Tests:** `npm run build` green; `npm run lint` green; route smoke navigation.
- **Completion criteria:** clean build + lint; CI deploy succeeds; every registered route renders (stubs allowed).

### Phase 2 — Backend and database foundation

- **Files:** `server/` scaffold (Express + TS), `prisma/schema.prisma` + initial migration, dedicated Supabase project (separate from other projects), private storage bucket(s), `src/api/*` client + TanStack Query, `.env.example`, export tool, `scripts/import-to-db.ts`.
- **Features:** schema (§4), seed curriculum from existing `src/data/*`, health check, error/log middleware, Prisma client with pooled/direct URLs (§4.8), signed-URL storage helpers.
- **Dependencies:** express, typescript, zod, `@prisma/client`, prisma, argon2, cookie-parser, helmet, express-rate-limit, pino, `@supabase/supabase-js`, TanStack Query.
- **Risks:** pooler/SSL configuration; migration ordering; storage policy mistakes.
- **Tests:** migration up on clean DB; FK integrity; seed idempotency; export→import round-trip on staging; verify runtime uses pooled URL and migrations use direct URL.
- **Completion criteria:** API reachable; DB seeded; migrations reproducible; backups configured and a restore verified.

### Phase 3 — Authentication and role-based authorization

- **Files:** `modules/auth/*`, `modules/users/*`, `middleware/{authenticate,authorize,validate,csrf,rateLimit,audit}`, `sessions` + token tables; replace `AuthContext`/`useAuth` with API-backed host-only cookie sessions; move `password.js` server-side; remove demo login (dev-gated).
- **Features:** register/login/logout, session rotation, email verification, password reset, Argon2id (+ bcrypt upgrade), session-bound CSRF, strict credentialed CORS for direct callers, RBAC, audit.
- **Dependencies:** Phases 1–2.
- **Risks:** cookie/CSRF/CORS misconfiguration; session rotation bugs.
- **Tests:** role × endpoint matrix; 401/403; session expiry/rotation; CSRF rejection; rate-limit; cookie attributes assert `HttpOnly`, `Secure`, `SameSite=Lax`, **no `Domain`**.
- **Completion criteria:** no credentials/roles in `localStorage`; server rejects cross-role access; audit rows written; cookie is host-only.

### Phase 4 — Administrator functionality

- **Files:** rebuild the 3 corrupted admin pages; new `AdminExaminationForm`, `AdminReports`; admin API modules (users, curriculum, questions, exams, reports, settings); consolidate duplicate teacher-application screens.
- **Features:** full admin CRUD + publish + reports + settings + create-admin, all persisted server-side.
- **Dependencies:** Phases 2–3; recharts retained.
- **Risks:** scope creep; destructive actions need confirmations + audit.
- **Tests:** CRUD integration tests; permission tests; report correctness; audit coverage.
- **Completion criteria:** admins fully manage content/users; no stub buttons; every action persisted and audited.

### Phase 5 — Teacher registration, approval, and dashboard

- **Files:** `TeacherRegisterPage` → API; approval UI; teacher dashboard (replace placeholder); scoped materials/questions/exams; `teacher_class_assignments` enforcement.
- **Features:** register → pending → approve → login; scoped authoring; scoped student performance.
- **Dependencies:** Phases 2–4.
- **Risks:** approval race conditions (single authoritative `teacher_applications.status`; decide inside a transaction); scope leakage.
- **Tests:** application lifecycle; scoped access negative tests; approval audit; assert no divergent teacher approval copies exist.
- **Completion criteria:** pending teacher blocked; approved teacher limited to assigned scope.

### Phase 6 — Student practice, examinations, results, and progress

- **Files:** create the 7 missing pages (`StudentPracticePage`, `StudentChallengePage`, `StudentExamPage`, `StudentResultsPage`, `StudentHistoryPage`; register selection routes); rewrite `useStudentAttempts`/`useStudentProgress` to the API; server-side grading; progress/badge updates.
- **Features:** practice, timed exams, submit, auto-grade, results, history, progress/mastery, achievements. Exam delivery is answer-key-free: the browser never receives `correct_answer`/`explanation`; grading is server-side against stored keys; each attempt freezes an `attempt_snapshot`; submissions are idempotent; one active attempt per student/mode is enforced.
- **Dependencies:** Phases 2–3; grading service; TanStack Query.
- **Risks:** scoring accuracy; cheating (single active attempt via partial unique index, server-side timing); answer-key leakage; duplicate submission (idempotency key); performance.
- **Tests:** grading unit tests (all question types); attempt lifecycle; resume; history; progress math; no answer keys in exam payloads; idempotent duplicate submission; snapshot immutability; single-active-attempt constraint; load test.
- **Completion criteria:** end-to-end practice and exam flows produce correct, persisted results on any device.

### Phase 7 — Parent accounts and student linking

- **Files:** parent register/login; link request/approve/revoke flow; parent dashboard (replace placeholder); authorization for linked students.
- **Features:** secure parent↔child linking (single-use hashed codes with expiry, guardian/school-admin approval, rate limiting); read-only permitted progress/results.
- **Dependencies:** Phases 2–3.
- **Risks:** over-broad access; link enumeration/abuse (rate-limit + generic responses + hashed single-use codes); self-approval.
- **Tests:** link approval lifecycle; unauthorized-parent denial; revocation; audit; expired/used code replay rejection; rate-limit enforcement; self-approval denial.
- **Completion criteria:** parents see only approved children's permitted data.

### Phase 8 — Testing, security review, performance, deployment, and backups

- **Files:** CI pipeline (typecheck + lint + unit + API integration + E2E), Vercel proxy function/config, Render service config + release command, Sentry config, backup/restore runbooks, docs.
- **Features:** full test pyramid, OWASP review, load testing, observability, backups + restore drills, secret management, production deploy. NDPA 2023 compliance review covering guardian consent, data minimization, retention/deletion, and processor agreements.
- **Dependencies:** all prior phases.
- **Risks:** cost; backup restore gaps; residual vulnerabilities; child-data compliance gaps.
- **Tests:** E2E, authorization matrix, dependency audit, ZAP baseline, k6, axe; restore drill; consent/export/deletion flows.
- **Completion criteria:** green CI, security sign-off, documented SLOs/backups, production live with rollback plan.

---

## 9. Testing strategy

- **Unit:** Vitest + React Testing Library for components/hooks; unit tests for grading, validators (zod), and services.
- **API/DB integration:** Supertest against a staging Postgres; transactional test isolation; per-role × per-resource authorization matrix.
- **Contract:** typed client + zod schemas to prevent drift between frontend, API, and Prisma.
- **E2E:** Playwright for each role's critical journeys (register → approve → login → practice → exam → result; parent link → view).
- **Security:** authorization negative tests, CSRF/cookie-attribute assertions, rate-limit tests, dependency scanning, secrets scanning, OWASP ZAP baseline.
- **Performance:** k6 for exam submit/list endpoints; Lighthouse for frontend.
- **Accessibility:** axe in CI; keyboard checks.
- **CI gate:** typecheck → lint → unit → integration → E2E → build. No deployment on red.

---

## 10. Deployment strategy

### 10.1 Topology

- **Frontend:** Vercel, custom domain `app.<domain>`, with a same-origin `/api/*` proxy to the backend (required for host-only cookies; see §3.2 and §10.6).
- **Backend:** Render web service, custom domain `api.<domain>`, release command runs forward-only `prisma migrate deploy` (§10.5).
- **Database:** dedicated Supabase Postgres project (Prod) + separate Staging project.
- **Storage:** Supabase Storage, private buckets, backend-authorized signed URLs (§10.4).
- **Environments:** `dev` → `staging` (mirrors prod, anonymized/seed data) → `prod`, with separate secrets.

### 10.2 Session cookie configuration (host-only)

- No `Domain` attribute on the cookie; `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`.
- Served same-origin through the Vercel proxy so the cookie is stored host-only on the app host.
- Rotation and revocation via the `sessions` table.

### 10.3 CORS and CSRF

- Browser traffic is same-origin via the proxy; strict credentialed CORS is configured on the API only for legitimate direct callers (exact-origin allowlist, `credentials: true`, `Vary: Origin`, no wildcard).
- Session-bound CSRF: state-changing requests require `X-CSRF-Token` matching the token bound to the current session (§5.2).

### 10.4 Backend-authorized Supabase Storage access (correction)

- Supabase Storage keys/service-role credentials exist **only** on the backend.
- Buckets are **private**; the browser never receives direct storage credentials.
- After authenticating and authorizing the user, the backend issues **short-lived signed upload/download URLs** scoped to a deterministic object path (e.g., `materials/<teacherId>/...`, `questions/<questionId>/...`).
- Access checks are repeated for each signed-URL issuance; URLs expire quickly; downloads are audited.
- Optional storage-level policies may be added later for defense-in-depth, but the backend remains the authority.

### 10.5 Forward-only production migrations and recovery (correction)

- **Forward-only:** production migrations are applied with `prisma migrate deploy`; applied migrations are **never edited** and there is no reliance on down-migrations in production.
- **Schema evolution pattern:** use **expand → migrate data → contract** for breaking changes (add new columns/tables, backfill, switch reads/writes, then remove old structures in a later release).
- **Migration connection:** use the **direct** connection (`DIRECT_URL`), never the transaction pooler.
- **Review:** every migration is reviewed, tested on staging against a production-like snapshot, and applied as a distinct release step before new application code depends on it.
- **Recovery:** rely on Supabase **Point-in-Time Recovery** and daily logical dumps. If a forward migration fails or is faulty, recover by restoring to a PITR checkpoint or restoring a dump into a replacement instance, then shipping a **new forward migration** to correct state. Roll back application code via Render's previous deploy; roll back the database via PITR/restore. Document RTO/RPO and run quarterly restore drills.

### 10.6 Vercel preview authentication strategy (correction)

- **Same-origin proxy per environment:** preview deployments proxy `/api/*` through a Vercel function/route to the **staging** backend, selected by environment (`API_ORIGIN` scoped to Vercel Preview). This preserves **host-only cookies** on each preview host and avoids cross-site cookie problems.
- **No production data or credentials in previews:** previews point only at staging backend + staging database with seeded/test accounts.
- **Deployment Protection:** enable Vercel Deployment Protection (password or SSO) so previews are reachable only by the team/testers.
- **Auth behavior:** login works normally against staging; seeded test users exist per role; the demo role-switcher remains dev-only and is never enabled in preview/preview-facing flows.
- **If direct (non-proxied) API calls are ever used from previews:** add the exact preview origins to the strict CORS allowlist (no wildcard) and require credentials; the proxy is still preferred to keep cookies host-only.
- **Environment variables:** `VITE_API_URL` is left empty so the frontend uses relative `/api`; the proxy target is configured server-side per Vercel environment.

### 10.7 Completed estimated hosting and service costs (correction)

Estimates in USD; verify against current provider pricing. Assumes a low-traffic launch scaling to modest growth.

| Service | Purpose | Early / MVP | Growth / low-scale production |
|---|---|---|---|
| Vercel | Frontend hosting + proxy | $0 (Hobby) | $20/mo (Pro) |
| Render | Backend web service | $7/mo (Starter) | $25–$32/mo (Standard; + worker if needed) |
| Supabase | Postgres + Storage | $0 (Free) | $25/mo (Pro) |
| Supabase PITR (optional) | Point-in-time recovery | — | ~$100/mo add-on (if enabled) |
| Domain | Custom domain | ~$12/yr (~$1/mo) | ~$12/yr |
| Sentry | Error monitoring | $0 (Developer) | ~$26/mo (Team) |
| Resend/Postmark | Transactional email | $0 (free tier) | ~$20/mo |
| Upstash Redis (optional) | Distributed rate limiting | $0 (free tier) | ~$10/mo |
| **Approx. monthly total** | | **~$8/mo** | **~$125–$235/mo** (higher with PITR) |

Notes: Render free tier sleeps (cold starts), so Starter is recommended for a live product. Supabase Pro includes daily backups; PITR is a paid add-on. Actual costs scale with usage/egress and instance sizing.

### 10.8 Backups, observability, secrets

- **Backups:** Supabase PITR + daily logical dumps, 30–90 day retention, encrypted; quarterly restore drills; documented RTO/RPO.
- **Observability:** Sentry (frontend + backend), pino structured logs, uptime checks, audit-log retention.
- **Secrets:** platform vault/CI secrets only (Vercel env, Render env); never committed; rotate the legacy admin bootstrap out of the client.

---

## 11. Risks and priorities

**Priority order:** P1 build/corruption → P2 architecture/DB → P3 auth/RBAC → P4–P7 features → P8 hardening.

| Risk | Impact | Mitigation |
|---|---|---|
| Broken build / corrupted files delay everything | High | Phase 1 first; confirm stub-vs-delete intent |
| Scope creep vs. preserved UI | Medium | Freeze design; reuse components; stub-then-fill |
| Security regressions | High | Backend-authoritative RBAC, session-bound CSRF, host-only cookies, authorization test matrix, Phase 8 review |
| Cookie/CORS/CSRF misconfiguration | High | Same-origin proxy for host-only cookies; strict CORS for direct callers; attribute/CSRF tests |
| Migration data loss | High | Staging dry runs, validation, archived export, PITR/restore, forward-only procedure |
| Failed forward migration | High | Expand/contract pattern, direct-connection migrations, PITR recovery, code rollback via Render |
| Storage over-exposure | High | Private buckets, backend-issued short-lived signed URLs, audit |
| Preview environment leakage | Medium | Staging-only data, Deployment Protection, env-scoped proxy |
| Parent-link abuse | Medium | Explicit guardian/school-admin approval + single-use hashed codes + rate limiting + backend scope checks |
| Exam integrity | Medium | Server-side timing/grading, answer-key-free payloads, attempt snapshots, idempotent submission, single active attempt |
| Child-data compliance (NDPA 2023) | High | Guardian consent records, data minimization, retention/deletion SLAs, processor agreements, Phase 8 compliance review |
| Ops burden/cost | Medium | Managed services; completed cost model (§10.7) |
| Environment drift | Low | Align Node on LTS (20/22) locally + CI; remove hardcoded base path |

---

## Appendix A — Verification status

See §0. Verified findings are evidence-based (file references and build/lint output). Assumptions are explicitly listed and should be confirmed before implementation.

---

## Appendix B — Preserve vs. rebuild inventory

**Reuse as-is (mostly):** `src/styles/*` (tokens/global), `src/layouts/*`, `src/components/ui/*`, `src/components/illustrations/*`, `src/components/auth/*` (as UX guards), public pages, page shells, forms/validation UI, brand and assets.

**Reuse UI, replace internals:** `AuthContext`, `useAuth`, `useQuestions`, `useExaminations`, `useStudentProgress`, `useStudentAttempts`, `useCurriculum` → API-backed, preserving public function signatures to minimize page churn.

**Rebuild/replace:** the 7 missing pages, admin exam form + reports, parent and teacher dashboards, `password.js` (server-only), admin bootstrap, demo role-switcher (dev-only).

**Remove:** plaintext password fallback, client-side credentials/roles, `resetDemoData` for non-dev, localStorage data schemas.

---

*This document is the approved roadmap. Creating it does not alter application source, packages, environment variables, database configuration, deployment state, or Git history.*
