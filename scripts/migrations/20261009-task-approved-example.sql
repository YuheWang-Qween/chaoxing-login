-- Apply to both develop and product before deploying the example review feature.
-- Existing tasks remain compatible (NULL keeps their built-in reference examples).
BEGIN;
ALTER TABLE public.project_tasks ADD COLUMN IF NOT EXISTS approved_example jsonb;
COMMENT ON COLUMN public.project_tasks.approved_example IS 'AI example approved by teacher: example, reviewedBy, reviewedAt, source';
COMMIT;
NOTIFY pgrst, 'reload schema';
