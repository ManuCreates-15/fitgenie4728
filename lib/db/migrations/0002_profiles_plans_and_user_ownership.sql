-- FitGenie AI Phase 3: persistent profiles, saved plans, and user ownership.
-- Legacy anonymous rows are preserved; NOT VALID foreign keys enforce ownership
-- for new writes without rejecting historical rows.
CREATE TABLE IF NOT EXISTS public.user_profiles (
  user_id varchar PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  display_name text,
  height_cm real,
  weight_kg real,
  age integer,
  gender varchar(20),
  fitness_goal varchar(40),
  experience_level varchar(30),
  workout_days_per_week integer,
  diet_type varchar(30),
  daily_budget varchar(20),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.saved_plans (
  id varchar(36) PRIMARY KEY,
  user_id varchar NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  plan_type varchar(30) NOT NULL,
  input jsonb NOT NULL,
  result jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS saved_plans_user_created_idx ON public.saved_plans(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS workout_sessions_user_created_idx ON public.workout_sessions(user_session_id, created_at DESC);
CREATE INDEX IF NOT EXISTS progress_user_created_idx ON public.progress(session_id, created_at DESC);
ALTER TABLE public.workout_sessions ALTER COLUMN user_session_id TYPE varchar USING user_session_id::varchar;
ALTER TABLE public.progress ALTER COLUMN session_id TYPE varchar USING session_id::varchar;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='workout_sessions_user_id_fkey' AND conrelid='public.workout_sessions'::regclass) THEN
    ALTER TABLE public.workout_sessions ADD CONSTRAINT workout_sessions_user_id_fkey
      FOREIGN KEY (user_session_id) REFERENCES public.users(id) ON DELETE CASCADE NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='progress_user_id_fkey' AND conrelid='public.progress'::regclass) THEN
    ALTER TABLE public.progress ADD CONSTRAINT progress_user_id_fkey
      FOREIGN KEY (session_id) REFERENCES public.users(id) ON DELETE CASCADE NOT VALID;
  END IF;
END $$;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.progress ENABLE ROW LEVEL SECURITY;
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM anon, authenticated;
