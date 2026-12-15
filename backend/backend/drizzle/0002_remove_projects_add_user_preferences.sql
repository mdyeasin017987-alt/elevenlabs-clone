ALTER TABLE "tts_generations" DROP CONSTRAINT IF EXISTS "tts_generations_project_id_projects_id_fk";
ALTER TABLE "tts_generations" DROP COLUMN IF EXISTS "project_id";
DROP TABLE IF EXISTS "projects";
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "workspace_name" varchar(120);
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "preferences" jsonb DEFAULT '{}'::jsonb NOT NULL;
