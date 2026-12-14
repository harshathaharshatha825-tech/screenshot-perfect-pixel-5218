import { Link } from "@tanstack/react-router";
import { BarChart3, CalendarCheck, Home, Sparkles, User } from "lucide-react";

const items = [
  { to: "/home", label: "Home", icon: Home },
  { to: "/planner", label: "Planner", icon: CalendarCheck },
  { to: "/quiz", label: "Quiz", icon: Sparkles },
  { to: "/progress", label: "Progress", icon: BarChart3 },
  { to: "/profile", label: "Profile", icon: User },
] as const;

export function BottomNav() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-md px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <ul className="grid grid-cols-5 rounded-3xl border bg-card/90 p-1.5 shadow-soft backdrop-blur-md">
        {items.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              className="flex flex-col items-center gap-0.5 rounded-2xl px-1 py-2 text-[11px] font-medium text-muted-foreground transition-all"
              activeProps={{ className: "bg-hero !text-hero-foreground shadow-soft" }}
            >
              <Icon className="size-5" aria-hidden="true" />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
