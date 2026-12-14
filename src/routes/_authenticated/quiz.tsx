import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { format, parseISO } from "date-fns";
import { CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, Field, Screen, SoftCard, selectClass } from "@/components/study/ui";
import { useSaveProfile, useSaveQuiz, type QuizAttempt } from "@/hooks/use-study";
import { useProfile, useSummary } from "@/hooks/use-summary";
import {
  DIFFICULTIES,
  QUIZ_SIZE,
  pickWeeklyQuiz,
  quizXp,
  weekIndex,
  weekLabel,
  type Difficulty,
} from "@/lib/study/logic";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/quiz")({
  head: () => ({ meta: [{ title: "Weekly quiz — StudyVerse" }] }),
  component: QuizPage,
});

type Review = { subject: string; question: string; chosen: string; correct: string; explanation: string };

const reviewOf = (attempt: QuizAttempt): Review[] =>
  Array.isArray(attempt.answers) ? (attempt.answers as unknown as Review[]) : [];

function ReviewList({ items }: { items: Review[] }) {
  return (
    <ol className="space-y-3">
      {items.map((r, i) => {
        const right = r.chosen === r.correct;
        return (
          <li key={i} className="rounded-2xl border bg-card p-3 text-sm">
            <p className="font-semibold">
              {i + 1}. {r.question}
            </p>
            <p className={cn("mt-1 flex items-center gap-1 font-medium", right ? "text-success" : "text-destructive")}>
              {right ? <CheckCircle2 className="size-4" aria-hidden="true" /> : <XCircle className="size-4" aria-hidden="true" />}
              Your answer: {r.chosen}
            </p>
            {!right && <p className="mt-0.5 font-medium text-success">Correct answer: {r.correct}</p>}
            <p className="mt-1 text-muted-foreground">{r.explanation}</p>
          </li>
        );
      })}
    </ol>
  );
}

