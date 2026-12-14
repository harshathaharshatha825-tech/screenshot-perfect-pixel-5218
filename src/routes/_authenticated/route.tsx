import { useEffect, useRef } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  Link,
  Outlet,
  createFileRoute,
  redirect,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { format } from "date-fns";
import { toast } from "sonner";
import { BottomNav } from "@/components/study/bottom-nav";
import { Onboarding } from "@/components/study/onboarding";
import {
  daysQuery,
  examsQuery,
  notesQuery,
  profileQuery,
  quizQuery,
  tasksQuery,
  timetableQuery,
} from "@/hooks/use-study";
import { supabase } from "@/integrations/supabase/client";
import { dateKey } from "@/lib/study/logic";

export const Route = createFileRoute("/_authenticated")({
  // The session lives in the browser, so the gate and its data run client-side only.
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    const meta = data.user.user_metadata;
    const fullName = typeof meta["full_name"] === "string" ? meta["full_name"] : "";
    return { defaultName: fullName };
  },
  loader: async ({ context: { queryClient } }) => {
    await Promise.all([
      queryClient.ensureQueryData(profileQuery),
      queryClient.ensureQueryData(tasksQuery),
      queryClient.ensureQueryData(timetableQuery),
      queryClient.ensureQueryData(examsQuery),
      queryClient.ensureQueryData(notesQuery),
      queryClient.ensureQueryData(quizQuery),
      queryClient.ensureQueryData(daysQuery),
    ]);
    return null;
  },
  pendingComponent: () => (
    <div className="grid min-h-screen place-items-center text-sm text-muted-foreground">
      Loading your study space…
    </div>
  ),
  errorComponent: ShellError,
  notFoundComponent: () => (
    <div className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <h1 className="text-2xl font-bold">Page not found</h1>
        <Link to="/home" className="mt-3 inline-block text-sm font-semibold text-primary underline">
          Back to home
        </Link>
      </div>
    </div>
  ),
  component: AppShell,
});

function ShellError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <h1 className="text-xl font-bold">We couldn't load your study space</h1>
        <p className="mt-1 text-sm text-muted-foreground">{error instanceof Error ? error.message : "Please try again."}</p>
        <button
          className="mt-4 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground"
          onClick={() => {
            void router.invalidate();
            reset();
          }}
        >
          Try again
        </button>
      </div>
    </div>
  );
}

function AppShell() {
  const { defaultName } = Route.useRouteContext();
  const { data: profile } = useSuspenseQuery(profileQuery);
  const { data: days } = useSuspenseQuery(daysQuery);
  const { data: timetable } = useSuspenseQuery(timetableQuery);
  const theme = profile?.theme ?? "light";

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    return () => document.documentElement.classList.remove("dark");
  }, [theme]);

  // Reminders show while the app is open: a daily study nudge and upcoming classes.
  const latest = useRef({ profile, days, timetable });
  latest.current = { profile, days, timetable };
  useEffect(() => {
    const notify = (key: string, title: string, body: string) => {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
      toast(title, { description: body, duration: 10000 });
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification(title, { body });
      }
    };
    const check = () => {
      const { profile: p, days: d, timetable: t } = latest.current;
      if (!p?.onboarded || !p.reminders_enabled) return;
      const now = new Date();
      const today = dateKey(now);
      const time = format(now, "HH:mm");
      if (time >= p.reminder_time && !d.some((day) => day.date === today)) {
        notify(
          `sv-daily-${today}`,
          "Time to study!",
          "Finish one task or a focus session to keep your streak going.",
        );
      }
      const soon = format(new Date(now.getTime() + 10 * 60000), "HH:mm");
      for (const entry of t) {
        if (entry.reminder && entry.day === now.getDay() && entry.start_time > time && entry.start_time <= soon) {
          notify(
            `sv-class-${today}-${entry.id}`,
            `${entry.subject} starts at ${entry.start_time}`,
            entry.room ? `Head to ${entry.room}.` : "Your class is about to begin.",
          );
        }
      }
    };
    check();
    const id = window.setInterval(check, 30000);
    return () => window.clearInterval(id);
  }, []);

  if (!profile?.onboarded) return <Onboarding defaultName={profile?.name || defaultName} />;

  return (
    <div className="mx-auto min-h-screen w-full max-w-md px-4 pb-28">
      <Outlet />
      <BottomNav />
    </div>
  );
}
