-- Update follows table: require authentication to read
DROP POLICY IF EXISTS "Follows are viewable by everyone" ON public.follows;
CREATE POLICY "Follows are viewable by authenticated users" 
ON public.follows 
FOR SELECT 
TO authenticated
USING (true);

-- Update activities table: require authentication to read
DROP POLICY IF EXISTS "Activities are viewable by everyone" ON public.activities;
CREATE POLICY "Activities are viewable by authenticated users" 
ON public.activities 
FOR SELECT 
TO authenticated
USING (true);