function QuizPage() {
  const profile = useProfile();
  const { attempts } = useSummary();
  const saveProfile = useSaveProfile();
  const saveQuiz = useSaveQuiz();
  const now = new Date();
  const week = weekLabel(now);
  const done = attempts.find((a) => a.week_key === week);
  const difficulty = profile.difficulty as Difficulty;
  const questions = useMemo(
    () => pickWeeklyQuiz(profile.subjects, difficulty, weekIndex(new Date())),
    [profile.subjects, difficulty],
  );
  const [playing, setPlaying] = useState(false);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [chosen, setChosen] = useState<number[]>([]);
  const [showReview, setShowReview] = useState(false);
  const current = questions[index];

  const next = () => {
    if (picked === null) return;
    const all = [...chosen, picked];
    setChosen(all);
    setPicked(null);
    if (index + 1 < questions.length) {
      setIndex(index + 1);
      return;
    }
    const answers: Review[] = questions.map((q, i) => ({
      subject: q.subject,
      question: q.question,
      chosen: q.options[all[i] ?? -1] ?? "",
      correct: q.options[q.answerIndex] ?? "",
      explanation: q.explanation,
    }));
    const score = answers.filter((a) => a.chosen === a.correct).length;
    saveQuiz.mutate(
      { week_key: week, difficulty, score, total: QUIZ_SIZE, answers },
      { onSuccess: () => setPlaying(false) },
    );
  };

  if (playing && current) {
    return (
      <Screen title="Weekly quiz" subtitle={`Question ${index + 1} of ${questions.length}`}>
        <div className="h-2 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
          <div className="h-full rounded-full bg-hero transition-all" style={{ width: `${((index + (picked === null ? 0 : 1)) / questions.length) * 100}%` }} />
        </div>
        <SoftCard className="space-y-4 p-5" key={current.id}>
          <p className="text-xs font-semibold capitalize text-primary">
            {current.subject} · {current.difficulty}
          </p>
          <h2 className="text-lg font-bold leading-snug">{current.question}</h2>
          <div className="space-y-2">
            {current.options.map((option, i) => {
              const isAnswer = i === current.answerIndex;
              const state = picked === null ? "idle" : isAnswer ? "right" : i === picked ? "wrong" : "idle";
              return (
                <button
                  key={option}
                  type="button"
                  disabled={picked !== null}
                  onClick={() => setPicked(i)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-2xl border-2 p-3 text-left text-sm font-medium transition-colors",
                    state === "idle" && "border-border bg-card",
                    picked === null && "hover:border-primary",
                    state === "right" && "border-success bg-success/15",
                    state === "wrong" && "border-destructive bg-destructive/15",
                  )}
                >
                  <span className="min-w-0 break-words">{option}</span>
                  {state === "right" && <CheckCircle2 className="size-5 shrink-0 text-success" aria-hidden="true" />}
                  {state === "wrong" && <XCircle className="size-5 shrink-0 text-destructive" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
          {picked !== null && (
            <div role="status" className="rounded-2xl bg-secondary p-3 text-sm">
              <p className="font-bold">{picked === current.answerIndex ? "Correct!" : "Not quite."}</p>
              <p>Correct answer: {current.options[current.answerIndex]}</p>
              <p className="mt-1 text-muted-foreground">{current.explanation}</p>
            </div>
          )}
        </SoftCard>
        <Button variant="hero" className="h-12 w-full rounded-full" disabled={picked === null || saveQuiz.isPending} onClick={next}>
          {index + 1 < questions.length ? "Next question" : "See my score"}
        </Button>
      </Screen>
    );
  }

  return (
    <Screen title="Weekly quiz" subtitle={`Week ${week.slice(-2)} · ${profile.subjects.join(", ")}`}>
      {done ? (
        <section className="rounded-[2rem] bg-hero p-6 text-center text-hero-foreground shadow-soft">
          <p className="text-sm opacity-90">This week's score</p>
          <p className="font-display text-6xl font-extrabold">
            {done.score}
            <span className="text-3xl opacity-80">/10</span>
          </p>
          <p className="mt-1 text-sm opacity-90">
            +{quizXp(done.score)} XP earned · New questions arrive on Monday
          </p>
          <Button variant="secondary" className="mt-4 rounded-full" onClick={() => setShowReview((v) => !v)}>
            {showReview ? "Hide answers" : "Review answers"}
          </Button>
        </section>
      ) : (
        <SoftCard className="space-y-4 p-5">
          <h2 className="text-lg font-bold">Ready for this week's 10 questions?</h2>
          <p className="text-sm text-muted-foreground">
            You'll see the right answer and a short explanation after each question. Your score is saved once.
          </p>
          <Field label="Level" htmlFor="quiz-level">
            <select
              id="quiz-level"
              className={cn(selectClass, "capitalize")}
              value={difficulty}
              disabled={saveProfile.isPending}
              onChange={(e) => saveProfile.mutate({ id: profile.id, difficulty: e.target.value })}
            >
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </Field>
          <Button
            variant="hero"
            className="h-12 w-full rounded-full"
            onClick={() => {
              setIndex(0);
              setChosen([]);
              setPicked(null);
              setPlaying(true);
            }}
          >
            Start quiz
          </Button>
        </SoftCard>
      )}
      {done && showReview && <ReviewList items={reviewOf(done)} />}

      <h2 className="text-base font-bold">Quiz history</h2>
      {attempts.length === 0 ? (
        <Empty>Your past quiz scores will appear here.</Empty>
      ) : (
        <ul className="space-y-2">
          {attempts.map((a) => (
            <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card p-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold">Week {a.week_key.slice(-2)}, {a.week_key.slice(0, 4)}</p>
                <p className="text-xs capitalize text-muted-foreground">
                  {a.difficulty} · {format(parseISO(a.created_at), "d MMM yyyy")}
                </p>
              </div>
              <span className="rounded-full bg-secondary px-3 py-1 text-sm font-bold text-secondary-foreground">{a.score}/10</span>
            </li>
          ))}
        </ul>
      )}
    </Screen>
  );
}
