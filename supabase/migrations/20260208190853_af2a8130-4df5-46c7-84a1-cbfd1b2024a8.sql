-- Create table to store health check history
CREATE TABLE public.reg_source_health_checks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  source_id UUID NOT NULL REFERENCES public.reg_sources(id) ON DELETE CASCADE,
  checked_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  status TEXT NOT NULL, -- 'ok', 'error', 'timeout'
  status_code INTEGER,
  response_time INTEGER, -- in milliseconds
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add index for efficient queries
CREATE INDEX idx_reg_source_health_checks_source_id ON public.reg_source_health_checks(source_id);
CREATE INDEX idx_reg_source_health_checks_checked_at ON public.reg_source_health_checks(checked_at DESC);

-- Add columns to reg_sources for tracking persistent failures
ALTER TABLE public.reg_sources 
ADD COLUMN consecutive_failures INTEGER NOT NULL DEFAULT 0,
ADD COLUMN last_health_check_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN is_flagged BOOLEAN NOT NULL DEFAULT false;

-- Enable RLS
ALTER TABLE public.reg_source_health_checks ENABLE ROW LEVEL SECURITY;

-- Create RLS policies - members can view health checks for their org's sources
CREATE POLICY "Members can view health checks for org sources"
ON public.reg_source_health_checks
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.reg_sources rs
    WHERE rs.id = source_id
    AND public.is_org_member(rs.organization_id, auth.uid())
  )
);

-- Service role can insert (for edge function)
CREATE POLICY "Service role can insert health checks"
ON public.reg_source_health_checks
FOR INSERT
WITH CHECK (true);

-- Cleanup old health checks (keep last 30 days)
CREATE OR REPLACE FUNCTION public.cleanup_old_health_checks()
RETURNS void AS $$
BEGIN
  DELETE FROM public.reg_source_health_checks
  WHERE checked_at < now() - INTERVAL '30 days';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;