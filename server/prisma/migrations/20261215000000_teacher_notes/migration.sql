-- AlterEnum
ALTER TYPE "notification_type" ADD VALUE IF NOT EXISTS 'note';

-- CreateEnum
CREATE TYPE "note_status" AS ENUM ('draft', 'published');

-- CreateEnum
CREATE TYPE "note_audience" AS ENUM ('class', 'student');

-- CreateTable
CREATE TABLE "teacher_notes" (
    "id" UUID NOT NULL,
    "teacher_id" UUID NOT NULL,
    "class_id" TEXT NOT NULL,
    "subject_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "status" "note_status" NOT NULL DEFAULT 'draft',
    "audience_type" "note_audience" NOT NULL DEFAULT 'class',
    "target_student_id" UUID,
    "published_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "teacher_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "teacher_note_recipients" (
    "id" UUID NOT NULL,
    "note_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "read_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "teacher_note_recipients_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "teacher_notes_teacher_id_created_at_idx" ON "teacher_notes"("teacher_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "teacher_notes_class_id_subject_id_status_idx" ON "teacher_notes"("class_id", "subject_id", "status");

-- CreateIndex
CREATE INDEX "teacher_notes_target_student_id_idx" ON "teacher_notes"("target_student_id");

-- CreateIndex
CREATE UNIQUE INDEX "teacher_note_recipients_note_id_student_id_key" ON "teacher_note_recipients"("note_id", "student_id");

-- CreateIndex
CREATE INDEX "teacher_note_recipients_student_id_created_at_idx" ON "teacher_note_recipients"("student_id", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "teacher_notes" ADD CONSTRAINT "teacher_notes_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teacher_notes" ADD CONSTRAINT "teacher_notes_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teacher_notes" ADD CONSTRAINT "teacher_notes_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teacher_notes" ADD CONSTRAINT "teacher_notes_target_student_id_fkey" FOREIGN KEY ("target_student_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teacher_note_recipients" ADD CONSTRAINT "teacher_note_recipients_note_id_fkey" FOREIGN KEY ("note_id") REFERENCES "teacher_notes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teacher_note_recipients" ADD CONSTRAINT "teacher_note_recipients_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
