-- Remove comment column from quick_ratings table
ALTER TABLE public.quick_ratings DROP COLUMN IF EXISTS comment;