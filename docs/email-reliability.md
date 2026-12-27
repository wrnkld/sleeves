# Sleeves email reliability

> **Current scope:** this queue now sends admin announcements only. Welcome, getting-started, sign-in and password-reset emails moved to Lovable email (`send-account-email`, `auth-email-hook`), and `send-email`, `request-password-reset`, `verify-reset-token`, their templates and reset tokens were removed. Mentions of those below describe the earlier setup.

## Audit

Before this upgrade, `send-email`, `request-password-reset` and `broadcast-email` sent synchronously through Resend's SDK. No email queue, retry state, event log or recipient suppression tables existed. The Resend API key and the existing send-email-hook secret were present. No secret values were read or changed.

- `send-email` did not check the caller in its handler and allowed custom recipient/content. It now requires an admin for custom messages, the account owner/admin for onboarding, and restricts public welcome requests to recently created accounts and their own address. Public welcome responses do not reveal account/queue IDs.
- The password-reset account lookup used an unpaginated `listUsers()` result. It now uses a backend-only exact email lookup; unknown addresses still return success.
- Broadcasts also used an unpaginated account list and marked Resend SDK responses successful without checking their returned error. Broadcast queueing now selects all matching accounts in the database, excluding suppressed recipients, and checks provider responses in the sender.
- Signup's existing browser-triggered welcome call is preserved. Account-confirmation settings and any remotely configured authentication email hook were not changed or independently verified. The presence of `SEND_EMAIL_HOOK_SECRET` alone is not evidence that a hook is active.
- Sender, domain, simple email copy/styles, reset page, one-hour reset-token lifetime and password-update flow are preserved. No DNS, Forge, provider, key, auto-confirm or redirect settings were changed.

## Architecture

```text
send-email / broadcast-email / request-password-reset
  -> backend-only atomic enqueue + initial log
  -> email_queue
  -> immediate bounded background sender
     + once-a-minute retry job while pending work exists
  -> email-worker (single shared lease; 600 ms between successful sends)
  -> Resend using the existing RESEND_API_KEY

Resend signed webhook
  -> resend-webhook
  -> atomic delivery log + status + bounce/complaint suppression

Announcement unsubscribe link / one-click POST
  -> email-unsubscribe
  -> announcement-only suppression
```

## Reliability rules

- A unique queue idempotency key blocks duplicate queueing. Welcome/onboarding keys are account-specific; reset keys are per account/minute; broadcast keys use the supplied ID or a content hash. A new broadcast ID deliberately sends identical content again. Admin custom messages deduplicate identical content/address within a ten-minute bucket.
- Resend gets the same `Idempotency-Key` and a persisted, frozen JSON payload on each retry. Frozen payloads are cleared on completion. Sensitive reset props are also cleared on completion.
- Transient network failures, timeouts, 408, retryable 409 and 5xx errors retry after 30 seconds, 2 minutes, 10 minutes and 30 minutes; the fifth failed attempt becomes `dead`. Actual wake timing can add up to one minute.
- 429 responses pause the whole sender according to `Retry-After` (bounded to an hour; default five seconds); quota errors pause for an hour. A 429 refunds the job's attempt. Expiry still bounds repeated throttling.
- Other provider rejections become `dead` immediately, with their reason recorded.
- Transactional queue TTL is 60 minutes; announcements are limited to 23 hours, keeping retries inside the provider's 24-hour idempotency retention window. A reset link expires one hour after its request, not one hour after inbox delivery.
- A 70-second database lease serializes workers. Job locks expire after two minutes so abandoned jobs can be reclaimed. Provider calls have a nine-second timeout.
- The retry job wakes only while pending/sending emails exist, and unschedules after drain. It makes zero calls while idle and at most 1,440/day while continuously busy. Waiting retries keep the minute job active, which uses Cloud compute; the trade-off is a retry wake delay of at most about a minute rather than an always-running worker.
- `dead` queue rows are the dead-letter queue: they are kept with their logs, never silently discarded or automatically replayed after expiry. Fix the underlying cause before deliberately creating a new message; never replay an expired password-reset link.
- Hard bounce and complaint suppress all email; unsubscribe suppresses announcements only. Soft bounces do not suppress. A suppression lookup failure prevents sending until retried.
- Announcement footer links require explicit confirmation on GET, so link scanners do not unsubscribe users. Mail clients can use the one-click POST. Only a masked address is returned publicly.
- Webhook signature verification rejects tampering and timestamps outside five minutes. Event IDs are unique. Event application is transactional: a failed database write can be retried safely. Delivery status cannot regress, and events received before the sender saves its provider ID are correlated when that ID is saved.
- All queue, settings, log, broadcast, suppression and unsubscribe data have RLS with no browser grants/policies. Backend operations use restricted RPC grants for the service role only. The worker validates its own private token; the webhook validates a Resend signature; unsubscribe validates its private capability token.

