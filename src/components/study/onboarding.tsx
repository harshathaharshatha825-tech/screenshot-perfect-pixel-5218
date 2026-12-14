import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { insertSampleData, useSaveProfile } from "@/hooks/use-study";
import { DEFAULT_SUBJECTS, DIFFICULTIES, type Difficulty } from "@/lib/study/logic";
import { sampleData } from "@/lib/study/sample";
import { cn } from "@/lib/utils";
import { Field, Logo, SoftCard, selectClass } from "./ui";

export function SubjectChips({
  selected,
  onChange,
}: {
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  const [custom, setCustom] = useState("");
  const all = [...new Set([...DEFAULT_SUBJECTS, ...selected])];
  const toggle = (s: string) =>
    onChange(selected.includes(s) ? selected.filter((x) => x !== s) : [...selected, s]);
  const add = () => {
    const name = custom.trim();
    if (name && !selected.some((s) => s.toLowerCase() === name.toLowerCase())) {
      onChange([...selected, name]);
    }
    setCustom("");
  };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {all.map((s) => {
          const on = selected.includes(s);
          return (
            <button
              key={s}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(s)}
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                on ? "border-transparent bg-hero text-hero-foreground" : "bg-card text-foreground",
              )}
            >
              {on && <Check className="size-3.5" aria-hidden="true" />}
              {s}
            </button>
          );
        })}
      </div>
      <div className="flex gap-2">
        <Input
          aria-label="Add another subject"
          placeholder="Add another subject"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
        />
        <Button type="button" variant="secondary" onClick={add}>
          <Plus /> Add
        </Button>
      </div>
    </div>
  );
}

export function Onboarding({ defaultName }: { defaultName: string }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState(defaultName);
  const [college, setCollege] = useState("");
  const [course, setCourse] = useState("");
  const [year, setYear] = useState("1st year");
  const [semester, setSemester] = useState("Semester 1");
  const [subjects, setSubjects] = useState<string[]>([]);
  const [goal, setGoal] = useState(60);
  const [difficulty, setDifficulty] = useState<Difficulty>("beginner");
  const [withSamples, setWithSamples] = useState(true);
  const [busy, setBusy] = useState(false);
  const save = useSaveProfile();
  const qc = useQueryClient();

  const next = () => {
    if (step === 0 && !name.trim()) {
      toast.error("Please enter your name.");
      return;
    }
    if (step === 1 && subjects.length === 0) {
      toast.error("Pick at least one subject.");
      return;
    }
    setStep(step + 1);
  };

  const finish = async () => {
    setBusy(true);
    try {
      if (withSamples) await insertSampleData(sampleData(subjects));
      await save.mutateAsync({
        name: name.trim(),
        college: college.trim(),
        course: course.trim(),
        year,
        semester,
        subjects,
        difficulty,
        daily_goal_minutes: goal,
        onboarded: true,
      });
      await qc.invalidateQueries();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col gap-5 px-4 py-8">
      <Logo className="text-lg" />
      <div className="flex gap-1.5" aria-label={`Step ${step + 1} of 3`}>
        {[0, 1, 2].map((i) => (
          <span key={i} className={cn("h-1.5 flex-1 rounded-full", i <= step ? "bg-hero" : "bg-secondary")} />
        ))}
      </div>
      <SoftCard className="animate-rise space-y-4 p-5" key={step}>
        {step === 0 && (
          <>
            <div>
              <h1 className="text-2xl font-bold">Welcome! Tell us about you</h1>
              <p className="text-sm text-muted-foreground">This sets up your personal study space.</p>
            </div>
            <Field label="Your name" htmlFor="ob-name">
              <Input id="ob-name" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="College" htmlFor="ob-college">
              <Input id="ob-college" value={college} onChange={(e) => setCollege(e.target.value)} />
            </Field>
            <Field label="Course" htmlFor="ob-course">
              <Input id="ob-course" placeholder="e.g. B.Sc Computer Science" value={course} onChange={(e) => setCourse(e.target.value)} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Year" htmlFor="ob-year">
                <select id="ob-year" className={selectClass} value={year} onChange={(e) => setYear(e.target.value)}>
                  {["1st year", "2nd year", "3rd year", "4th year"].map((y) => (
                    <option key={y}>{y}</option>
                  ))}
                </select>
              </Field>
              <Field label="Semester" htmlFor="ob-sem">
                <select id="ob-sem" className={selectClass} value={semester} onChange={(e) => setSemester(e.target.value)}>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <option key={n}>{`Semester ${n}`}</option>
                  ))}
                </select>
              </Field>
            </div>
          </>
        )}
        {step === 1 && (
          <>
            <div>
              <h1 className="text-2xl font-bold">Choose your subjects</h1>
              <p className="text-sm text-muted-foreground">Your weekly quiz and planner use these.</p>
            </div>
            <SubjectChips selected={subjects} onChange={setSubjects} />
          </>
        )}
        {step === 2 && (
          <>
            <div>
              <h1 className="text-2xl font-bold">Set your study goal</h1>
              <p className="text-sm text-muted-foreground">You can change these any time in Profile.</p>
            </div>
            <Field label="Daily study goal" htmlFor="ob-goal">
              <select id="ob-goal" className={selectClass} value={goal} onChange={(e) => setGoal(Number(e.target.value))}>
                {[25, 50, 60, 90, 120, 180].map((m) => (
                  <option key={m} value={m}>{`${m} minutes a day`}</option>
                ))}
              </select>
            </Field>
            <Field label="Quiz level" htmlFor="ob-level">
              <select id="ob-level" className={cn(selectClass, "capitalize")} value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)}>
                {DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </Field>
            <label className="flex items-start gap-3 rounded-2xl bg-secondary p-3 text-sm">
              <Checkbox checked={withSamples} onCheckedChange={(v) => setWithSamples(v === true)} className="mt-0.5" />
              <span>
                <span className="font-semibold">Add sample data</span>
                <span className="block text-muted-foreground">
                  A few example tasks, classes, exams and notes you can edit or delete.
                </span>
              </span>
            </label>
          </>
        )}
      </SoftCard>
      <div className="flex gap-3">
        {step > 0 && (
          <Button variant="outline" className="h-12 rounded-full px-6" onClick={() => setStep(step - 1)} disabled={busy}>
            Back
          </Button>
        )}
        {step < 2 ? (
          <Button variant="hero" className="h-12 flex-1 rounded-full" onClick={next}>
            Continue
          </Button>
        ) : (
          <Button variant="hero" className="h-12 flex-1 rounded-full" onClick={finish} disabled={busy}>
            {busy ? "Setting up…" : "Start studying"}
          </Button>
        )}
      </div>
    </div>
  );
}
