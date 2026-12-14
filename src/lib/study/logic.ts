import {
  addDays,
  differenceInCalendarDays,
  format,
  getISOWeek,
  getISOWeekYear,
  parseISO,
  startOfWeek,
} from "date-fns";
import { QUIZ_BANK, type BankLevel } from "./quiz-bank";

export type Difficulty = "beginner" | "intermediate" | "advanced";
export const DIFFICULTIES: Difficulty[] = ["beginner", "intermediate", "advanced"];
export const DEFAULT_SUBJECTS = [
  "C Programming",
  "Computer Science",
  "Mathematics",
  "English",
  "Java",
  "HTML",
];
export const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** XP earned per study activity. */
export const XP = { task: 10, focus: 25, quizBase: 20, quizPerCorrect: 5, revision: 5 } as const;
export const FOCUS_MINUTES = 25;
export const BREAK_MINUTES = 5;
export const STREAK_MILESTONES = [3, 7, 15, 30];
export const QUIZ_SIZE = 10;
const XP_PER_LEVEL = 100;
const LEVEL_TITLES = ["Fresher", "Explorer", "Scholar", "Achiever", "Topper", "Legend"];

export const dateKey = (d: Date = new Date()) => format(d, "yyyy-MM-dd");
export const shiftKey = (key: string, days: number) => dateKey(addDays(parseISO(key), days));
export const daysUntil = (key: string, today: string) =>
  differenceInCalendarDays(parseISO(key), parseISO(today));

/** Monday-to-Sunday date keys of the week containing `today`. */
export function weekKeys(today: string): string[] {
  const monday = startOfWeek(parseISO(today), { weekStartsOn: 1 });
  return Array.from({ length: 7 }, (_, i) => dateKey(addDays(monday, i)));
}

export const weekLabel = (d: Date = new Date()) =>
  `${getISOWeekYear(d)}-W${String(getISOWeek(d)).padStart(2, "0")}`;

/** Whole weeks since Monday 1 Jan 2024; drives the weekly question rotation. */
export const weekIndex = (d: Date = new Date()) =>
  Math.floor(
    differenceInCalendarDays(startOfWeek(d, { weekStartsOn: 1 }), new Date(2024, 0, 1)) / 7,
  );

/**
 * Streak from the days that have at least one completed study activity.
 * A day with no activity yet today keeps yesterday's streak alive.
 */
export function computeStreak(activeDays: string[], today: string) {
  const days = new Set(activeDays);
  let longest = 0;
  let run = 0;
  let prev: string | undefined;
  for (const day of [...days].sort()) {
    run = prev !== undefined && shiftKey(prev, 1) === day ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = day;
  }
  let cursor = days.has(today) ? today : shiftKey(today, -1);
  let current = 0;
  while (days.has(cursor)) {
    current += 1;
    cursor = shiftKey(cursor, -1);
  }
  return { current, longest };
}

export function levelFromXp(xp: number) {
  const level = Math.floor(xp / XP_PER_LEVEL) + 1;
  const title = LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)] ?? "Fresher";
  return { level, title, into: xp % XP_PER_LEVEL, needed: XP_PER_LEVEL };
}

export const quizXp = (score: number) => XP.quizBase + score * XP.quizPerCorrect;

export type QuizQuestion = {
  id: string;
  subject: string;
  difficulty: Difficulty;
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
};

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const seededOrder = <T>(items: T[], key: (item: T) => string, seed: string) =>
  [...items].sort((a, b) => hash(seed + key(a)) - hash(seed + key(b)));

type Raw = { id: string; subject: string; difficulty: Difficulty; row: BankLevel[number] };

function rawFor(subject: string, difficulty: Difficulty): Raw[] {
  const entry = Object.entries(QUIZ_BANK).find(
    ([name]) => name.toLowerCase() === subject.trim().toLowerCase(),
  );
  if (!entry) return [];
  const [name, levels] = entry;
  return levels[difficulty].map((row, i) => ({
    id: `${name}:${difficulty}:${i}`,
    subject: name,
    difficulty,
    row,
  }));
}

