import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";
import { XP, dateKey, quizXp } from "@/lib/study/logic";

export type Profile = Tables<"profiles">;
export type Task = Tables<"tasks">;
export type TimetableEntry = Tables<"timetable_entries">;
export type Exam = Tables<"exams">;
export type Note = Tables<"notes">;
export type QuizAttempt = Tables<"quiz_attempts">;
export type StudyDay = {
  date: string;
  xp: number;
  minutes: number;
  tasks: number;
  focus: number;
  quizzes: number;
  revisions: number;
};

function ok<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}
const must = (res: { error: { message: string } | null }) => {
  if (res.error) throw new Error(res.error.message);
};

// Row-level rules return only the signed-in student's rows, so no user filter is needed.
export const profileQuery = queryOptions({
  queryKey: ["profiles"],
  queryFn: async () => ok(await supabase.from("profiles").select("*").maybeSingle()),
});
export const tasksQuery = queryOptions({
  queryKey: ["tasks"],
  queryFn: async () =>
    ok(await supabase.from("tasks").select("*").order("due_date").order("due_time")) ?? [],
});
export const timetableQuery = queryOptions({
  queryKey: ["timetable_entries"],
  queryFn: async () =>
    ok(await supabase.from("timetable_entries").select("*").order("start_time")) ?? [],
});
export const examsQuery = queryOptions({
  queryKey: ["exams"],
  queryFn: async () => ok(await supabase.from("exams").select("*").order("exam_date")) ?? [],
});
export const notesQuery = queryOptions({
  queryKey: ["notes"],
  queryFn: async () =>
    ok(await supabase.from("notes").select("*").order("updated_at", { ascending: false })) ?? [],
});
export const quizQuery = queryOptions({
  queryKey: ["quiz_attempts"],
  queryFn: async () =>
    ok(await supabase.from("quiz_attempts").select("*").order("created_at", { ascending: false })) ??
    [],
});
export const daysQuery = queryOptions({
  queryKey: ["study_days"],
  queryFn: async (): Promise<StudyDay[]> => {
    const rows = ok(await supabase.from("study_days").select("*").order("activity_date")) ?? [];
    return rows.flatMap((r) =>
      r.activity_date
        ? [
            {
              date: r.activity_date,
              xp: r.xp ?? 0,
              minutes: r.minutes ?? 0,
              tasks: r.tasks ?? 0,
              focus: r.focus_sessions ?? 0,
              quizzes: r.quizzes ?? 0,
              revisions: r.revisions ?? 0,
            },
          ]
        : [],
    );
  },
});
export const leaderboardQuery = queryOptions({
  queryKey: ["leaderboard"],
  queryFn: async () => ok(await supabase.rpc("get_leaderboard")) ?? [],
});

export const coreQueries = [
  profileQuery,
  tasksQuery,
  timetableQuery,
  examsQuery,
  notesQuery,
  quizQuery,
  daysQuery,
] as const;

const fail = (e: Error) => toast.error(`Couldn't save. ${e.message}`);

type CrudTable = "tasks" | "timetable_entries" | "exams" | "notes";

/** Adds a row, or updates it when the row carries an id. */
export function useSaveRow<N extends CrudTable>(table: N) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (row: TablesInsert<N>) =>
      must(
        await supabase
          .from(table as "tasks")
          .upsert(row as unknown as TablesInsert<"tasks">),
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: [table] }),
    onError: fail,
  });
}

export function useDeleteRow(table: CrudTable) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      must(await supabase.from(table as "tasks").delete().eq("id", id));
      // A deleted task must not keep earning streak or XP credit it no longer backs.
      if (table === "tasks") must(await supabase.from("study_activities").delete().eq("ref_id", id));
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: [table] });
      void qc.invalidateQueries({ queryKey: ["study_days"] });
    },
    onError: fail,
  });
}

export function useSaveProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (row: TablesInsert<"profiles">) =>
      must(await supabase.from("profiles").upsert({ ...row, updated_at: new Date().toISOString() })),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["profiles"] });
      void qc.invalidateQueries({ queryKey: ["leaderboard"] });
    },
    onError: fail,
  });
}

/** Marks a task done (earning XP once) or back to pending (removing that XP). */
export function useToggleTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (task: Task) => {
      const completed = !task.completed;
      must(
        await supabase
          .from("tasks")
          .update({ completed, completed_at: completed ? new Date().toISOString() : null })
          .eq("id", task.id),
      );
      must(await supabase.from("study_activities").delete().eq("ref_id", task.id));
      if (completed) {
        must(
          await supabase.from("study_activities").insert({
            kind: "task",
            activity_date: dateKey(),
            xp: XP.task,
            detail: `${task.subject}: ${task.topic}`,
            ref_id: task.id,
          }),
        );
      }
      return completed;
    },
    onSuccess: (completed) => {
      if (completed) toast.success(`Task done! +${XP.task} XP`);
      void qc.invalidateQueries({ queryKey: ["tasks"] });
      void qc.invalidateQueries({ queryKey: ["study_days"] });
    },
    onError: fail,
  });
}

export function useLogActivity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (row: Omit<TablesInsert<"study_activities">, "activity_date">) =>
      must(await supabase.from("study_activities").insert({ ...row, activity_date: dateKey() })),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["study_days"] }),
    onError: fail,
  });
}

export function useSaveQuiz() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (attempt: TablesInsert<"quiz_attempts">) => {
      must(await supabase.from("quiz_attempts").insert(attempt));
      must(
        await supabase.from("study_activities").insert({
          kind: "quiz",
          activity_date: dateKey(),
          xp: quizXp(attempt.score),
          detail: `Weekly quiz ${attempt.week_key}: ${attempt.score}/10`,
        }),
      );
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["quiz_attempts"] });
      void qc.invalidateQueries({ queryKey: ["study_days"] });
    },
    onError: fail,
  });
}

export async function insertSampleData(data: {
  tasks: TablesInsert<"tasks">[];
  timetable: TablesInsert<"timetable_entries">[];
  exams: TablesInsert<"exams">[];
  notes: TablesInsert<"notes">[];
}) {
  must(await supabase.from("tasks").insert(data.tasks));
  must(await supabase.from("timetable_entries").insert(data.timetable));
  must(await supabase.from("exams").insert(data.exams));
  must(await supabase.from("notes").insert(data.notes));
}
