<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Study rules (streak, XP, levels, weekly quiz picking, dates) are pure functions in `src/lib/study/logic.ts`, tested in `src/test/study-logic.test.ts`. Why: pages stay thin and the rules stay testable.
- Streaks, XP and progress are derived from `study_activities` (read per day through the `study_days` view); never store them as counters. Why: one source of truth, no drift.
- All data reads/writes go through `src/hooks/use-study.ts` (query options + mutations) with the browser client under RLS; signed-in pages live under `src/routes/_authenticated/`, whose layout loader preloads the student's data. Why: one place for cache keys.
- Quiz questions live in `src/lib/study/quiz-bank.ts` (correct answer first; options are shuffled when picked). No AI calls. Why: the owner wants no paid dependencies.
- Shared screen pieces (Screen, FormDialog, Field, ProgressRing) are in `src/components/study/ui.tsx`.
