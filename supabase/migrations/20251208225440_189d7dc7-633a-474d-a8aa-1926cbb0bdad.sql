-- Drop unused email_verification_tokens table
DROP TABLE IF EXISTS public.email_verification_tokens;

-- Drop unused email_verified column from profiles
ALTER TABLE public.profiles DROP COLUMN IF EXISTS email_verified;