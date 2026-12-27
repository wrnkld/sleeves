# Email reliability

- [x] Audit Resend functions, callers, secrets and existing tables.
- [x] Queue, retry, rate-limit pause, dead-letter state, logs and duplicate protection.
- [x] Centralize React Email templates while preserving sender and copy.
- [x] Unsubscribe page and announcement-only suppression.
- [x] Finish concurrency and webhook transaction tests; deploy final functions.
- [ ] Delivery tracking activation and live webhook tests — waits for Resend webhook signing secret (setup skipped).
- [ ] Real account sign-up/reset inbox test — waits for a designated test account; do not reset an existing person's password.
- [ ] Authenticated broadcast invocation — waits for an authorized admin account (no admin role was assigned).
- [ ] Public unsubscribe page and webhook rewrites — waits for the owner's GitHub/Vercel deployment.
