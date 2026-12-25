-- Safely rename TESTER to QA_ENGINEER in Role (if TESTER still exists), or ensure QA_ENGINEER exists
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_enum e
        JOIN pg_type t ON t.oid = e.enumtypid
        WHERE t.typname = 'Role' AND e.enumlabel = 'TESTER'
    ) THEN
        ALTER TYPE "Role" RENAME VALUE 'TESTER' TO 'QA_ENGINEER';
    ELSIF NOT EXISTS (
        SELECT 1 FROM pg_enum e
        JOIN pg_type t ON t.oid = e.enumtypid
        WHERE t.typname = 'Role' AND e.enumlabel = 'QA_ENGINEER'
    ) THEN
        ALTER TYPE "Role" ADD VALUE 'QA_ENGINEER';
    END IF;
END $$;

-- Safely rename TESTER to QA_ENGINEER in ProjectRole (if TESTER still exists), or ensure QA_ENGINEER exists
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_enum e
        JOIN pg_type t ON t.oid = e.enumtypid
        WHERE t.typname = 'ProjectRole' AND e.enumlabel = 'TESTER'
    ) THEN
        ALTER TYPE "ProjectRole" RENAME VALUE 'TESTER' TO 'QA_ENGINEER';
    ELSIF NOT EXISTS (
        SELECT 1 FROM pg_enum e
        JOIN pg_type t ON t.oid = e.enumtypid
        WHERE t.typname = 'ProjectRole' AND e.enumlabel = 'QA_ENGINEER'
    ) THEN
        ALTER TYPE "ProjectRole" ADD VALUE 'QA_ENGINEER';
    END IF;
END $$;

-- Add UI_UX_DEVELOPER to both enums
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'UI_UX_DEVELOPER';
ALTER TYPE "ProjectRole" ADD VALUE IF NOT EXISTS 'UI_UX_DEVELOPER';

-- CreateTable: employees
CREATE TABLE IF NOT EXISTS "employees" (
    "id" TEXT NOT NULL,
    "employee_id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "user_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "employees_pkey" PRIMARY KEY ("id")
);

-- CreateTable: role_codes
CREATE TABLE IF NOT EXISTS "role_codes" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "employee_id" TEXT NOT NULL,

    CONSTRAINT "role_codes_pkey" PRIMARY KEY ("id")
);

-- CreateTable: id_sequences
CREATE TABLE IF NOT EXISTS "id_sequences" (
    "key" TEXT NOT NULL,
    "next_value" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "id_sequences_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "employees_employee_id_key" ON "employees"("employee_id");
CREATE UNIQUE INDEX IF NOT EXISTS "employees_email_key" ON "employees"("email");
CREATE UNIQUE INDEX IF NOT EXISTS "employees_user_id_key" ON "employees"("user_id");

CREATE UNIQUE INDEX IF NOT EXISTS "role_codes_code_key" ON "role_codes"("code");
CREATE INDEX IF NOT EXISTS "role_codes_employee_id_is_active_idx" ON "role_codes"("employee_id", "is_active");
CREATE UNIQUE INDEX IF NOT EXISTS "role_codes_employee_id_role_key" ON "role_codes"("employee_id", "role");

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'employees_user_id_fkey') THEN
        ALTER TABLE "employees" ADD CONSTRAINT "employees_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'role_codes_employee_id_fkey') THEN
        ALTER TABLE "role_codes" ADD CONSTRAINT "role_codes_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- Seed ID sequence counters
INSERT INTO "id_sequences" ("key", "next_value") VALUES
    ('EMP', 1),
    ('ADM', 1),
    ('PM', 1),
    ('DEV', 1),
    ('QA', 1),
    ('UIUX', 1)
ON CONFLICT ("key") DO NOTHING;

-- Migrate any existing TST- role codes to QA-
UPDATE "role_codes"
SET "code" = 'QA-' || SUBSTRING("code" FROM 5)
WHERE "code" LIKE 'TST-%';
