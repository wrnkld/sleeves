# Move to Lovable email

- [x] Sender domain notify.sleeves.app added; Lovable queue, retries, suppression and unsubscribe in place.
- [x] Template build error fixed; welcome, getting-started and all sign-in emails rebuilt in the existing Sleeves design.
- [x] New reset-password flow and /email-unsubscribe page built and tested in the app; earlier token reset links still work.
- [ ] Confirm real sending from notify.sleeves.app (welcome + reset) — waits for the domain to finish verifying; sends are refused as "domain not verified" until then.
- [ ] Switch sign-up welcome and "Forgot password" in `src/pages/Landing.tsx` to Lovable email — after sending is confirmed. Also confirm the reset link returns to sleeves.app/reset-password.
- [ ] Remove the old Resend welcome/reset pieces (`send-email`, `request-password-reset`, `verify-reset-token`, reset tokens, the old welcome/onboarding/password-reset templates) — after the switch is verified.
- [ ] Announcements stay on Resend. Delivery tracking for them still waits for the Resend webhook signing secret; a real announcement test waits for an admin account.
