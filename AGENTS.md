# Project rules

- Keep the authentication logo and SVG favicon identical, using the original tan sleeve artwork, so branding stays consistent.
- Preserve the decorative grooved record animation behind the authentication logo, so the record peeks out and returns as intended.- Send every app email by queueing it with `enqueueEmail` (or the `enqueue_broadcast` database function); only `email-worker` calls Resend, so retries, duplicate protection, suppression and logging always apply.
- Define each email as a React Email component registered in `supabase/functions/_shared/email/templates/registry.ts`, so templates stay in one place.
- Keep email queue rules (retry, rate limit, suppression, duplicate keys) as pure functions in `supabase/functions/_shared/email/policy.ts` with Deno tests beside them; run them from a copy outside the project with `deno test --no-check --allow-all`, because the project's package.json blocks `npm:` imports in place.
