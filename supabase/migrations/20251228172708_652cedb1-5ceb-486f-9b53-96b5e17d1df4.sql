-- Add rating column to activities table for review activities
ALTER TABLE public.activities ADD COLUMN rating numeric(2,1);

-- Backfill existing review activities with ratings from reviews table
UPDATE public.activities a
SET rating = r.rating
FROM public.reviews r
WHERE a.type = 'review' 
  AND a.user_id = r.user_id 
  AND a.album_id = r.album_id;