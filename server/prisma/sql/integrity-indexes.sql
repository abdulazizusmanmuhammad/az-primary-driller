-- Prisma cannot express partial unique indexes in schema.prisma.
-- Apply this after the generated initial migration.

CREATE UNIQUE INDEX IF NOT EXISTS attempts_one_active_per_mode
  ON attempts (student_id, mode)
  WHERE status = 'in_progress';
