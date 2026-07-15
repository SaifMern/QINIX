-- Drop the overly permissive policies and recreate with service role pattern
-- Service role bypasses RLS anyway, but we'll make these more explicit

DROP POLICY IF EXISTS "System can create fetch runs" ON public.reg_fetch_runs;
DROP POLICY IF EXISTS "System can create reg updates" ON public.reg_updates;
DROP POLICY IF EXISTS "System can update source last_checked_at" ON public.reg_sources;

-- These tables should only be written by the service role (edge functions)
-- Regular users should only have SELECT access (already defined)
-- No additional INSERT/UPDATE policies needed for regular users
-- Service role bypasses RLS completely
