import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { format, parseISO } from "date-fns";
import { AlertTriangle, Check, Pencil, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Empty, Field, FormDialog, Screen, SubjectInput } from "@/components/study/ui";
import { notesQuery, useDeleteRow, useLogActivity, useSaveRow, type Note } from "@/hooks/use-study";
import { useProfile } from "@/hooks/use-summary";
import { XP, dateKey, shiftKey } from "@/lib/study/logic";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/notes")({
  validateSearch: (s: Record<string, unknown>): { q?: string; subject?: string } => {
    const q = s["q"];
    const subject = s["subject"];
    return {
      ...(typeof q === "string" && q ? { q } : {}),
      ...(typeof subject === "string" && subject ? { subject } : {}),
    };
  },
  head: () => ({ meta: [{ title: "Notes & revision — StudyVerse" }] }),
  component: NotesPage,
});

type Form = { id?: string; subject: string; title: string; content: string; is_difficult: boolean; revision_date: string };

function NotesPage() {
  const profile = useProfile();
  const { q = "", subject = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: notes } = useSuspenseQuery(notesQuery);
  const save = useSaveRow("notes");
  const remove = useDeleteRow("notes");
  const log = useLogActivity();
  const [form, setForm] = useState<Form | null>(null);
  const today = dateKey();
  const set = (patch: Partial<Form>) => setForm((f) => (f ? { ...f, ...patch } : f));
  const formId = form?.id;

  const subjects = [...new Set(notes.map((n) => n.subject))];
  const needle = q.trim().toLowerCase();
  const shown = notes.filter(
    (n) =>
      (!subject || n.subject === subject) &&
      (!needle || `${n.title} ${n.content} ${n.subject}`.toLowerCase().includes(needle)),
  );

  const setSearch = (patch: { q?: string; subject?: string }) =>
    void navigate({
      to: ".",
      replace: true,
      search: (prev) => {
        const next = { ...prev, ...patch };
        return {
          ...(next.q ? { q: next.q } : {}),
          ...(next.subject ? { subject: next.subject } : {}),
        };
      },
    });

  const submit = () => {
    if (!form) return;
    save.mutate(
      {
        ...(form.id ? { id: form.id } : {}),
        subject: form.subject.trim(),
        title: form.title.trim(),
        content: form.content,
        is_difficult: form.is_difficult,
        revision_date: form.revision_date || null,
        updated_at: new Date().toISOString(),
      },
      { onSuccess: () => setForm(null) },
    );
  };

  // Revising a note is a study activity: it earns XP and schedules the next revision.
  const revised = (n: Note) => {
    log.mutate(
      { kind: "revision", xp: XP.revision, minutes: 10, detail: `Revised: ${n.title}` },
      {
        onSuccess: () => {
          save.mutate({ id: n.id, subject: n.subject, title: n.title, revision_date: shiftKey(today, 7) });
          toast.success(`Revised! +${XP.revision} XP. Next revision in 7 days.`);
        },
      },
    );
  };

  return (
    <Screen
      title="Notes & revision"
      subtitle={`${notes.length} note${notes.length === 1 ? "" : "s"}`}
      back
      action={
        <Button
          variant="hero"
          className="rounded-full"
          onClick={() => setForm({ subject: profile.subjects[0] ?? "", title: "", content: "", is_difficult: false, revision_date: "" })}
        >
          <Plus /> New note
        </Button>
      }
    >
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          aria-label="Search notes"
          placeholder="Search notes"
          className="h-11 rounded-full bg-card pl-9"
          value={q}
          onChange={(e) => setSearch({ q: e.target.value })}
        />
      </div>
      {subjects.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {["", ...subjects].map((s) => (
            <button
              key={s || "all"}
              type="button"
              aria-pressed={subject === s}
              onClick={() => setSearch({ subject: s })}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-semibold",
                subject === s ? "border-transparent bg-hero text-hero-foreground" : "bg-card",
              )}
            >
              {s || "All subjects"}
            </button>
          ))}
        </div>
      )}
      {shown.length === 0 ? (
        <Empty>{notes.length === 0 ? "No notes yet. Write your first one." : "No notes match your search."}</Empty>
      ) : (
        <ul className="space-y-3">
          {shown.map((n) => {
            const due = n.revision_date !== null && n.revision_date <= today;
            return (
              <li key={n.id} className="rounded-3xl border bg-card p-4 shadow-soft">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-primary">{n.subject}</p>
                    <h2 className="truncate text-base font-bold">{n.title}</h2>
                  </div>
                  <button
                    type="button"
                    aria-label={`Edit note ${n.title}`}
                    onClick={() =>
                      setForm({ id: n.id, subject: n.subject, title: n.title, content: n.content, is_difficult: n.is_difficult, revision_date: n.revision_date ?? "" })
                    }
                    className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-secondary"
                  >
                    <Pencil className="size-4" aria-hidden="true" />
                  </button>
                </div>
                {n.content && <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm text-muted-foreground">{n.content}</p>}
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  {n.is_difficult && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2 py-1 font-semibold text-warning">
                      <AlertTriangle className="size-3" aria-hidden="true" /> Difficult topic
                    </span>
                  )}
                  {n.revision_date && (
                    <span className={cn("rounded-full px-2 py-1 font-semibold", due ? "bg-destructive/15 text-destructive" : "bg-secondary text-secondary-foreground")}>
                      {due ? "Revision due" : `Revise on ${format(parseISO(n.revision_date), "d MMM")}`}
                    </span>
                  )}
                  {due && (
                    <Button size="sm" variant="secondary" className="ml-auto rounded-full" disabled={log.isPending} onClick={() => revised(n)}>
                      <Check /> Mark revised
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <FormDialog
        open={form !== null}
        onOpenChange={(o) => !o && setForm(null)}
        title={formId ? "Edit note" : "New note"}
        onSubmit={submit}
        busy={save.isPending || remove.isPending}
        onDelete={formId ? () => remove.mutate(formId, { onSuccess: () => setForm(null) }) : undefined}
      >
        {form && (
          <>
            <Field label="Subject" htmlFor="note-subject">
              <SubjectInput id="note-subject" value={form.subject} onChange={(s) => set({ subject: s })} subjects={profile.subjects} />
            </Field>
            <Field label="Title" htmlFor="note-title">
              <Input id="note-title" required value={form.title} onChange={(e) => set({ title: e.target.value })} />
            </Field>
            <Field label="Note" htmlFor="note-content">
              <Textarea id="note-content" rows={5} value={form.content} onChange={(e) => set({ content: e.target.value })} />
            </Field>
            <label className="flex items-center justify-between rounded-2xl bg-secondary p-3 text-sm font-medium">
              This is a difficult topic
              <Switch checked={form.is_difficult} onCheckedChange={(v) => set({ is_difficult: v })} />
            </label>
            <Field label="Revision reminder date" htmlFor="note-revise">
              <Input id="note-revise" type="date" value={form.revision_date} onChange={(e) => set({ revision_date: e.target.value })} />
            </Field>
          </>
        )}
      </FormDialog>
    </Screen>
  );
}
