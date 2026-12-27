# Move to Lovable email

- [x] Sender domain notify.sleeves.app added; Lovable queue, retries, suppression and unsubscribe in place.
- [x] Template build error fixed; welcome, getting-started and all sign-in emails rebuilt in the existing Sleeves design.
- [x] New reset-password flow and /email-unsubscribe page built and tested in the app; earlier token reset links still work.
- [x] Real delivery confirmed from noreply@notify.sleeves.app: welcome and reset emails arrived in a test inbox, and the emailed reset link changed the password.
- [x] Sign-up welcome switched to Lovable email in `src/pages/Landing.tsx`.
- [x] Email sending updated to Lovable's current version: no queue of our own; welcome sends from `send-account-email`; Lovable hosts the unsubscribe page.
- [ ] Switch "Forgot password" in `src/pages/Landing.tsx` to `supabase.auth.resetPasswordForEmail` — waits for the owner to add `https://sleeves.app/**` to the allowed redirect URLs (More → Users → Settings → Advanced); until then links would land on sleeves.lovable.app.
- [ ] Remove the old Resend welcome/reset pieces (`send-email`, `request-password-reset`, `verify-reset-token`, reset tokens, the old welcome/onboarding/password-reset templates) — after the reset switch is live on sleeves.app.
- [ ] Announcements stay on Resend. Delivery tracking for them still waits for the Resend webhook signing secret; a real announcement test waits for an admin account.
