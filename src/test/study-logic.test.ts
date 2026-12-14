import { describe, expect, it } from "vitest";
import {
  BREAK_MINUTES,
  FOCUS_MINUTES,
  STREAK_MILESTONES,
  achievements,
  computeStreak,
  daysUntil,
  pickWeeklyQuiz,
  weekKeys,
} from "@/lib/study/logic";

describe("daily streak", () => {
  it("does not count a day with no study activity (opening the app alone)", () => {
    expect(computeStreak([], "2026-12-14")).toEqual({ current: 0, longest: 0 });
  });

  it("counts consecutive days with a completed activity", () => {
    const days = ["2026-12-12", "2026-12-13", "2026-12-14"];
    expect(computeStreak(days, "2026-12-14").current).toBe(3);
  });

  it("keeps yesterday's streak alive until today ends", () => {
    expect(computeStreak(["2026-12-12", "2026-12-13"], "2026-12-14").current).toBe(2);
  });

  it("resets after a missed day but remembers the longest streak", () => {
    const days = ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-10"];
    expect(computeStreak(days, "2026-12-14")).toEqual({ current: 0, longest: 4 });
  });

  it("has 3, 7, 15 and 30 day milestone badges", () => {
    expect(STREAK_MILESTONES).toEqual([3, 7, 15, 30]);
    const done = achievements({
      xp: 0, tasks: 0, focusSessions: 0, quizzes: 0, bestQuiz: 0, longestStreak: 7,
    }).filter((a) => a.done).map((a) => a.id);
    expect(done).toEqual(["streak3", "streak7"]);
  });
});

describe("weekly quiz", () => {
  it("asks 10 questions from the chosen subjects, each with one correct option", () => {
    const quiz = pickWeeklyQuiz(["Java", "HTML", "Mathematics"], "beginner", 150);
    expect(quiz).toHaveLength(10);
    expect(new Set(quiz.map((q) => q.id)).size).toBe(10);
    for (const q of quiz) {
      expect(["Java", "HTML", "Mathematics"]).toContain(q.subject);
      expect(q.difficulty).toBe("beginner");
      expect(q.options).toHaveLength(4);
      expect(q.answerIndex).toBeGreaterThanOrEqual(0);
    }
  });

  it("gives new questions the following week", () => {
    const a = pickWeeklyQuiz(["Java", "HTML", "Mathematics"], "beginner", 150).map((q) => q.id);
    const b = pickWeeklyQuiz(["Java", "HTML", "Mathematics"], "beginner", 151).map((q) => q.id);
    expect(b.filter((id) => a.includes(id))).toEqual([]);
  });

  it("still gives 10 questions for a subject the student added themselves", () => {
    expect(pickWeeklyQuiz(["Physics"], "advanced", 3)).toHaveLength(10);
  });
});

describe("timers and dates", () => {
  it("uses a 25 minute focus and 5 minute break", () => {
    expect([FOCUS_MINUTES, BREAK_MINUTES]).toEqual([25, 5]);
  });

  it("counts the days left to an exam", () => {
    expect(daysUntil("2026-12-24", "2026-12-14")).toBe(10);
  });

  it("starts the week on Monday", () => {
    expect(weekKeys("2026-12-16")[0]).toBe("2026-12-14");
  });
});
