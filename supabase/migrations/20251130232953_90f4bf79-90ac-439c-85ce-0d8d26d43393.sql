-- Add slug column to albums table
ALTER TABLE public.albums ADD COLUMN slug TEXT;

-- Create unique index on slug for fast lookups
CREATE UNIQUE INDEX albums_slug_idx ON public.albums(slug);

-- Function to generate slug from artist and album title
CREATE OR REPLACE FUNCTION generate_album_slug(artist_name TEXT, album_title TEXT)
RETURNS TEXT AS $$
DECLARE
  base_slug TEXT;
  final_slug TEXT;
  counter INT := 0;
BEGIN
  -- Create base slug: lowercase, replace spaces/special chars with hyphens
  base_slug := lower(regexp_replace(
    artist_name || '-' || album_title,
    '[^a-zA-Z0-9]+',
    '-',
    'g'
  ));
  
  -- Remove leading/trailing hyphens
  base_slug := trim(both '-' from base_slug);
  
  -- Try to find unique slug
  final_slug := base_slug;
  WHILE EXISTS (SELECT 1 FROM albums WHERE slug = final_slug) LOOP
    counter := counter + 1;
    final_slug := base_slug || '-' || counter;
  END LOOP;
  
  RETURN final_slug;
END;
$$ LANGUAGE plpgsql;

-- Update existing albums with slugs
UPDATE public.albums
SET slug = generate_album_slug(artist_name, album_title)
WHERE slug IS NULL;

-- Make slug NOT NULL after populating existing records
ALTER TABLE public.albums ALTER COLUMN slug SET NOT NULL;