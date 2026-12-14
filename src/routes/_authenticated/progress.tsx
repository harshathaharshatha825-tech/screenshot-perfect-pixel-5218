import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { format, parseISO } from "date-fns";
import { Award, Check, ChevronRight, Flame } from "lucide-react";
import { Screen, SoftCard } from "@/components/study/ui";
import { tasksQuery } from "@/hooks/use-study";
import { useProfile, useSummary } from "@/hooks/use-summary";
import { STREAK_MILESTONES, levelFromXp } from "@/lib/study/logic";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/progress")({
  head: () => ({ meta: [{ title: "Progress — StudyVerse" }] }),
  component: ProgressPage,
});

function Bars({ data, unit }: { data: { label: string; value: number; highlight?: boolean }[]; unit: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="flex h-36 items-end gap-2">
      {data.map((d, i) => (
        <li key={i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1" aria-label={`${d.label}: ${d.value} ${unit}`}>
          <span className="text-[11px] font-semibold text-muted-foreground">{d.value || ""}</span>
          <span
            className={cn("w-full rounded-t-xl rounded-b-md transition-all duration-700", d.highlight ? "bg-hero" : "bg-primary/35")}
            style={{ height: `${Math.max(4, (d.value / max) * 100)}%`, maxHeight: "calc(100% - 2.25rem)" }}
          />
          <span className="text-[11px] font-medium">{d.label}</span>
        </li>
      ))}
    </ul>
  );
}

function ProgressPage() {
  const profile = useProfile();
  const { today, streak, week, todayStats, totals, totalMinutes, attempts } = useSummary();
  const { data: tasks } = useSuspenseQuery(tasksQuery);
  const weekMinutes = week.reduce((n, d) => n + d.minutes, 0);
  const weekTasks = week.reduce((n, d) => n + d.tasks, 0);
  const level = levelFromXp(totals.xp);
  const recentQuizzes = [...attempts].reverse().slice(-6);
  const hours = (m: number) => (m / 60).toFixed(1);

  const stats = [
    { label: "Minutes today", value: `${todayStats.minutes}/${profile.daily_goal_minutes}` },
    { label: "Tasks done today", value: todayStats.tasks },
    { label: "Hours this week", value: hours(weekMinutes) },
    { label: "Tasks this week", value: weekTasks },
    { label: "Total study hours", value: hours(totalMinutes) },
    { label: "Tasks completed", value: tasks.filter((t) => t.completed).length },
  ];

  return (
    <Screen title="Progress" subtitle="Your study at a glance">
      <section className="rounded-[2rem] bg-hero p-5 text-hero-foreground shadow-soft">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm opacity-90">Current streak</p>
            <p className="flex items-center gap-2 font-display text-4xl font-extrabold">
              <Flame className="size-8" aria-hidden="true" /> {streak.current} day{streak.current === 1 ? "" : "s"}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm opacity-90">Longest</p>
            <p className="font-display text-2xl font-bold">{streak.longest} day{streak.longest === 1 ? "" : "s"}</p>
          </div>
        </div>
        <ul className="mt-4 grid grid-cols-7 gap-1.5" aria-label="This week">
          {week.map((d) => {
            const studied = d.xp > 0 || d.minutes > 0 || d.tasks > 0 || d.quizzes > 0 || d.revisions > 0;
            return (
              <li key={d.date} className="text-center text-[11px] font-medium" aria-label={`${format(parseISO(d.date), "EEEE")}: ${studied ? "studied" : "no study"}`}>
                <span
                  className={cn(
                    "mx-auto mb-1 grid size-9 place-items-center rounded-full border-2 border-hero-foreground/40",
                    studied && "border-transparent bg-hero-foreground text-primary",
                    d.date === today && !studied && "border-hero-foreground",
                  )}
                >
                  {studied ? <Check className="size-4" aria-hidden="true" /> : format(parseISO(d.date), "d")}
                </span>
                {format(parseISO(d.date), "EEEEE")}
              </li>
            );
          })}
        </ul>
      </section>

      <SoftCard>
        <h2 className="mb-3 text-base font-bold">Streak badges</h2>
        <ul className="grid grid-cols-4 gap-2">
          {STREAK_MILESTONES.map((n) => {
            const earned = streak.longest >= n;
            return (
              <li key={n} className={cn("rounded-2xl p-3 text-center", earned ? "bg-hero text-hero-foreground" : "bg-muted text-muted-foreground")}>
                <Award className="mx-auto size-6" aria-hidden="true" />
                <p className="mt-1 text-sm font-bold">{n} days</p>
                <p className="text-[10px]">{earned ? "Earned" : "Locked"}</p>
              </li>
            );
          })}
        </ul>
      </SoftCard>

      <ul className="grid grid-cols-3 gap-2">
        {stats.map((s) => (
          <li key={s.label} className="rounded-2xl border bg-card p-3 shadow-soft">
            <p className="text-xl font-extrabold text-primary">{s.value}</p>
            <p className="text-[11px] text-muted-foreground">{s.label}</p>
          </li>
        ))}
      </ul>

      <SoftCard>
        <h2 className="mb-3 text-base font-bold">Study minutes this week</h2>
        <Bars unit="minutes" data={week.map((d) => ({ label: format(parseISO(d.date), "EEE"), value: d.minutes, highlight: d.date === today }))} />
      </SoftCard>
      <SoftCard>
        <h2 className="mb-3 text-base font-bold">Tasks completed this week</h2>
        <Bars unit="tasks" data={week.map((d) => ({ label: format(parseISO(d.date), "EEE"), value: d.tasks, highlight: d.date === today }))} />
      </SoftCard>
      <SoftCard>
        <h2 className="mb-3 text-base font-bold">Quiz scores</h2>
        {recentQuizzes.length === 0 ? (
          <p className="text-sm text-muted-foreground">Take this week's quiz to see your scores here.</p>
        ) : (
          <Bars unit="out of 10" data={recentQuizzes.map((a, i) => ({ label: `W${a.week_key.slice(-2)}`, value: a.score, highlight: i === recentQuizzes.length - 1 }))} />
        )}
      </SoftCard>

      <Link to="/rewards" className="flex items-center justify-between rounded-3xl border bg-accent p-4 text-accent-foreground shadow-soft">
        <div>
          <p className="text-base font-bold">Level {level.level} · {level.title}</p>
          <p className="text-sm">{totals.xp} XP · see badges and leaderboard</p>
        </div>
        <ChevronRight className="size-5" aria-hidden="true" />
      </Link>
    </Screen>
  );
}
