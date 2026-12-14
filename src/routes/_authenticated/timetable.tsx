import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Bell, BellOff, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Empty, Field, FormDialog, Screen, SubjectInput, selectClass } from "@/components/study/ui";
import { timetableQuery, useDeleteRow, useSaveRow } from "@/hooks/use-study";
import { useProfile } from "@/hooks/use-summary";
import { DAY_NAMES } from "@/lib/study/logic";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/timetable")({
  head: () => ({ meta: [{ title: "Timetable — StudyVerse" }] }),
  component: TimetablePage,
});

type Form = { id?: string; day: number; subject: string; start_time: string; end_time: string; room: string; reminder: boolean };

function TimetablePage() {
  const profile = useProfile();
  const { data: entries } = useSuspenseQuery(timetableQuery);
  const save = useSaveRow("timetable_entries");
  const remove = useDeleteRow("timetable_entries");
  const weekday = new Date().getDay();
  const [day, setDay] = useState(weekday === 0 ? 1 : weekday);
  const [form, setForm] = useState<Form | null>(null);
  const list = entries.filter((e) => e.day === day);
  const set = (patch: Partial<Form>) => setForm((f) => (f ? { ...f, ...patch } : f));
  const formId = form?.id;

  const submit = () => {
    if (!form) return;
    const { id, ...rest } = form;
    save.mutate(
      { ...(id ? { id } : {}), ...rest, subject: rest.subject.trim(), room: rest.room.trim() },
      { onSuccess: () => setForm(null) },
    );
  };

  return (
    <Screen
      title="Timetable"
      subtitle="Monday to Saturday"
      back
      action={
        <Button
          variant="hero"
          className="rounded-full"
          onClick={() =>
            setForm({ day, subject: profile.subjects[0] ?? "", start_time: "09:00", end_time: "10:00", room: "", reminder: true })
          }
        >
          <Plus /> Add class
        </Button>
      }
    >
      <div role="tablist" aria-label="Day" className="grid grid-cols-6 gap-1.5">
        {DAY_NAMES.map((name, i) => (
          <button
            key={name}
            role="tab"
            aria-selected={day === i + 1}
            aria-label={name}
            onClick={() => setDay(i + 1)}
            className={cn(
              "rounded-2xl border py-2 text-sm font-semibold transition-colors",
              day === i + 1 ? "border-transparent bg-hero text-hero-foreground shadow-soft" : "bg-card",
            )}
          >
            {name.slice(0, 3)}
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <Empty>No classes on {DAY_NAMES[day - 1]}. Add one to build your week.</Empty>
      ) : (
        <ul className="space-y-2">
          {list.map((e) => (
            <li key={e.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card p-3 shadow-soft">
              <div className="rounded-xl bg-secondary px-2.5 py-1.5 text-center text-xs font-bold text-secondary-foreground">
                {e.start_time}
                <span className="block font-medium opacity-80">{e.end_time}</span>
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{e.subject}</p>
                <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                  {e.reminder ? <Bell className="size-3" aria-hidden="true" /> : <BellOff className="size-3" aria-hidden="true" />}
                  {e.room || "No room set"} · reminder {e.reminder ? "on" : "off"}
                </p>
              </div>
              <button
                type="button"
                aria-label={`Edit ${e.subject} at ${e.start_time}`}
                onClick={() => setForm({ id: e.id, day: e.day, subject: e.subject, start_time: e.start_time, end_time: e.end_time, room: e.room, reminder: e.reminder })}
                className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-secondary"
              >
                <Pencil className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <FormDialog
        open={form !== null}
        onOpenChange={(o) => !o && setForm(null)}
        title={formId ? "Edit class" : "New class"}
        onSubmit={submit}
        busy={save.isPending || remove.isPending}
        onDelete={formId ? () => remove.mutate(formId, { onSuccess: () => setForm(null) }) : undefined}
      >
        {form && (
          <>
            <Field label="Day" htmlFor="tt-day">
              <select id="tt-day" className={selectClass} value={form.day} onChange={(e) => set({ day: Number(e.target.value) })}>
                {DAY_NAMES.map((name, i) => (
                  <option key={name} value={i + 1}>{name}</option>
                ))}
              </select>
            </Field>
            <Field label="Subject" htmlFor="tt-subject">
              <SubjectInput id="tt-subject" value={form.subject} onChange={(subject) => set({ subject })} subjects={profile.subjects} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Starts" htmlFor="tt-start">
                <Input id="tt-start" type="time" required value={form.start_time} onChange={(e) => set({ start_time: e.target.value })} />
              </Field>
              <Field label="Ends" htmlFor="tt-end">
                <Input id="tt-end" type="time" required value={form.end_time} onChange={(e) => set({ end_time: e.target.value })} />
              </Field>
            </div>
            <Field label="Room" htmlFor="tt-room">
              <Input id="tt-room" value={form.room} onChange={(e) => set({ room: e.target.value })} placeholder="Optional" />
            </Field>
            <label className="flex items-center justify-between rounded-2xl bg-secondary p-3 text-sm font-medium">
              Remind me 10 minutes before
              <Switch checked={form.reminder} onCheckedChange={(reminder) => set({ reminder })} />
            </label>
          </>
        )}
      </FormDialog>
    </Screen>
  );
}
