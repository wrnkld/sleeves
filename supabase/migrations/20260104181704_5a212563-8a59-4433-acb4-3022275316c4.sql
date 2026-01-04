-- Create function to update timestamps (if not exists)
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create a table for quick ratings (star rating + short comment, one per user per album)
CREATE TABLE public.quick_ratings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  album_id UUID NOT NULL REFERENCES public.albums(id) ON DELETE CASCADE,
  rating NUMERIC NOT NULL CHECK (rating >= 0.5 AND rating <= 5),
  comment TEXT CHECK (char_length(comment) <= 280),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, album_id)
);

-- Enable Row Level Security
ALTER TABLE public.quick_ratings ENABLE ROW LEVEL SECURITY;

-- Create policies for user access
CREATE POLICY "Quick ratings are viewable by everyone" 
ON public.quick_ratings 
FOR SELECT 
USING (true);

CREATE POLICY "Users can create their own quick ratings" 
ON public.quick_ratings 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own quick ratings" 
ON public.quick_ratings 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own quick ratings" 
ON public.quick_ratings 
FOR DELETE 
USING (auth.uid() = user_id);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_quick_ratings_updated_at
BEFORE UPDATE ON public.quick_ratings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create index for faster lookups
CREATE INDEX idx_quick_ratings_album_id ON public.quick_ratings(album_id);
CREATE INDEX idx_quick_ratings_user_id ON public.quick_ratings(user_id);