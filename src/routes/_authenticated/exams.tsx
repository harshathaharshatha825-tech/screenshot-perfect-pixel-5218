import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { format, parseISO } from "date-fns";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Empty, Field, FormDialog, Screen, SubjectInput } from "@/components/study/ui";
import { examsQuery, useDeleteRow, useSaveRow, type Exam } from "@/hooks/use-study";
import { useProfile } from "@/hooks/use-summary";
import { dateKey, daysUntil, shiftKey } from "@/lib/study/logic";

export const Route = createFileRoute("/_authenticated/exams")({
  head: () => ({ meta: [{ title: "Exam countdown — StudyVerse" }] }),
  component: ExamsPage,
});

type Form = { id?: string; name: string; subject: string; exam_date: string };

function ExamsPage() {
  const profile = useProfile();
  const { data: exams } = useSuspenseQuery(examsQuery);
  const save = useSaveRow("exams");
  const remove = useDeleteRow("exams");
  const [form, setForm] = useState<Form | null>(null);
  const today = dateKey();
  const upcoming = exams.filter((e) => e.exam_date >= today);
  const past = exams.filter((e) => e.exam_date < today);
  const set = (patch: Partial<Form>) => setForm((f) => (f ? { ...f, ...patch } : f));
  const formId = form?.id;

  const submit = () => {
    if (!form) return;
    save.mutate(
      { ...(form.id ? { id: form.id } : {}), name: form.name.trim(), subject: form.subject.trim(), exam_date: form.exam_date },
      { onSuccess: () => setForm(null) },
    );
  };
  const row = (e: Exam, isPast: boolean) => {
    const left = daysUntil(e.exam_date, today);
    return (
      <li key={e.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-3xl border bg-card p-3 shadow-soft">
        <div className={`grid size-16 place-items-center rounded-2xl text-center ${isPast ? "bg-muted text-muted-foreground" : "bg-hero text-hero-foreground"}`}>
          <div>
            <span className="block text-xl font-extrabold leading-none">{isPast ? "✓" : left}</span>
            <span className="text-[10px] font-medium">{isPast ? "done" : left === 1 ? "day left" : "days left"}</span>
          </div>
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{e.name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {e.subject} · {format(parseISO(e.exam_date), "EEE, d MMM yyyy")}
          </p>
        </div>
        <button
          type="button"
          aria-label={`Edit ${e.name}`}
          onClick={() => setForm({ id: e.id, name: e.name, subject: e.subject, exam_date: e.exam_date })}
          className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-secondary"
        >
          <Pencil className="size-4" aria-hidden="true" />
        </button>
      </li>
    );
  };

  return (
    <Screen
      title="Exam countdown"
      subtitle={`${upcoming.length} upcoming`}
      back
      action={
        <Button
          variant="hero"
          className="rounded-full"
          onClick={() => setForm({ name: "", subject: profile.subjects[0] ?? "", exam_date: shiftKey(today, 7) })}
        >
          <Plus /> Add exam
        </Button>
      }
    >
      {upcoming.length === 0 ? <Empty>No upcoming exams. Add one to start the countdown.</Empty> : <ul className="space-y-2">{upcoming.map((e) => row(e, false))}</ul>}
      {past.length > 0 && (
        <>
          <h2 className="text-sm font-bold text-muted-foreground">Past exams</h2>
          <ul className="space-y-2">{past.map((e) => row(e, true))}</ul>
        </>
      )}
      <FormDialog
        open={form !== null}
        onOpenChange={(o) => !o && setForm(null)}
        title={formId ? "Edit exam" : "New exam"}
        onSubmit={submit}
        busy={save.isPending || remove.isPending}
        onDelete={formId ? () => remove.mutate(formId, { onSuccess: () => setForm(null) }) : undefined}
      >
        {form && (
          <>
            <Field label="Exam name" htmlFor="exam-name">
              <Input id="exam-name" required value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Semester exam" />
            </Field>
            <Field label="Subject" htmlFor="exam-subject">
              <SubjectInput id="exam-subject" value={form.subject} onChange={(subject) => set({ subject })} subjects={profile.subjects} />
            </Field>
            <Field label="Exam date" htmlFor="exam-date">
              <Input id="exam-date" type="date" required value={form.exam_date} onChange={(e) => set({ exam_date: e.target.value })} />
            </Field>
          </>
        )}
      </FormDialog>
    </Screen>
  );
}
