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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- AI calls use `@lovable.dev/ai-gateway` only from `src/lib/*.server.ts`, with a Gemini model: the owner asked for Gemini and keys must stay off the browser.
- The `briefs` table has no RLS policies; read/write it only through server functions with `supabaseAdmin`, fetching by id: briefs are private-link only, never listable.
- Brief shape, labels and markdown export live in `src/lib/brief-schema.ts`; server, UI and export all parse through `briefSchema` so model output is validated once.
- Routes: `/` landing, `/app` workspace, `/brief/$id` saved brief.
- Brief editing is inline: `EditableBrief` (`src/components/brief-editor.tsx`) holds the brief and autosaves the whole brief by id through `updateBriefFn`, one save at a time; `BriefView` renders the editable items. The private link is the only access check, so anyone holding it can edit.
- Pure brief operations (move between buckets, clean, export, questions text) live in `src/lib/brief-schema.ts` with tests in `src/test`: UI stays free of brief rules.
- The `idea` column and `IdeaInput` hold the pasted client request; names kept to avoid a schema change.
- Briefs saved in an earlier shape are mapped to the current one by `fromLegacy` inside `briefSchema`; extend it instead of migrating rows when the shape changes, so old private links keep opening.
