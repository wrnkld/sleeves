-- Add email_verified column to profiles
ALTER TABLE public.profiles 
ADD COLUMN email_verified boolean NOT NULL DEFAULT false;

-- Create email verification tokens table
CREATE TABLE public.email_verification_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  token text NOT NULL,
  expires_at timestamp with time zone NOT NULL,
  used_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.email_verification_tokens ENABLE ROW LEVEL SECURITY;

-- No public access to tokens table - only edge functions with service role can access