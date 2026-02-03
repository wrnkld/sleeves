-- Add record_label column to albums table
ALTER TABLE public.albums ADD COLUMN IF NOT EXISTS record_label text;

-- Create labels table for unique labels with slugs
CREATE TABLE public.labels (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.labels ENABLE ROW LEVEL SECURITY;

-- Labels are viewable by everyone
CREATE POLICY "Labels are viewable by everyone"
  ON public.labels
  FOR SELECT
  USING (true);

-- Authenticated users can insert labels (when saving albums)
CREATE POLICY "Authenticated users can insert labels"
  ON public.labels
  FOR INSERT
  WITH CHECK (true);

-- Create function to generate label slug
CREATE OR REPLACE FUNCTION public.generate_label_slug(label_name text)
RETURNS text
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  base_slug TEXT;
  final_slug TEXT;
  counter INTEGER := 0;
BEGIN
  -- Convert to lowercase, replace spaces with hyphens, remove special characters
  base_slug := lower(regexp_replace(label_name, '[^a-zA-Z0-9\s-]', '', 'g'));
  base_slug := regexp_replace(base_slug, '\s+', '-', 'g');
  base_slug := regexp_replace(base_slug, '-+', '-', 'g');
  base_slug := trim(both '-' from base_slug);
  
  final_slug := base_slug;
  
  -- Check for uniqueness and add counter if needed
  WHILE EXISTS (SELECT 1 FROM public.labels WHERE slug = final_slug) LOOP
    counter := counter + 1;
    final_slug := base_slug || '-' || counter;
  END LOOP;
  
  RETURN final_slug;
END;
$function$;

-- Create index for faster label lookups
CREATE INDEX IF NOT EXISTS idx_albums_record_label ON public.albums(record_label);