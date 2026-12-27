# Project rules

- Keep the authentication logo and SVG favicon identical, using the original tan sleeve artwork, so branding stays consistent.
- Preserve the decorative grooved record animation behind the authentication logo, so the record peeks out and returns as intended.
- Send account and app emails (welcome, getting-started tips, sign-in and reset) through Lovable email: app emails from their own edge function (`send-account-email`) with `sendTemplateEmail` and templates registered in `supabase/functions/_shared/transactional-email-templates/registry.ts`, sign-in emails with `auth-email-hook` and `_shared/email-templates/`, because the owner wants the same native setup as their other project.
- Never send email from the browser or add a queue, unsubscribe page or suppression check for Lovable email, because Lovable owns delivery, retries, suppression and unsubscribe; `handle-email-events` only records outcomes.
- Send only admin announcements through the Resend queue (`enqueue_broadcast` → `email-worker`), because Lovable email does not send bulk mail; do not add other emails to it.
- Build every email on `Layout` and `styles` from `supabase/functions/_shared/email/templates/layout.tsx`, so all emails keep one look.
- Keep who may trigger an app email in `_shared/transactional-email-templates/recipient-policy.ts` and the announcement queue rules in `_shared/email/policy.ts`, both pure with Deno tests beside them; run them from a copy outside the project with `deno test --allow-all`, because the project's package.json blocks `npm:` imports in place.
