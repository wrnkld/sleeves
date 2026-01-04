-- Add unique constraint on albums.apple_music_id
ALTER TABLE public.albums 
ADD CONSTRAINT albums_apple_music_id_unique UNIQUE (apple_music_id);

-- Add unique constraint on artists.apple_music_id
ALTER TABLE public.artists 
ADD CONSTRAINT artists_apple_music_id_unique UNIQUE (apple_music_id);