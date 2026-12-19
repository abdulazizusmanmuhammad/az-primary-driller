-- Weekly learning platform: academic calendar, topic content, tests, mocks, progress, live classes.

-- AlterEnum
ALTER TYPE "attempt_mode" ADD VALUE IF NOT EXISTS 'topic_mock';
ALTER TYPE "question_type" ADD VALUE IF NOT EXISTS 'fill_blank';
ALTER TYPE "notification_type" ADD VALUE IF NOT EXISTS 'topic';
ALTER TYPE "notification_type" ADD VALUE IF NOT EXISTS 'test';
ALTER TYPE "notification_type" ADD VALUE IF NOT EXISTS 'mock';
ALTER TYPE "notification_type" ADD VALUE IF NOT EXISTS 'live_class';

-- AlterTable
ALTER TABLE "topics"
  ADD COLUMN "week_number" INTEGER,
  ADD COLUMN "release_date" TIMESTAMPTZ(6),
  ADD COLUMN "is_published" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "release_notified_at" TIMESTAMPTZ(6);

-- Existing curriculum topics are available immediately in week 1 so they do not flood notifications.
UPDATE "topics"
SET "week_number" = 1,
    "release_date" = COALESCE("created_at", CURRENT_TIMESTAMP),
    "release_notified_at" = CURRENT_TIMESTAMP
WHERE "week_number" IS NULL;

ALTER TABLE "questions"
  ADD COLUMN "practice_test_id" UUID,
  ADD COLUMN "topic_mock_id" UUID;

ALTER TABLE "attempts"
  ADD COLUMN "practice_test_id" UUID,
  ADD COLUMN "topic_mock_id" UUID;

ALTER TABLE "class_sessions"
  ADD COLUMN "meeting_platform" TEXT;

-- CreateTable
CREATE TABLE "academic_sessions" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "academic_sessions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "academic_terms" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "week_count" INTEGER NOT NULL DEFAULT 12,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "academic_terms_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "topic_notes" (
    "id" UUID NOT NULL,
    "topic_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "examples" JSONB,
    "important_points" JSONB,
    "image_url" TEXT,
    "is_published" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "topic_notes_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "practice_tests" (
    "id" UUID NOT NULL,
    "topic_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "instructions" TEXT,
    "duration_minutes" INTEGER,
    "required_for_mock" BOOLEAN NOT NULL DEFAULT true,
    "is_published" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "practice_tests_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "topic_mocks" (
    "id" UUID NOT NULL,
    "topic_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "instructions" TEXT,
    "duration_minutes" INTEGER NOT NULL DEFAULT 20,
    "passing_score" INTEGER NOT NULL DEFAULT 50,
    "is_published" BOOLEAN NOT NULL DEFAULT true,
    "created_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "topic_mocks_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "topic_progress" (
    "student_id" UUID NOT NULL,
    "topic_id" TEXT NOT NULL,
    "notes_read_at" TIMESTAMPTZ(6),
    "tests_completed_at" TIMESTAMPTZ(6),
    "mock_unlocked_at" TIMESTAMPTZ(6),
    "mock_completed_at" TIMESTAMPTZ(6),
    "completed_at" TIMESTAMPTZ(6),
    "best_mock_score" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "topic_progress_pkey" PRIMARY KEY ("student_id", "topic_id")
);

-- Indexes
CREATE INDEX "topics_class_id_subject_id_week_number_idx" ON "topics"("class_id", "subject_id", "week_number");
CREATE INDEX "questions_practice_test_id_idx" ON "questions"("practice_test_id");
CREATE INDEX "questions_topic_mock_id_idx" ON "questions"("topic_mock_id");
CREATE INDEX "attempts_practice_test_id_idx" ON "attempts"("practice_test_id");
CREATE INDEX "attempts_topic_mock_id_idx" ON "attempts"("topic_mock_id");
CREATE INDEX "academic_terms_session_id_idx" ON "academic_terms"("session_id");
CREATE UNIQUE INDEX "academic_terms_session_id_name_key" ON "academic_terms"("session_id", "name");
CREATE INDEX "topic_notes_topic_id_sort_order_idx" ON "topic_notes"("topic_id", "sort_order");
CREATE INDEX "practice_tests_topic_id_sort_order_idx" ON "practice_tests"("topic_id", "sort_order");
CREATE UNIQUE INDEX "topic_mocks_topic_id_key" ON "topic_mocks"("topic_id");
CREATE INDEX "topic_progress_topic_id_idx" ON "topic_progress"("topic_id");

-- Foreign keys
ALTER TABLE "academic_terms" ADD CONSTRAINT "academic_terms_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "academic_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "topic_notes" ADD CONSTRAINT "topic_notes_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "topics"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "topic_notes" ADD CONSTRAINT "topic_notes_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "practice_tests" ADD CONSTRAINT "practice_tests_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "topics"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "practice_tests" ADD CONSTRAINT "practice_tests_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "topic_mocks" ADD CONSTRAINT "topic_mocks_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "topics"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "topic_mocks" ADD CONSTRAINT "topic_mocks_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "topic_progress" ADD CONSTRAINT "topic_progress_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "topic_progress" ADD CONSTRAINT "topic_progress_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "topics"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "questions" ADD CONSTRAINT "questions_practice_test_id_fkey" FOREIGN KEY ("practice_test_id") REFERENCES "practice_tests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "questions" ADD CONSTRAINT "questions_topic_mock_id_fkey" FOREIGN KEY ("topic_mock_id") REFERENCES "topic_mocks"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_practice_test_id_fkey" FOREIGN KEY ("practice_test_id") REFERENCES "practice_tests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_topic_mock_id_fkey" FOREIGN KEY ("topic_mock_id") REFERENCES "topic_mocks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Seed active academic calendar based on the current week.
INSERT INTO "academic_sessions" ("id", "name", "start_date", "end_date", "is_active", "updated_at")
VALUES (
  gen_random_uuid(),
  '2026/2027 Academic Session',
  date_trunc('week', CURRENT_DATE)::date,
  (date_trunc('week', CURRENT_DATE)::date + INTERVAL '1 year' - INTERVAL '1 day')::date,
  true,
  CURRENT_TIMESTAMP
);

INSERT INTO "academic_terms" ("id", "session_id", "name", "start_date", "end_date", "week_count", "is_active", "updated_at")
SELECT
  gen_random_uuid(),
  s."id",
  'First Term',
  date_trunc('week', CURRENT_DATE)::date,
  (date_trunc('week', CURRENT_DATE)::date + INTERVAL '12 weeks' - INTERVAL '1 day')::date,
  12,
  true,
  CURRENT_TIMESTAMP
FROM "academic_sessions" s
WHERE s."is_active" = true;
