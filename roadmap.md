# Move to Lovable email

- [x] Sender domain notify.sleeves.app added; Lovable queue, retries, suppression and unsubscribe in place.
- [x] Template build error fixed; welcome, getting-started and all sign-in emails rebuilt in the existing Sleeves design.
- [x] New reset-password flow and /email-unsubscribe page built and tested in the app; earlier token reset links still work.
- [x] Real delivery confirmed from noreply@notify.sleeves.app: welcome and reset emails arrived in a test inbox, and the emailed reset link changed the password.
- [x] Sign-up welcome switched to Lovable email in `src/pages/Landing.tsx`.
- [x] Email sending updated to Lovable's current version: no queue of our own; welcome sends from `send-account-email`; Lovable hosts the unsubscribe page.
- [x] "Forgot password" switched to Lovable email; a real reset link opened www.sleeves.app, changed the password and the new password signed in.
- [x] Old Resend welcome/reset pieces removed (`send-email`, `request-password-reset`, `verify-reset-token`, their templates and queue helpers). The `password_reset_tokens` table is kept, marked deprecated, with 4 expired links.
- [ ] Announcements stay on Resend. Delivery tracking for them still waits for the Resend webhook signing secret; a real announcement test waits for an admin account.
