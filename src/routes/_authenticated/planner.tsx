import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TaskRow } from "@/components/study/task-row";
import { Empty, Field, FormDialog, Screen, SubjectInput, selectClass } from "@/components/study/ui";
import { tasksQuery, useDeleteRow, useSaveRow, type Task } from "@/hooks/use-study";
import { useProfile } from "@/hooks/use-summary";
import { dateKey } from "@/lib/study/logic";

export const Route = createFileRoute("/_authenticated/planner")({
  head: () => ({ meta: [{ title: "Planner — StudyVerse" }] }),
  component: PlannerPage,
});

type Form = { id?: string; subject: string; topic: string; due_date: string; due_time: string; priority: string };

function PlannerPage() {
  const profile = useProfile();
  const { data: tasks } = useSuspenseQuery(tasksQuery);
  const save = useSaveRow("tasks");
  const remove = useDeleteRow("tasks");
  const [form, setForm] = useState<Form | null>(null);
  const pending = tasks.filter((t) => !t.completed);
  const completed = tasks.filter((t) => t.completed);

  const blank = (): Form => ({
    subject: profile.subjects[0] ?? "",
    topic: "",
    due_date: dateKey(),
    due_time: "",
    priority: "medium",
  });
  const edit = (t: Task): Form => ({
    id: t.id,
    subject: t.subject,
    topic: t.topic,
    due_date: t.due_date,
    due_time: t.due_time ?? "",
    priority: t.priority,
  });
  const submit = () => {
    if (!form) return;
    save.mutate(
      {
        ...(form.id ? { id: form.id } : {}),
        subject: form.subject.trim(),
        topic: form.topic.trim(),
        due_date: form.due_date,
        due_time: form.due_time || null,
        priority: form.priority,
      },
      { onSuccess: () => setForm(null) },
    );
  };
  const set = (patch: Partial<Form>) => setForm((f) => (f ? { ...f, ...patch } : f));
  const formId = form?.id;

  return (
    <Screen
      title="Study planner"
      subtitle={`${pending.length} pending · ${completed.length} completed`}
      action={
        <Button variant="hero" className="rounded-full" onClick={() => setForm(blank())}>
          <Plus /> Add task
        </Button>
      }
    >
      <Tabs defaultValue="pending">
        <TabsList className="grid w-full grid-cols-2 rounded-full">
          <TabsTrigger value="pending" className="rounded-full">Pending ({pending.length})</TabsTrigger>
          <TabsTrigger value="completed" className="rounded-full">Completed ({completed.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="pending">
          {pending.length === 0 ? (
            <Empty>All clear! Add a task to plan your next study session.</Empty>
          ) : (
            <ul className="space-y-2">
              {pending.map((t) => (
                <TaskRow key={t.id} task={t} onEdit={(x) => setForm(edit(x))} />
              ))}
            </ul>
          )}
        </TabsContent>
        <TabsContent value="completed">
          {completed.length === 0 ? (
            <Empty>Completed tasks will show here.</Empty>
          ) : (
            <ul className="space-y-2">
              {completed.map((t) => (
                <TaskRow key={t.id} task={t} onEdit={(x) => setForm(edit(x))} />
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>

      <FormDialog
        open={form !== null}
        onOpenChange={(o) => !o && setForm(null)}
        title={formId ? "Edit task" : "New task"}
        onSubmit={submit}
        busy={save.isPending || remove.isPending}
        onDelete={formId ? () => remove.mutate(formId, { onSuccess: () => setForm(null) }) : undefined}
      >
        {form && (
          <>
            <Field label="Subject" htmlFor="task-subject">
              <SubjectInput id="task-subject" value={form.subject} onChange={(subject) => set({ subject })} subjects={profile.subjects} />
            </Field>
            <Field label="Topic" htmlFor="task-topic">
              <Input id="task-topic" required value={form.topic} onChange={(e) => set({ topic: e.target.value })} placeholder="What will you study?" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Date" htmlFor="task-date">
                <Input id="task-date" type="date" required value={form.due_date} onChange={(e) => set({ due_date: e.target.value })} />
              </Field>
              <Field label="Time" htmlFor="task-time">
                <Input id="task-time" type="time" value={form.due_time} onChange={(e) => set({ due_time: e.target.value })} />
              </Field>
            </div>
            <Field label="Priority" htmlFor="task-priority">
              <select id="task-priority" className={selectClass} value={form.priority} onChange={(e) => set({ priority: e.target.value })}>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </Field>
          </>
        )}
      </FormDialog>
    </Screen>
  );
}
