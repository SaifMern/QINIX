
-- Remove duplicate policies with swapped argument order on usage tables
DROP POLICY IF EXISTS "Org members can insert usage" ON public.usage_ai_generations;
DROP POLICY IF EXISTS "Org members can update usage" ON public.usage_ai_generations;
DROP POLICY IF EXISTS "Org members can view their usage" ON public.usage_ai_generations;
DROP POLICY IF EXISTS "Org members can insert usage" ON public.usage_monitored_pages;
DROP POLICY IF EXISTS "Org members can update usage" ON public.usage_monitored_pages;
DROP POLICY IF EXISTS "Org members can view their usage" ON public.usage_monitored_pages;

-- Allow super admins to view demo chat operational tables for auditing
CREATE POLICY "Super admins can view demo chat events"
ON public.demo_chat_events
FOR SELECT
USING (is_super_admin(auth.uid()));

CREATE POLICY "Super admins can view demo chat rate limit"
ON public.demo_chat_rate_limit
FOR SELECT
USING (is_super_admin(auth.uid()));

-- stripe_price_discrepancies: writes are intentionally service-role only.
-- Block any non-service-role writes explicitly to make intent clear and satisfy linter.
CREATE POLICY "No client writes to stripe_price_discrepancies insert"
ON public.stripe_price_discrepancies
FOR INSERT TO authenticated, anon
WITH CHECK (false);

CREATE POLICY "No client writes to stripe_price_discrepancies update"
ON public.stripe_price_discrepancies
FOR UPDATE TO authenticated, anon
USING (false);

CREATE POLICY "No client writes to stripe_price_discrepancies delete"
ON public.stripe_price_discrepancies
FOR DELETE TO authenticated, anon
USING (false);
