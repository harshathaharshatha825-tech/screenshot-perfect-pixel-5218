import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { BookOpen, CalendarDays, ChevronRight, GraduationCap, LogOut, Timer, Trophy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { SubjectChips } from "@/components/study/onboarding";
import { Field, Screen, SoftCard, selectClass } from "@/components/study/ui";
import { useSaveProfile } from "@/hooks/use-study";
import { useProfile, useSummary } from "@/hooks/use-summary";
import { supabase } from "@/integrations/supabase/client";
import { DIFFICULTIES, levelFromXp } from "@/lib/study/logic";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: "Profile & settings — StudyVerse" }] }),
  component: ProfilePage,
});

const links = [
  { to: "/timetable", label: "Timetable", icon: CalendarDays },
  { to: "/focus", label: "Focus timer", icon: Timer },
  { to: "/exams", label: "Exam countdown", icon: GraduationCap },
  { to: "/notes", label: "Notes & revision", icon: BookOpen },
  { to: "/rewards", label: "Rewards & leaderboard", icon: Trophy },
] as const;

function ProfilePage() {
  const profile = useProfile();
  const { totals } = useSummary();
  const save = useSaveProfile();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: profile.name,
    college: profile.college,
    course: profile.course,
    year: profile.year,
    semester: profile.semester,
    subjects: profile.subjects,
    difficulty: profile.difficulty,
    daily_goal_minutes: profile.daily_goal_minutes,
    reminder_time: profile.reminder_time,
  });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const level = levelFromXp(totals.xp);

  const submit = () => {
    if (!form.name.trim()) {
      toast.error("Please enter your name.");
      return;
    }
    if (form.subjects.length === 0) {
      toast.error("Pick at least one subject.");
      return;
    }
    save.mutate({ id: profile.id, ...form, name: form.name.trim() }, { onSuccess: () => toast.success("Profile saved") });
  };

  const allowNotifications = async () => {
    if (!("Notification" in window)) {
      toast.error("This browser doesn't support notifications.");
      return;
    }
    const result = await Notification.requestPermission();
    if (result === "granted") toast.success("Notifications are on while StudyVerse is open.");
    else toast.error("Notifications are blocked in your browser settings.");
  };

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  };

  return (
    <Screen title="Profile" subtitle={`Level ${level.level} · ${level.title} · ${totals.xp} XP`}>
      <SoftCard className="space-y-4">
        <h2 className="text-base font-bold">About you</h2>
        <Field label="Name" htmlFor="pf-name">
          <Input id="pf-name" value={form.name} onChange={(e) => set({ name: e.target.value })} />
        </Field>
        <Field label="College" htmlFor="pf-college">
          <Input id="pf-college" value={form.college} onChange={(e) => set({ college: e.target.value })} />
        </Field>
        <Field label="Course" htmlFor="pf-course">
          <Input id="pf-course" value={form.course} onChange={(e) => set({ course: e.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Year" htmlFor="pf-year">
            <Input id="pf-year" value={form.year} onChange={(e) => set({ year: e.target.value })} />
          </Field>
          <Field label="Semester" htmlFor="pf-sem">
            <Input id="pf-sem" value={form.semester} onChange={(e) => set({ semester: e.target.value })} />
          </Field>
        </div>
      </SoftCard>

      <SoftCard className="space-y-3">
        <h2 className="text-base font-bold">Subjects</h2>
        <SubjectChips selected={form.subjects} onChange={(subjects) => set({ subjects })} />
      </SoftCard>

      <SoftCard className="space-y-4">
        <h2 className="text-base font-bold">Study goals</h2>
        <Field label="Daily study goal (minutes)" htmlFor="pf-goal">
          <Input
            id="pf-goal"
            type="number"
            min={5}
            max={720}
            value={form.daily_goal_minutes}
            onChange={(e) => set({ daily_goal_minutes: Math.min(720, Math.max(5, Number(e.target.value) || 5)) })}
          />
        </Field>
        <Field label="Quiz level" htmlFor="pf-level">
          <select id="pf-level" className={cn(selectClass, "capitalize")} value={form.difficulty} onChange={(e) => set({ difficulty: e.target.value })}>
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </Field>
        <Field label="Daily reminder time" htmlFor="pf-remind">
          <Input id="pf-remind" type="time" value={form.reminder_time} onChange={(e) => set({ reminder_time: e.target.value || "19:00" })} />
        </Field>
      </SoftCard>

      <Button variant="hero" className="h-12 w-full rounded-full" disabled={save.isPending} onClick={submit}>
        Save changes
      </Button>

      <SoftCard className="space-y-3">
        <h2 className="text-base font-bold">Settings</h2>
        <label className="flex items-center justify-between text-sm font-medium">
          Dark mode
          <Switch
            checked={profile.theme === "dark"}
            onCheckedChange={(v) => save.mutate({ id: profile.id, theme: v ? "dark" : "light" })}
          />
        </label>
        <label className="flex items-center justify-between text-sm font-medium">
          Study and class reminders
          <Switch
            checked={profile.reminders_enabled}
            onCheckedChange={(v) => save.mutate({ id: profile.id, reminders_enabled: v })}
          />
        </label>
        <Button variant="outline" className="w-full rounded-full" onClick={allowNotifications}>
          Allow phone notifications
        </Button>
        <p className="text-xs text-muted-foreground">Reminders appear while StudyVerse is open.</p>
      </SoftCard>

      <SoftCard className="p-2">
        <ul>
          {links.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <Link to={to} className="flex items-center gap-3 rounded-2xl p-3 text-sm font-semibold hover:bg-secondary">
                <Icon className="size-5 text-primary" aria-hidden="true" />
                <span className="flex-1">{label}</span>
                <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </SoftCard>

      <Button variant="outline" className="h-12 w-full rounded-full" onClick={signOut}>
        <LogOut /> Sign out
      </Button>
    </Screen>
  );
}
