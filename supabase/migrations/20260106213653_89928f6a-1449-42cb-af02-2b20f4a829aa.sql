-- Add unique constraint to prevent duplicate statuses (same user, album, type)
ALTER TABLE public.statuses
ADD CONSTRAINT statuses_user_album_type_unique UNIQUE (user_id, album_id, type);