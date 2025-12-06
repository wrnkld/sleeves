-- Create featured_releases table for curated weekly albums
CREATE TABLE public.featured_releases (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  album_id UUID NOT NULL REFERENCES public.albums(id) ON DELETE CASCADE,
  week_of DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(album_id, week_of)
);

-- Enable RLS
ALTER TABLE public.featured_releases ENABLE ROW LEVEL SECURITY;

-- Everyone can view featured releases
CREATE POLICY "Featured releases are viewable by everyone"
  ON public.featured_releases
  FOR SELECT
  USING (true);

-- Only authenticated users can insert (you'll be the curator)
CREATE POLICY "Authenticated users can insert featured releases"
  ON public.featured_releases
  FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- Only authenticated users can delete
CREATE POLICY "Authenticated users can delete featured releases"
  ON public.featured_releases
  FOR DELETE
  USING (auth.uid() IS NOT NULL);