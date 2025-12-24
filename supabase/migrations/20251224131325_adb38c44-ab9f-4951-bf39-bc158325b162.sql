-- Drop existing featured_releases policies for authenticated users
DROP POLICY IF EXISTS "Authenticated users can insert featured releases" ON public.featured_releases;
DROP POLICY IF EXISTS "Authenticated users can delete featured releases" ON public.featured_releases;

-- Create admin-only policies using the existing has_role function
CREATE POLICY "Admins can insert featured releases"
  ON public.featured_releases FOR INSERT
  TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete featured releases"
  ON public.featured_releases FOR DELETE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update featured releases"
  ON public.featured_releases FOR UPDATE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Recreate generate_artist_slug function with search_path security hardening
CREATE OR REPLACE FUNCTION public.generate_artist_slug(artist_name text)
RETURNS text
LANGUAGE plpgsql
SET search_path = public
AS $function$
DECLARE
  base_slug TEXT;
  final_slug TEXT;
  counter INTEGER := 0;
BEGIN
  -- Convert to lowercase, replace spaces with hyphens, remove special characters
  base_slug := lower(regexp_replace(artist_name, '[^a-zA-Z0-9\s-]', '', 'g'));
  base_slug := regexp_replace(base_slug, '\s+', '-', 'g');
  base_slug := regexp_replace(base_slug, '-+', '-', 'g');
  base_slug := trim(both '-' from base_slug);
  
  final_slug := base_slug;
  
  -- Check for uniqueness and add counter if needed
  WHILE EXISTS (SELECT 1 FROM public.artists WHERE slug = final_slug) LOOP
    counter := counter + 1;
    final_slug := base_slug || '-' || counter;
  END LOOP;
  
  RETURN final_slug;
END;
$function$;