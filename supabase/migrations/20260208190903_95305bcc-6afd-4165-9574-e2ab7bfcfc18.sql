-- Fix function search path
CREATE OR REPLACE FUNCTION public.cleanup_old_health_checks()
RETURNS void AS $$
BEGIN
  DELETE FROM public.reg_source_health_checks
  WHERE checked_at < now() - INTERVAL '30 days';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Drop the overly permissive INSERT policy
DROP POLICY IF EXISTS "Service role can insert health checks" ON public.reg_source_health_checks;

-- The edge function uses service role which bypasses RLS, so no INSERT policy is needed