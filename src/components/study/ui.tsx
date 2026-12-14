import type { FormEvent, ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-display font-bold", className)}>
      <img src="/favicon.svg" alt="" width={28} height={28} className="size-7 rounded-lg" />
      StudyVerse
    </span>
  );
}

export function Screen({
  title,
  subtitle,
  back = false,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="animate-rise space-y-5">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 pt-6">
        <div className="flex min-w-0 items-center gap-3">
          {back && (
            <Link
              to="/home"
              aria-label="Back to home"
              className="grid size-10 shrink-0 place-items-center rounded-full bg-card shadow-soft"
            >
              <ArrowLeft className="size-5" />
            </Link>
          )}
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-bold">{title}</h1>
            {subtitle && <p className="truncate text-sm text-muted-foreground">{subtitle}</p>}
          </div>
        </div>
        {action}
      </header>
      {children}
    </div>
  );
}

export function SoftCard({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section className={cn("rounded-3xl border bg-card p-4 shadow-soft", className)}>
      {children}
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
      {children}
    </p>
  );
}

export function ProgressRing({
  value,
  size = 96,
  children,
  className,
}: {
  value: number;
  size?: number;
  children?: ReactNode;
  className?: string;
}) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value));
  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={r} fill="none" stroke="currentColor" strokeWidth="9" opacity="0.22" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

export function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

export const selectClass =
  "h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring";

export function FormDialog({
  open,
  onOpenChange,
  title,
  onSubmit,
  onDelete,
  busy = false,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  onSubmit: () => void;
  onDelete?: (() => void) | undefined;
  busy?: boolean;
  children: ReactNode;
}) {
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-sm overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="sr-only">{title} form</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {children}
          <div className="flex gap-2 pt-1">
            {onDelete && (
              <Button type="button" variant="outline" onClick={onDelete} disabled={busy}>
                Delete
              </Button>
            )}
            <Button type="submit" variant="hero" className="flex-1" disabled={busy}>
              Save
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function SubjectInput({
  id,
  value,
  onChange,
  subjects,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  subjects: string[];
}) {
  return (
    <>
      <input
        id={id}
        list={`${id}-list`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        placeholder="Pick or type a subject"
        className={selectClass}
      />
      <datalist id={`${id}-list`}>
        {subjects.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
    </>
  );
}
