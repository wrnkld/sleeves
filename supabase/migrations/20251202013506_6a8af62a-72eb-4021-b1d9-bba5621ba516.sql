-- Change rating column from integer to numeric to support half-star ratings
ALTER TABLE public.reviews 
ALTER COLUMN rating TYPE numeric(2,1) USING rating::numeric(2,1);