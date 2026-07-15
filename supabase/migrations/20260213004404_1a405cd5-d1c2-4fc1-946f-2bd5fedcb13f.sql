
-- Add parent_source_id to reg_sources for parent-child relationships
ALTER TABLE public.reg_sources
ADD COLUMN parent_source_id UUID REFERENCES public.reg_sources(id) ON DELETE CASCADE DEFAULT NULL;

-- Add index for efficient child lookups
CREATE INDEX idx_reg_sources_parent ON public.reg_sources(parent_source_id) WHERE parent_source_id IS NOT NULL;

-- Add discovery tracking columns
ALTER TABLE public.reg_sources
ADD COLUMN discovered_at TIMESTAMPTZ DEFAULT NULL,
ADD COLUMN auto_discovered BOOLEAN DEFAULT FALSE;
