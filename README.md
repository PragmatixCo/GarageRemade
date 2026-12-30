# GarageRemade

The Next.js app serves the public pages. The Stage 1 specimen remains viewable at `design-system/index.html`. The build copies its shared assets into `public/design-system`.

## Local development

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm test
pnpm build
```

Open [http://localhost:3000](http://localhost:3000). The marketing pages work independently of Supabase. With JavaScript enabled, the consultation form can prepare an email draft if online intake is unavailable. The consultation page also lists direct contact details. All garage pictures and video on the current site are labelled illustrative concepts.

## Supabase and private review

1. Apply pending files in `supabase/migrations` in version order. Provision the approved review email in `garageremade_private.review_admins` via a database administrator. The address must match a verified Google identity.
2. Copy `.env.example` to `.env.local` and set the Supabase URL and publishable key. Keep `SUPABASE_SECRET_KEY` on the server. The app uses it only for consultation writes. For a custom reverse proxy that preserves the browser’s Host header, set `APP_ORIGIN` to its public HTTPS origin. [Supabase API keys](https://supabase.com/docs/guides/api/api-keys)
3. Enable the Google provider in Supabase Auth with the approved Google OAuth client. Register the Supabase Auth callback in Google Cloud and allow the exact application callback, such as `http://localhost:3000/auth/callback`, in Supabase. The callback address must use the hostname actually opened in the browser. Add an approved Preview URL separately when it exists. [Supabase Google sign-in](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) · [Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
4. Open `/admin`, sign in with Google and turn on page comments. The dashboard has entries for the Stage 2 website and the Stage 1 design specimen, including its colours and buttons. Select **Add pin** and click a spot on the page, or choose a section using the keyboard-friendly picker. Pins store the page, a position relative to the closest named element, and their comment. **Resolve** and **Reopen** are available in the page’s comments panel.

Only explicitly approved, authenticated reviewers can read or write pins. If a page changes substantially, a pin remains attached to its named section or falls back to its page position.

## Consultation intake

When the database is configured, the server validates and stores each request before confirming receipt. The form includes a request ID so resubmitting the same request reuses the saved record. View incoming requests in the `garageremade_consultations` table in Supabase.

For the live project, apply the outbox migration before deploying. Set `POSTMARK_NOTIFICATIONS_ENABLED=true` with the live Postmark server token and the approved sender and staff inbox. Set a separate `CRON_SECRET` for the Vercel retry job. Keep these credentials server-side. Intake queues the staff notification with the request, then tries to send it after acknowledging receipt. The daily cron retries pending jobs, and the worker checks Postmark for an earlier send before resubmitting. `sent` records Postmark acceptance and its message ID. Postmark Activity shows the delivery result. Inspect `failed` entries and the last safe error code in Supabase. With notifications disabled, new requests store `unconfigured`. Pre-launch requests are excluded from the notification queue.

Keep the local workspace as the primary development environment. Vercel can build previews from development branches. For production, verify the upload list with `vercel deploy --dry --json`, then stage the approved website files with `vercel deploy --prod --skip-domain`. The GarageRemade domains continue serving their current deployment until you promote the verified build. Search indexing requires the explicit production indexing flag. Use placeholder imagery and synthetic enquiries while reviewing the site.
