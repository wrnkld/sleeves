DROP FUNCTION IF EXISTS public.enqueue_password_reset(uuid, text, text, text, text);
DROP FUNCTION IF EXISTS public.enqueue_email_job(text, text, text, jsonb, text, uuid);
COMMENT ON TABLE public.password_reset_tokens IS 'DEPRECATED: password resets go through Lovable email; no code reads or writes this table.';