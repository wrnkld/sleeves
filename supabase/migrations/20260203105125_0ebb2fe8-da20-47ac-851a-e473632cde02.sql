-- Allow authenticated users to set an album's record label once, while preventing edits to other album fields.

-- Ensure RLS is enabled (safe if already enabled)
ALTER TABLE public.albums ENABLE ROW LEVEL SECURITY;

-- RLS policy: allow UPDATE only for rows that don't have a record_label yet
DROP POLICY IF EXISTS "Authenticated users can set record label" ON public.albums;
CREATE POLICY "Authenticated users can set record label"
ON public.albums
FOR UPDATE
TO authenticated
USING (record_label IS NULL)
WITH CHECK (
  record_label IS NOT NULL
  AND btrim(record_label) <> ''
);

-- Trigger function to ensure ONLY record_label can be updated (and only once)
CREATE OR REPLACE FUNCTION public.enforce_album_record_label_update_only()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = 'public'
AS $$
BEGIN
  -- Record label can only be set once
  IF OLD.record_label IS NOT NULL THEN
    RAISE EXCEPTION 'record_label already set';
  END IF;

  -- Prevent updates to any other album fields
  IF (NEW.apple_music_id IS DISTINCT FROM OLD.apple_music_id)
     OR (NEW.artist_name IS DISTINCT FROM OLD.artist_name)
     OR (NEW.album_title IS DISTINCT FROM OLD.album_title)
     OR (NEW.year IS DISTINCT FROM OLD.year)
     OR (NEW.artwork_url IS DISTINCT FROM OLD.artwork_url)
     OR (NEW.slug IS DISTINCT FROM OLD.slug)
     OR (NEW.created_at IS DISTINCT FROM OLD.created_at)
     OR (NEW.id IS DISTINCT FROM OLD.id) THEN
    RAISE EXCEPTION 'Only record_label can be updated';
  END IF;

  -- Prevent blank labels
  IF NEW.record_label IS NULL OR btrim(NEW.record_label) = '' THEN
    RAISE EXCEPTION 'record_label cannot be empty';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_album_record_label_update_only ON public.albums;
CREATE TRIGGER enforce_album_record_label_update_only
BEFORE UPDATE ON public.albums
FOR EACH ROW
EXECUTE FUNCTION public.enforce_album_record_label_update_only();
