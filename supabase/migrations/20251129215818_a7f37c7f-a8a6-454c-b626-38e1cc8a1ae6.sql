-- Create activities table for social feed
CREATE TABLE public.activities (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  album_id UUID REFERENCES albums(id) ON DELETE CASCADE,
  list_id UUID REFERENCES lists(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;

-- Activities are viewable by everyone
CREATE POLICY "Activities are viewable by everyone"
ON public.activities
FOR SELECT
USING (true);

-- Users can insert their own activities
CREATE POLICY "Users can insert own activities"
ON public.activities
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Create index for faster feed queries
CREATE INDEX idx_activities_user_id_created_at ON public.activities(user_id, created_at DESC);