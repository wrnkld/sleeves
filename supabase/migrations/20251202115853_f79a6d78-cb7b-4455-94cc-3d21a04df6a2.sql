-- Add UPDATE policy for list_items so users can update positions
CREATE POLICY "Users can update items in own lists"
ON public.list_items
FOR UPDATE
USING (EXISTS (
  SELECT 1 FROM lists
  WHERE lists.id = list_items.list_id
  AND lists.user_id = auth.uid()
));