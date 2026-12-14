import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Pause, Play, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ProgressRing, Screen, SoftCard } from "@/components/study/ui";
import { useLogActivity } from "@/hooks/use-study";
import { useSummary } from "@/hooks/use-summary";
import { BREAK_MINUTES, FOCUS_MINUTES, XP } from "@/lib/study/logic";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/focus")({
  head: () => ({ meta: [{ title: "Focus timer — StudyVerse" }] }),
  component: FocusPage,
});

type Mode = "focus" | "break";
const seconds = (mode: Mode) => (mode === "focus" ? FOCUS_MINUTES : BREAK_MINUTES) * 60;

function FocusPage() {
  const { todayStats, totals } = useSummary();
  const log = useLogActivity();
  const [mode, setMode] = useState<Mode>("focus");
  const [left, setLeft] = useState(seconds("focus"));
  const [running, setRunning] = useState(false);
  const endsAt = useRef(0);

  const switchTo = (next: Mode) => {
    setRunning(false);
    setMode(next);
    setLeft(seconds(next));
  };

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const remaining = Math.max(0, Math.round((endsAt.current - Date.now()) / 1000));
      setLeft(remaining);
      if (remaining > 0) return;
      window.clearInterval(id);
      if (mode === "focus") {
        // Only a finished 25-minute session is recorded and counts for the streak.
        log.mutate({ kind: "focus", minutes: FOCUS_MINUTES, xp: XP.focus, detail: "Focus session" });
        toast.success(`Focus session complete! +${XP.focus} XP. Time for a break.`);
        switchTo("break");
      } else {
        toast("Break over. Ready for another round?");
        switchTo("focus");
      }
    }, 250);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, mode]);

  const start = () => {
    endsAt.current = Date.now() + left * 1000;
    setRunning(true);
  };
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");

  return (
    <Screen title="Focus timer" subtitle="25 minutes of study, 5 minutes of rest" back>
      <div role="tablist" aria-label="Timer mode" className="grid grid-cols-2 gap-2 rounded-full bg-secondary p-1">
        {(["focus", "break"] as const).map((m) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            onClick={() => switchTo(m)}
            className={cn("rounded-full py-2 text-sm font-semibold", mode === m ? "bg-card shadow-soft" : "text-muted-foreground")}
          >
            {m === "focus" ? "Focus · 25 min" : "Break · 5 min"}
          </button>
        ))}
      </div>

      <section className="grid place-items-center gap-6 rounded-[2rem] bg-hero p-8 text-hero-foreground shadow-soft">
        <ProgressRing value={left / seconds(mode)} size={230}>
          <div>
            <p role="timer" aria-label="Time left" className="font-display text-5xl font-extrabold tabular-nums">
              {mm}:{ss}
            </p>
            <p className="mt-1 text-sm opacity-90">{mode === "focus" ? "Stay focused" : "Take a breather"}</p>
          </div>
        </ProgressRing>
        <div className="flex gap-3">
          {running ? (
            <Button variant="secondary" className="h-12 rounded-full px-8" onClick={() => setRunning(false)}>
              <Pause /> Pause
            </Button>
          ) : (
            <Button variant="secondary" className="h-12 rounded-full px-8" onClick={start}>
              <Play /> {left < seconds(mode) ? "Resume" : "Start"}
            </Button>
          )}
          <Button
            variant="outline"
            className="h-12 rounded-full border-hero-foreground/50 bg-transparent px-6 text-hero-foreground hover:bg-hero-foreground/15 hover:text-hero-foreground"
            onClick={() => switchTo(mode)}
          >
            <RotateCcw /> Reset
          </Button>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <SoftCard>
          <p className="text-3xl font-extrabold text-primary">{todayStats.focus}</p>
          <p className="text-sm text-muted-foreground">sessions today</p>
        </SoftCard>
        <SoftCard>
          <p className="text-3xl font-extrabold text-primary">{totals.focusSessions}</p>
          <p className="text-sm text-muted-foreground">sessions in total</p>
        </SoftCard>
      </div>
      <p className="text-center text-xs text-muted-foreground">Keep this screen open while the timer runs.</p>
    </Screen>
  );
}
