-- Add foreign key relationship from quick_ratings to profiles
ALTER TABLE public.quick_ratings
ADD CONSTRAINT quick_ratings_user_id_fkey
FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;