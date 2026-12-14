CREATE TABLE public.profiles (
  id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '',
  college text NOT NULL DEFAULT '',
  course text NOT NULL DEFAULT '',
  year text NOT NULL DEFAULT '',
  semester text NOT NULL DEFAULT '',
  subjects text[] NOT NULL DEFAULT '{}',
  difficulty text NOT NULL DEFAULT 'beginner' CHECK (difficulty IN ('beginner','intermediate','advanced')),
  daily_goal_minutes integer NOT NULL DEFAULT 60 CHECK (daily_goal_minutes BETWEEN 5 AND 720),
  reminders_enabled boolean NOT NULL DEFAULT true,
  reminder_time text NOT NULL DEFAULT '19:00',
  theme text NOT NULL DEFAULT 'light' CHECK (theme IN ('light','dark')),
  leaderboard_opt_in boolean NOT NULL DEFAULT false,
  onboarded boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students manage own profile" ON public.profiles FOR ALL TO authenticated
  USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));

CREATE TABLE public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  subject text NOT NULL,
  topic text NOT NULL,
  due_date date NOT NULL,
  due_time text,
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high')),
  completed boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tasks_user_due_idx ON public.tasks (user_id, due_date);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasks TO authenticated;
GRANT ALL ON public.tasks TO service_role;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students manage own tasks" ON public.tasks FOR ALL TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

CREATE TABLE public.timetable_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  day smallint NOT NULL CHECK (day BETWEEN 1 AND 6),
  subject text NOT NULL,
  start_time text NOT NULL,
  end_time text NOT NULL,
  room text NOT NULL DEFAULT '',
  reminder boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX timetable_entries_user_day_idx ON public.timetable_entries (user_id, day);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.timetable_entries TO authenticated;
GRANT ALL ON public.timetable_entries TO service_role;
ALTER TABLE public.timetable_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students manage own timetable" ON public.timetable_entries FOR ALL TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

CREATE TABLE public.exams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL,
  subject text NOT NULL,
  exam_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX exams_user_date_idx ON public.exams (user_id, exam_date);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.exams TO authenticated;
GRANT ALL ON public.exams TO service_role;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students manage own exams" ON public.exams FOR ALL TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

CREATE TABLE public.notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  subject text NOT NULL,
  title text NOT NULL,
  content text NOT NULL DEFAULT '',
  is_difficult boolean NOT NULL DEFAULT false,
  revision_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notes_user_updated_idx ON public.notes (user_id, updated_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notes TO authenticated;
GRANT ALL ON public.notes TO service_role;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students manage own notes" ON public.notes FOR ALL TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

CREATE TABLE public.study_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  kind text NOT NULL CHECK (kind IN ('task','focus','quiz','revision')),
  activity_date date NOT NULL,
  minutes integer NOT NULL DEFAULT 0 CHECK (minutes BETWEEN 0 AND 240),
  xp integer NOT NULL DEFAULT 0 CHECK (xp BETWEEN 0 AND 100),
  detail text NOT NULL DEFAULT '',
  ref_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX study_activities_user_date_idx ON public.study_activities (user_id, activity_date DESC);
CREATE INDEX study_activities_ref_idx ON public.study_activities (ref_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.study_activities TO authenticated;
GRANT ALL ON public.study_activities TO service_role;
ALTER TABLE public.study_activities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students manage own activity" ON public.study_activities FOR ALL TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

CREATE TABLE public.quiz_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  week_key text NOT NULL,
  difficulty text NOT NULL,
  score integer NOT NULL CHECK (score BETWEEN 0 AND 10),
  total integer NOT NULL DEFAULT 10,
  answers jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, week_key)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quiz_attempts TO authenticated;
GRANT ALL ON public.quiz_attempts TO service_role;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students manage own quiz attempts" ON public.quiz_attempts FOR ALL TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

CREATE VIEW public.study_days WITH (security_invoker = true) AS
  SELECT user_id, activity_date,
    sum(xp)::integer AS xp,
    sum(minutes)::integer AS minutes,
    (count(*) FILTER (WHERE kind = 'task'))::integer AS tasks,
    (count(*) FILTER (WHERE kind = 'focus'))::integer AS focus_sessions,
    (count(*) FILTER (WHERE kind = 'quiz'))::integer AS quizzes,
    (count(*) FILTER (WHERE kind = 'revision'))::integer AS revisions
  FROM public.study_activities
  GROUP BY user_id, activity_date;
GRANT SELECT ON public.study_days TO authenticated;
GRANT ALL ON public.study_days TO service_role;

CREATE FUNCTION public.get_leaderboard()
RETURNS TABLE (display_name text, xp bigint, is_me boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.name, coalesce(sum(a.xp), 0)::bigint AS xp, p.id = auth.uid()
  FROM public.profiles p
  LEFT JOIN public.study_activities a ON a.user_id = p.id
  WHERE p.leaderboard_opt_in
  GROUP BY p.id, p.name
  ORDER BY 2 DESC
  LIMIT 50
$$;
REVOKE EXECUTE ON FUNCTION public.get_leaderboard() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_leaderboard() TO authenticated, service_role;