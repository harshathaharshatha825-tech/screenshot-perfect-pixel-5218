import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { format, parseISO } from "date-fns";
import {
  BookOpen,
  CalendarDays,
  ChevronRight,
  Flame,
  GraduationCap,
  Quote,
  Sparkles,
  Timer,
  Trophy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { TaskRow } from "@/components/study/task-row";
import { Empty, ProgressRing, SoftCard } from "@/components/study/ui";
import { examsQuery, notesQuery, tasksQuery, timetableQuery } from "@/hooks/use-study";
import { useProfile, useSummary } from "@/hooks/use-summary";
import { daysUntil, quoteFor, weekLabel } from "@/lib/study/logic";

export const Route = createFileRoute("/_authenticated/home")({
  head: () => ({ meta: [{ title: "Home — StudyVerse" }] }),
  component: HomePage,
});

function SectionTitle({ title, to, link }: { title: string; to: "/planner" | "/exams" | "/timetable" | "/notes"; link: string }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-base font-bold">{title}</h2>
      <Link to={to} className="inline-flex items-center text-xs font-semibold text-primary">
        {link} <ChevronRight className="size-3.5" aria-hidden="true" />
      </Link>
    </div>
  );
}

function HomePage() {
  const profile = useProfile();
  const { today, streak, todayStats, attempts, totals } = useSummary();
  const { data: tasks } = useSuspenseQuery(tasksQuery);
  const { data: exams } = useSuspenseQuery(examsQuery);
  const { data: timetable } = useSuspenseQuery(timetableQuery);
  const { data: notes } = useSuspenseQuery(notesQuery);

  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const firstName = profile.name.split(" ")[0] ?? profile.name;
  const todaysTasks = tasks.filter(
    (t) =>
      (!t.completed && t.due_date <= today) ||
      (t.completed && t.completed_at !== null && format(parseISO(t.completed_at), "yyyy-MM-dd") === today),
  );
  const doneToday = todaysTasks.filter((t) => t.completed).length;
  const upcoming = exams.filter((e) => e.exam_date >= today).slice(0, 3);
  const classes = timetable.filter((c) => c.day === now.getDay());
  const revise = notes.filter((n) => n.revision_date !== null && n.revision_date <= today);
  const quiz = attempts.find((a) => a.week_key === weekLabel(now));
  const goal = profile.daily_goal_minutes;

  return (
    <div className="animate-rise space-y-5 pt-6">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{format(now, "EEEE, d MMMM")}</p>
          <h1 className="truncate text-2xl font-bold">
            {greeting}, {firstName}
          </h1>
        </div>
        <Link
          to="/progress"
          aria-label={`Streak: ${streak.current} days`}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-card px-3 py-2 text-sm font-bold shadow-soft"
        >
          <Flame className="size-4 text-warning" aria-hidden="true" />
          {streak.current} day{streak.current === 1 ? "" : "s"}
        </Link>
      </header>

      <section className="rounded-[2rem] bg-hero p-5 text-hero-foreground shadow-soft">
        <div className="flex items-center gap-4">
          <ProgressRing value={todayStats.minutes / goal}>
            <span className="text-xl font-extrabold leading-none">
              {Math.min(100, Math.round((todayStats.minutes / goal) * 100))}%
            </span>
          </ProgressRing>
          <div className="min-w-0">
            <h2 className="text-lg font-bold">Today's study</h2>
            <p className="text-sm opacity-90">
              {todayStats.minutes} of {goal} minutes · {doneToday}/{todaysTasks.length} tasks
            </p>
            <p className="mt-1 text-xs opacity-90">
              {todayStats.xp > 0
                ? `+${todayStats.xp} XP earned today`
                : "Finish a task or focus session to count today for your streak."}
            </p>
          </div>
        </div>
        <Button asChild variant="secondary" className="mt-4 h-11 w-full rounded-full">
          <Link to="/focus">
            <Timer /> Start focus timer
          </Link>
        </Button>
      </section>

      <SoftCard>
        <SectionTitle title="Today's tasks" to="/planner" link="Planner" />
        {todaysTasks.length === 0 ? (
          <Empty>Nothing due today. Add a task in the planner.</Empty>
        ) : (
          <ul className="space-y-2">
            {todaysTasks.slice(0, 5).map((t) => (
              <TaskRow key={t.id} task={t} />
            ))}
          </ul>
        )}
      </SoftCard>

      <Link to="/quiz" className="block rounded-3xl border bg-accent p-4 text-accent-foreground shadow-soft">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-card text-primary">
            <Sparkles className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold">Weekly quiz</h2>
            <p className="text-sm">
              {quiz ? `Done — you scored ${quiz.score}/10` : "10 questions are ready for this week"}
            </p>
          </div>
          <ChevronRight className="size-5 shrink-0" aria-hidden="true" />
        </div>
      </Link>

      <SoftCard>
        <SectionTitle title="Upcoming exams" to="/exams" link="All exams" />
        {upcoming.length === 0 ? (
          <Empty>No exams added yet.</Empty>
        ) : (
          <ul className="space-y-2">
            {upcoming.map((e) => {
              const left = daysUntil(e.exam_date, today);
              return (
                <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-secondary p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{e.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {e.subject} · {format(parseISO(e.exam_date), "d MMM")}
                    </p>
                  </div>
                  <span className="rounded-full bg-card px-3 py-1 text-xs font-bold text-primary">
                    {left === 0 ? "Today" : `${left} day${left === 1 ? "" : "s"} left`}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </SoftCard>

      {(classes.length > 0 || revise.length > 0) && (
        <SoftCard>
          <SectionTitle title="Reminders" to="/timetable" link="Timetable" />
          <ul className="space-y-2 text-sm">
            {classes.map((c) => (
              <li key={c.id} className="flex items-center gap-2">
                <CalendarDays className="size-4 shrink-0 text-primary" aria-hidden="true" />
                <span className="min-w-0 truncate">
                  {c.start_time} · {c.subject} {c.room && `(${c.room})`}
                </span>
              </li>
            ))}
            {revise.map((n) => (
              <li key={n.id} className="flex items-center gap-2">
                <BookOpen className="size-4 shrink-0 text-primary" aria-hidden="true" />
                <Link to="/notes" className="min-w-0 truncate underline-offset-2 hover:underline">
                  Revise: {n.title}
                </Link>
              </li>
            ))}
          </ul>
        </SoftCard>
      )}

      <figure className="rounded-3xl bg-secondary p-5 text-secondary-foreground">
        <Quote className="size-5" aria-hidden="true" />
        <blockquote className="mt-2 font-display text-lg font-semibold leading-snug">{quoteFor(today)}</blockquote>
      </figure>

      <nav aria-label="Quick access" className="grid grid-cols-4 gap-2">
        {(
          [
            { to: "/timetable", label: "Timetable", icon: CalendarDays },
            { to: "/notes", label: "Notes", icon: BookOpen },
            { to: "/exams", label: "Exams", icon: GraduationCap },
            { to: "/rewards", label: `${totals.xp} XP`, icon: Trophy },
          ] as const
        ).map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} className="flex flex-col items-center gap-1.5 rounded-2xl border bg-card p-3 text-xs font-semibold shadow-soft">
            <Icon className="size-5 text-primary" aria-hidden="true" />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
