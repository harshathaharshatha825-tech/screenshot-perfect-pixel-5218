import { format, parseISO } from "date-fns";
import { Check, Pencil } from "lucide-react";
import { useToggleTask, type Task } from "@/hooks/use-study";
import { cn } from "@/lib/utils";

const priorityClass: Record<string, string> = {
  high: "bg-destructive/15 text-destructive",
  medium: "bg-warning/15 text-warning",
  low: "bg-success/15 text-success",
};

export function TaskRow({ task, onEdit }: { task: Task; onEdit?: (task: Task) => void }) {
  const toggle = useToggleTask();
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card p-3">
      <button
        type="button"
        role="checkbox"
        aria-checked={task.completed}
        aria-label={`Mark "${task.topic}" as ${task.completed ? "pending" : "done"}`}
        disabled={toggle.isPending}
        onClick={() => toggle.mutate(task)}
        className={cn(
          "grid size-7 place-items-center rounded-full border-2 transition-colors",
          task.completed ? "border-transparent bg-hero text-hero-foreground" : "border-primary/50",
        )}
      >
        {task.completed && <Check className="size-4" aria-hidden="true" />}
      </button>
      <div className="min-w-0">
        <p className={cn("truncate text-sm font-semibold", task.completed && "text-muted-foreground line-through")}>
          {task.topic}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {task.subject} · {format(parseISO(task.due_date), "EEE d MMM")}
          {task.due_time ? ` · ${task.due_time}` : ""}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize", priorityClass[task.priority])}>
          {task.priority}
        </span>
        {onEdit && (
          <button
            type="button"
            aria-label={`Edit "${task.topic}"`}
            onClick={() => onEdit(task)}
            className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-secondary"
          >
            <Pencil className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </li>
  );
}