/**
 * Ten questions for one week, from the student's subjects at their level.
 * The pool is put in a fixed shuffled order and each week takes the next ten,
 * so back-to-back weeks never repeat a question when the pool has 20 or more.
 * Subjects with no built-in questions fall back to general study-skills questions.
 */
export function pickWeeklyQuiz(
  subjects: string[],
  difficulty: Difficulty,
  week: number,
): QuizQuestion[] {
  const others = DIFFICULTIES.filter((d) => d !== difficulty).sort(
    (a, b) =>
      Math.abs(DIFFICULTIES.indexOf(a) - DIFFICULTIES.indexOf(difficulty)) -
      Math.abs(DIFFICULTIES.indexOf(b) - DIFFICULTIES.indexOf(difficulty)),
  );
  let pool = subjects.flatMap((s) => rawFor(s, difficulty));
  for (const level of others) {
    if (pool.length >= QUIZ_SIZE * 2) break;
    pool = pool.concat(subjects.flatMap((s) => rawFor(s, level)));
  }
  if (pool.length < QUIZ_SIZE * 2) {
    pool = pool.concat(DIFFICULTIES.flatMap((d) => rawFor("General", d)));
  }
  const ordered = seededOrder(pool, (q) => q.id, "studyverse");
  const start = (((week * QUIZ_SIZE) % ordered.length) + ordered.length) % ordered.length;
  const picked: Raw[] = [];
  for (let i = 0; i < QUIZ_SIZE && i < ordered.length; i++) {
    const item = ordered[(start + i) % ordered.length];
    if (item) picked.push(item);
  }
  return picked.map(({ id, subject, difficulty: level, row }) => {
    const [question, correct, w1, w2, w3, explanation] = row;
    const options = seededOrder([correct, w1, w2, w3], (o) => o, `${id}:${week}`);
    return {
      id,
      subject,
      difficulty: level,
      question,
      options,
      answerIndex: options.indexOf(correct),
      explanation,
    };
  });
}

export type Totals = {
  xp: number;
  tasks: number;
  focusSessions: number;
  quizzes: number;
  bestQuiz: number;
  longestStreak: number;
};

export function achievements(t: Totals) {
  return [
    { id: "first", name: "First step", hint: "Complete your first task", done: t.tasks >= 1 },
    { id: "tasks25", name: "Task master", hint: "Complete 25 tasks", done: t.tasks >= 25 },
    { id: "focus1", name: "In the zone", hint: "Finish a focus session", done: t.focusSessions >= 1 },
    { id: "focus10", name: "Deep focus", hint: "Finish 10 focus sessions", done: t.focusSessions >= 10 },
    { id: "quiz1", name: "Quiz taker", hint: "Finish a weekly quiz", done: t.quizzes >= 1 },
    { id: "quiz8", name: "Quiz whiz", hint: "Score 8 or more in a quiz", done: t.bestQuiz >= 8 },
    { id: "quiz10", name: "Perfect 10", hint: "Score 10 out of 10", done: t.bestQuiz >= 10 },
    ...STREAK_MILESTONES.map((n) => ({
      id: `streak${n}`,
      name: `${n}-day streak`,
      hint: `Study ${n} days in a row`,
      done: t.longestStreak >= n,
    })),
    { id: "xp500", name: "500 XP club", hint: "Earn 500 XP", done: t.xp >= 500 },
  ];
}

export const QUOTES = [
  "Small steps every day add up to big results.",
  "You don't have to be perfect. You just have to begin.",
  "One focused hour today beats five distracted hours tomorrow.",
  "Future you is counting on what you do today.",
  "Progress, not perfection.",
  "Hard topics get easier every time you come back to them.",
  "Show up today. That is how streaks are built.",
  "Start with ten minutes. Momentum will do the rest.",
  "Every expert was once a first-year student.",
  "Study now, relax later — with nothing on your mind.",
];

export const quoteFor = (today: string) => QUOTES[hash(today) % QUOTES.length] ?? QUOTES[0] ?? "";
