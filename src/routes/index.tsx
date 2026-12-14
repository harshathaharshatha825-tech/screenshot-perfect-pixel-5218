import { useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { BarChart3, CalendarCheck, Flame, Sparkles, Timer, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/study/ui";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "StudyVerse — your daily study companion" },
      {
        name: "description",
        content:
          "A friendly study app for college students: daily planner, study streaks, weekly subject quizzes, focus timer, timetable and exam countdowns.",
      },
      { property: "og:title", content: "StudyVerse — your daily study companion" },
      {
        property: "og:description",
        content:
          "Daily planner, study streaks, weekly subject quizzes, focus timer, timetable and exam countdowns for college students.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const features = [
  { icon: Flame, title: "Daily streaks", text: "Build a study habit that sticks, one day at a time." },
  { icon: CalendarCheck, title: "Planner & timetable", text: "Tasks, classes and exams in one calm place." },
  { icon: Sparkles, title: "Weekly quiz", text: "Ten quick questions on your own subjects every week." },
  { icon: Timer, title: "Focus timer", text: "25 minutes of focus, 5 minutes of rest." },
  { icon: BarChart3, title: "Progress", text: "See your study hours and scores grow." },
  { icon: Trophy, title: "XP & badges", text: "Level up as you finish tasks and quizzes." },
];

function Index() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
  }, []);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col gap-6 px-4 py-6">
      <Logo className="text-lg" />
      <section className="animate-rise rounded-[2rem] bg-hero p-7 text-hero-foreground shadow-soft">
        <p className="text-sm font-medium opacity-90">For college students</p>
        <h1 className="mt-2 text-4xl font-extrabold leading-tight">
          Study a little every day. Watch it add up.
        </h1>
        <p className="mt-3 text-sm opacity-90">
          Plan your classes and assignments, keep your streak alive and test yourself every week.
        </p>
        <Button asChild size="lg" variant="secondary" className="mt-6 h-12 w-full rounded-full text-base">
          {signedIn ? <Link to="/home">Open my StudyVerse</Link> : <Link to="/auth">Get started</Link>}
        </Button>
      </section>
      <ul className="grid grid-cols-2 gap-3">
        {features.map(({ icon: Icon, title, text }) => (
          <li key={title} className="rounded-3xl border bg-card p-4 shadow-soft">
            <span className="grid size-10 place-items-center rounded-2xl bg-secondary text-secondary-foreground">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <h2 className="mt-3 text-sm font-bold">{title}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{text}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
