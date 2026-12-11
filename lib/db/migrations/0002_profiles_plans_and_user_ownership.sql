-- FitGenie AI Phase 3: persistent profiles, saved plans, and user ownership.
-- Existing anonymous rows are preserved. NOT VALID checks existing rows later,
-- while PostgreSQL enforces the FK for all new writes immediately.

CREATE TABLE IF NOT EXISTS user_profiles (
  user_id varchar PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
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

CREATE TABLE IF NOT EXISTS saved_plans (
  id varchar(36) PRIMARY KEY,
  user_id varchar NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_type varchar(30) NOT NULL,
  input jsonb NOT NULL,
  result jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS saved_plans_user_created_idx ON saved_plans(user_id, created_at DESC);

ALTER TABLE workout_sessions
  ALTER COLUMN user_session_id TYPE varchar USING user_session_id::varchar;
ALTER TABLE progress
  ALTER COLUMN session_id TYPE varchar USING session_id::varchar;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'workout_sessions_user_id_fkey') THEN
    ALTER TABLE workout_sessions
      ADD CONSTRAINT workout_sessions_user_id_fkey
      FOREIGN KEY (user_session_id) REFERENCES users(id) ON DELETE CASCADE NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'progress_user_id_fkey') THEN
    ALTER TABLE progress
      ADD CONSTRAINT progress_user_id_fkey
      FOREIGN KEY (session_id) REFERENCES users(id) ON DELETE CASCADE NOT VALID;
  END IF;
END $$;
