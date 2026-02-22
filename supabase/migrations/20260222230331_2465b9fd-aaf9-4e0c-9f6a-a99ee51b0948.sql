
-- Function to generate a list slug from title and user_id (for uniqueness)
CREATE OR REPLACE FUNCTION public.generate_list_slug(list_title text, list_user_id uuid)
RETURNS text
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  base_slug TEXT;
  final_slug TEXT;
  counter INTEGER := 0;
BEGIN
  base_slug := lower(regexp_replace(list_title, '[^a-zA-Z0-9]+', '-', 'g'));
  base_slug := trim(both '-' from base_slug);
  
  IF base_slug = '' THEN
    base_slug := 'list';
  END IF;
  
  final_slug := base_slug;
  
  WHILE EXISTS (SELECT 1 FROM public.lists WHERE slug = final_slug) LOOP
    counter := counter + 1;
    final_slug := base_slug || '-' || counter;
  END LOOP;
  
  RETURN final_slug;
END;
$function$;

-- Add slug column (nullable first so we can backfill)
ALTER TABLE public.lists ADD COLUMN slug text;

-- Create unique index
CREATE UNIQUE INDEX idx_lists_slug ON public.lists(slug);
