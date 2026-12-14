import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Lock, Medal, Trophy } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Screen, SoftCard } from "@/components/study/ui";
import { leaderboardQuery, useSaveProfile } from "@/hooks/use-study";
import { useProfile, useSummary } from "@/hooks/use-summary";
import { XP, achievements, levelFromXp } from "@/lib/study/logic";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/rewards")({
  head: () => ({ meta: [{ title: "Rewards — StudyVerse" }] }),
  component: RewardsPage,
});

function RewardsPage() {
  const profile = useProfile();
  const { totals } = useSummary();
  const save = useSaveProfile();
  const level = levelFromXp(totals.xp);
  const badges = achievements(totals);
  const board = useQuery({ ...leaderboardQuery, enabled: profile.leaderboard_opt_in });

  return (
    <Screen title="Rewards" subtitle={`${badges.filter((b) => b.done).length} of ${badges.length} badges earned`} back>
      <section className="rounded-[2rem] bg-hero p-5 text-hero-foreground shadow-soft">
        <div className="flex items-center gap-3">
          <span className="grid size-14 place-items-center rounded-2xl bg-hero-foreground/20">
            <Trophy className="size-7" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm opacity-90">Level {level.level}</p>
            <p className="font-display text-2xl font-extrabold">{level.title}</p>
          </div>
          <p className="ml-auto font-display text-2xl font-extrabold">{totals.xp} XP</p>
        </div>
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-hero-foreground/25" role="progressbar" aria-valuenow={level.into} aria-valuemin={0} aria-valuemax={level.needed} aria-label="Progress to next level">
          <div className="h-full rounded-full bg-hero-foreground transition-all duration-700" style={{ width: `${(level.into / level.needed) * 100}%` }} />
        </div>
        <p className="mt-2 text-xs opacity-90">{level.needed - level.into} XP to level {level.level + 1}</p>
      </section>

      <SoftCard>
        <h2 className="mb-2 text-base font-bold">How to earn XP</h2>
        <ul className="grid grid-cols-2 gap-2 text-sm">
          <li className="rounded-xl bg-secondary p-2.5">Finish a task <b>+{XP.task}</b></li>
          <li className="rounded-xl bg-secondary p-2.5">Focus session <b>+{XP.focus}</b></li>
          <li className="rounded-xl bg-secondary p-2.5">Weekly quiz <b>+{XP.quizBase}</b>, and <b>+{XP.quizPerCorrect}</b> per right answer</li>
          <li className="rounded-xl bg-secondary p-2.5">Revise a note <b>+{XP.revision}</b></li>
        </ul>
      </SoftCard>

      <SoftCard>
        <h2 className="mb-3 text-base font-bold">Achievement badges</h2>
        <ul className="grid grid-cols-2 gap-2">
          {badges.map((b) => (
            <li key={b.id} className={cn("rounded-2xl p-3", b.done ? "bg-hero text-hero-foreground" : "bg-muted text-muted-foreground")}>
              {b.done ? <Medal className="size-5" aria-hidden="true" /> : <Lock className="size-5" aria-hidden="true" />}
              <p className="mt-1 text-sm font-bold">{b.name}</p>
              <p className="text-xs">{b.done ? "Earned" : b.hint}</p>
            </li>
          ))}
        </ul>
      </SoftCard>

      <SoftCard>
        <label className="flex items-center justify-between gap-3">
          <span>
            <span className="block text-base font-bold">Leaderboard</span>
            <span className="block text-xs text-muted-foreground">
              Optional. Joining shows your name and XP to other students who joined.
            </span>
          </span>
          <Switch
            aria-label="Join the leaderboard"
            checked={profile.leaderboard_opt_in}
            disabled={save.isPending}
            onCheckedChange={(v) => save.mutate({ id: profile.id, leaderboard_opt_in: v })}
          />
        </label>
        {profile.leaderboard_opt_in && (
          <ol className="mt-3 space-y-1.5">
            {(board.data ?? []).map((row, i) => (
              <li key={i} className={cn("grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl p-2.5 text-sm", row.is_me ? "bg-secondary font-bold" : "bg-muted")}>
                <span className="w-5 text-center">{i + 1}</span>
                <span className="truncate">{row.display_name || "Student"}{row.is_me ? " (you)" : ""}</span>
                <span>{row.xp} XP</span>
              </li>
            ))}
            {board.isPending && <li className="text-sm text-muted-foreground">Loading…</li>}
          </ol>
        )}
      </SoftCard>
    </Screen>
  );
}
