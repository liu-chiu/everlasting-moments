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

<!-- AGENT-MEMORY:BEGIN -->

- Keep attendance-dependent RSVP field visibility in the pure `rsvpFieldsFor` helper so the decline rules have focused tests.
- Gift QR downloads use the fixed `/api/public/gift-qr` server route to avoid third-party CORS; keep it restricted to the two configured gifts, never an arbitrary URL proxy.
- Keep music shuffle and invitation timing rules in `music-playback`; the music provider owns one audio element and retries policy-blocked playback on guest interaction so opening and song changes stay synchronized.
- Wish reactions are stored in `public.wish_reactions` and accessed only through the `get_wish_reaction_summary` and `toggle_wish_reaction` SECURITY DEFINER RPCs so guests can react without signing in while preventing cross-visitor deletion or ID scraping.
- Animate invitation levitation on a preserve-3d wrapper separate from the interactive card transform so rotation, zoom, and Safari face visibility remain independent; pause while dragging and respect reduced motion.

<!-- AGENT-MEMORY:END -->
