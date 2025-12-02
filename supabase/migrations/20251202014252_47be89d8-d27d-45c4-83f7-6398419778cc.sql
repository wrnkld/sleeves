-- Add position column to list_items for ordering
ALTER TABLE public.list_items 
ADD COLUMN position integer NOT NULL DEFAULT 0;

-- Update existing items to have sequential positions based on created_at
WITH numbered AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY list_id ORDER BY created_at) - 1 as pos
  FROM list_items
)
UPDATE list_items 
SET position = numbered.pos
FROM numbered
WHERE list_items.id = numbered.id;