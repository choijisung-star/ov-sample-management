BEGIN;
ALTER TABLE public.inventory ADD COLUMN IF NOT EXISTS release_date date;
COMMIT;
NOTIFY pgrst, 'reload schema';