## Configuration still needed

1. Deploy the app source through the existing GitHub/Vercel workflow. The new `/unsubscribe` page and `/api/resend-webhook` and `/api/email-unsubscribe` rewrites then become available on the site's existing domain.
2. In Resend's Webhooks settings, configure `https://sleeves.app/api/resend-webhook` and select email events including delivered, bounced, complained, delivery_delayed, failed and suppressed. Copy that webhook's signing secret into `RESEND_WEBHOOK_SECRET` through Project Settings → Secrets. No DNS changes are required. The secret form was skipped during this upgrade; delivery tracking is not yet activated.
3. Redeploy `resend-webhook` after setting the secret, send a test email, then inspect Resend's webhook attempts and the matching delivery event. Do not reuse the authentication hook secret; it is a separate signing secret.
4. Existing admin broadcasting checks `user_roles`. The audit found no admin rows. An authorized admin account must be designated before an authenticated end-to-end broadcast invocation can pass; no account was promoted during this upgrade.
5. Designate a real test account before testing signup, confirmation and password reset through a real inbox. No existing user's password was reset and no user records were altered for testing.
6. Forge verification was supplied by the owner; Resend accepted live sends with the unchanged key/sender. Forge configuration itself was not independently inspected.

## Verification completed

- All six changed/new function entrypoints passed `deno check`.
- Nineteen Deno tests passed: every template's HTML/plain text, sender behavior for every template including custom messages, frozen retry payloads, provider key reuse, five-attempt dead-letter behavior, 429 pause/refund, suppression, expiry, duplicate enqueue, out-of-order delivery rules and signature tampering/replay/rotation.
- Live queued sends to Resend's test inbox were accepted for welcome, onboarding, reset and broadcast. No customer was sent a test email.
- Live SQL transaction checks verified duplicate reset queueing returned false and preserved one token, duplicate delivery events returned false, older events did not regress delivery status, and bounce suppression was applied.
- The background scheduler processed test rows and switched itself off after draining.
- Unauthenticated custom messages/broadcast/worker requests, malformed reset input and invalid unsubscribe links were rejected.
- Playwright exercised the unsubscribe page, clicked Unsubscribe and confirmed persistence after reload; mail-client one-click POST was also tested.
- Test queue rows, logs, fictional tokens and suppression entries were removed afterwards.
- App build checks passed. Real inbox receipt, signup confirmation, authenticated broadcast invocation and live signed Resend delivery webhooks remain unverified as described above.

## Inspecting operations

Use Lovable Cloud's database viewer for `email_queue`, `email_events` and `email_suppressions`; these are intentionally not exposed to app users.

Useful read-only queries:

```sql
select status, count(*), min(created_at) as oldest
from public.email_queue group by status;

select id, template, status, attempts, next_attempt_at,
       subject, resend_id, delivery_status, last_error
from public.email_queue
order by created_at desc limit 100;

select event, detail, created_at
from public.email_events
where queue_id = '<queue-id>'
order by id;

select id, template, subject, attempts, last_error
from public.email_queue where status = 'dead'
order by created_at desc;
```

Never expose `email_settings.worker_token`, reset props/rendered payloads or unsubscribe tokens in public diagnostics. Do not add an always-running queue sweeper or manually change authentication settings to troubleshoot delivery.
