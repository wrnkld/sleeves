
-- Make slug NOT NULL now that all rows are backfilled
ALTER TABLE public.lists ALTER COLUMN slug SET NOT NULL;

-- Auto-generate slug on insert
CREATE OR REPLACE FUNCTION public.auto_generate_list_slug()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.slug IS NULL OR btrim(NEW.slug) = '' THEN
    NEW.slug := generate_list_slug(NEW.title, NEW.user_id);
  END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER trg_lists_auto_slug
  BEFORE INSERT ON public.lists
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_generate_list_slug();
