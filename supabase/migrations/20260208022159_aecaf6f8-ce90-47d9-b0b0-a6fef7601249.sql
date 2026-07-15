
-- ============================================
-- ADDITIONAL SECURITY HARDENING
-- ============================================

-- 1. FIX TERRITORIES - Require organization membership context
-- Territories are reference data but we can add more context
-- The current policy allows any authenticated user which is intentional for selection dropdowns
-- but we can document this is reference data

-- 2. ADD MISSING INSERT/UPDATE/DELETE POLICIES FOR REG_FETCH_RUNS
-- These should only be writable by the system (service role), not by clients
-- RLS with USING (false) blocks client writes but allows service role

CREATE POLICY "No client modifications to fetch runs"
ON public.reg_fetch_runs
FOR ALL
USING (false)
WITH CHECK (false);

-- 3. ADD MISSING INSERT/UPDATE/DELETE POLICIES FOR REG_UPDATES
-- Same pattern - only service role should write

CREATE POLICY "No client modifications to reg updates"
ON public.reg_updates
FOR INSERT
WITH CHECK (false);

CREATE POLICY "No client updates to reg updates"
ON public.reg_updates
FOR UPDATE
USING (false);

CREATE POLICY "No client deletes of reg updates"
ON public.reg_updates
FOR DELETE
USING (false);

-- 4. ADD MISSING POLICIES FOR SUBSCRIPTIONS
-- Only system/stripe webhooks should INSERT/DELETE subscriptions

CREATE POLICY "No client inserts to subscriptions"
ON public.subscriptions
FOR INSERT
WITH CHECK (false);

CREATE POLICY "No client deletes of subscriptions"
ON public.subscriptions
FOR DELETE
USING (false);
