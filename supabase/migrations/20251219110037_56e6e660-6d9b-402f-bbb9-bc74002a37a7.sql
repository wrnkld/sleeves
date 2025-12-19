-- Add explicit restrictive SELECT policy that denies all access to password_reset_tokens
-- This prevents accidental exposure if someone adds a permissive policy later
CREATE POLICY "No public access to password reset tokens"
ON public.password_reset_tokens
FOR SELECT
USING (false);