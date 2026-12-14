import type { TablesInsert } from "@/integrations/supabase/types";
import { dateKey, shiftKey } from "./logic";

/** Starter rows a new student can choose to load, built around their own subjects. */
export function sampleData(subjects: string[]) {
  const today = dateKey();
  const s = (i: number) => subjects[i % Math.max(subjects.length, 1)] ?? "General";
  const tasks: TablesInsert<"tasks">[] = [
    { subject: s(0), topic: "Revise today's lecture notes", due_date: today, due_time: "17:00", priority: "high" },
    { subject: s(1), topic: "Solve 5 practice questions", due_date: today, due_time: "19:30", priority: "medium" },
    { subject: s(2), topic: "Read the next chapter", due_date: shiftKey(today, 1), priority: "low" },
    { subject: s(0), topic: "Finish assignment draft", due_date: shiftKey(today, 3), due_time: "21:00", priority: "high" },
  ];
  const slots: [string, string][] = [["09:00", "10:00"], ["10:15", "11:15"], ["11:30", "12:30"]];
  const timetable: TablesInsert<"timetable_entries">[] = [1, 2, 3, 4, 5, 6].flatMap((day) =>
    slots.slice(0, day === 6 ? 2 : 3).map(([start_time, end_time], i) => ({
      day,
      subject: s(day + i),
      start_time,
      end_time,
      room: `Room ${101 + ((day + i) % 4)}`,
    })),
  );
  const exams: TablesInsert<"exams">[] = [
    { name: "Unit Test 1", subject: s(0), exam_date: shiftKey(today, 9) },
    { name: "Mid-semester exam", subject: s(1), exam_date: shiftKey(today, 24) },
  ];
  const notes: TablesInsert<"notes">[] = [
    {
      subject: s(0),
      title: "Key points to remember",
      content: "Write the main ideas from class in your own words.\n\n• Definition\n• One example\n• One common mistake",
      is_difficult: false,
    },
    {
      subject: s(1),
      title: "Topic I find hard",
      content: "List what is confusing and one question to ask in class.",
      is_difficult: true,
      revision_date: shiftKey(today, 1),
    },
  ];
  return { tasks, timetable, exams, notes };
}
