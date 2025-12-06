-- Add INSERT policy for featured_releases (admin curation)
CREATE POLICY "Authenticated users can insert featured releases" 
ON public.featured_releases 
FOR INSERT 
WITH CHECK (true);

-- Add DELETE policy for featured_releases (admin curation)
CREATE POLICY "Authenticated users can delete featured releases" 
ON public.featured_releases 
FOR DELETE 
USING (true);