-- Fix function search_path for generate_album_slug to prevent search_path injection attacks
CREATE OR REPLACE FUNCTION public.generate_album_slug(artist_name text, album_title text)
 RETURNS text
 LANGUAGE plpgsql
 SET search_path = public
AS $function$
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
$function$;