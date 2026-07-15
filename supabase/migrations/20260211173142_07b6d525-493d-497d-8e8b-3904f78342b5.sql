-- Add fetch_method column to track direct vs firecrawl usage per fetch run
ALTER TABLE public.reg_fetch_runs 
ADD COLUMN fetch_method text DEFAULT 'direct';

COMMENT ON COLUMN public.reg_fetch_runs.fetch_method IS 'Which fetch method was used: direct or firecrawl';