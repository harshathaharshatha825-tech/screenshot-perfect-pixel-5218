import { useSuspenseQuery } from "@tanstack/react-query";
import { computeStreak, dateKey, weekKeys, type Totals } from "@/lib/study/logic";
import { daysQuery, profileQuery, quizQuery, type Profile, type StudyDay } from "./use-study";

const empty = (date: string): StudyDay => ({
  date,
  xp: 0,
  minutes: 0,
  tasks: 0,
  focus: 0,
  quizzes: 0,
  revisions: 0,
});

/** The signed-in student's profile; pages using it render only after onboarding. */
export function useProfile(): Profile {
  const { data } = useSuspenseQuery(profileQuery);
  if (!data) throw new Error("Profile not set up yet");
  return data;
}

/** Streak, XP and this week's numbers, all derived from completed study activity. */
export function useSummary() {
  const { data: days } = useSuspenseQuery(daysQuery);
  const { data: attempts } = useSuspenseQuery(quizQuery);
  const today = dateKey();
  const streak = computeStreak(
    days.map((d) => d.date),
    today,
  );
  const sum = (pick: (d: StudyDay) => number) => days.reduce((n, d) => n + pick(d), 0);
  const totals: Totals = {
    xp: sum((d) => d.xp),
    tasks: sum((d) => d.tasks),
    focusSessions: sum((d) => d.focus),
    quizzes: attempts.length,
    bestQuiz: attempts.reduce((n, a) => Math.max(n, a.score), 0),
    longestStreak: streak.longest,
  };
  const week = weekKeys(today).map((key) => days.find((d) => d.date === key) ?? empty(key));
  return {
    today,
    streak,
    totals,
    week,
    todayStats: days.find((d) => d.date === today) ?? empty(today),
    totalMinutes: sum((d) => d.minutes),
    attempts,
  };
}
