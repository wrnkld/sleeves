-- Create featured_releases table for curated weekly album releases
CREATE TABLE public.featured_releases (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  album_id UUID NOT NULL REFERENCES public.albums(id) ON DELETE CASCADE,
  week_date DATE NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.featured_releases ENABLE ROW LEVEL SECURITY;

-- Everyone can view featured releases
CREATE POLICY "Featured releases are viewable by everyone"
ON public.featured_releases
FOR SELECT
USING (true);

-- Create index for efficient week queries
CREATE INDEX idx_featured_releases_week ON public.featured_releases(week_date DESC);

-- Create unique constraint to prevent duplicate albums in same week
CREATE UNIQUE INDEX idx_featured_releases_album_week ON public.featured_releases(album_id, week_date);