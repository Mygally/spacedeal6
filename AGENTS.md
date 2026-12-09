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
- Read PLAN.md first: it is the full validated spec and progress checklist; tick items there when done.
- Backend is the owner's external Supabase (schema in docs/schema_supabase_complet.sql); do not enable Lovable Cloud.
- App UI components live in src/components/app; visual reference is docs/visuel-reference-dashboard.png.

- Private screens live under `_authenticated`; its client-only gate validates the Supabase user to avoid anonymous rendering and refresh loops.
- Dashboard reads and agent creation use authenticated server functions with the generated RLS client; the client bearer middleware preserves existing request protections.
- Agent creation and its audit event use a SECURITY INVOKER SQL transaction so neither can succeed alone.
- Realtime subscribes only to owner-filtered INSERT/UPDATE events and removes channels on unmount to prevent leaks.

- Agent lifecycle mutations use the owner-scoped SECURITY INVOKER manage_agent_with_audit RPC so each change and its audit commit atomically.
- Named workspace routes reuse the imported Dashboard shell; section reads are authenticated, owner-scoped and paginated, with mailbox reads additionally requiring an agent ID.
- Outbound mail goes through prepare_outbound_mailgun_email (forces the agent From and logs) then src/lib/mailgun.server.ts; failures mark the row failed and log email_failed.
- Inbound mail: /api/public/mailgun/inbound verifies Mailgun HMAC (15 min skew) before any DB access, then ingest_inbound_email_for_agent does dedupe, contact resolution, email and audit atomically.
- The agent engine (agent-engine.server.ts) runs only server-side via the AI Gateway; the agent's model goes through resolveAgentModel (fallback openai/gpt-6-astra) so unsupported stored values never break calls.
- Send-mode toggling reuses manage_agent_with_audit 'update' with the full agent payload, keeping one audited mutation path.
