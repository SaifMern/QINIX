
-- usage_monitored_pages
DROP POLICY IF EXISTS "Org members can insert monitored pages usage" ON public.usage_monitored_pages;
DROP POLICY IF EXISTS "Org members can update monitored pages usage" ON public.usage_monitored_pages;
DROP POLICY IF EXISTS "Org members can view monitored pages usage" ON public.usage_monitored_pages;

CREATE POLICY "Org members can insert monitored pages usage"
ON public.usage_monitored_pages FOR INSERT TO authenticated
WITH CHECK (is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org members can update monitored pages usage"
ON public.usage_monitored_pages FOR UPDATE TO authenticated
USING (is_org_member(auth.uid(), organization_id))
WITH CHECK (is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org members can view monitored pages usage"
ON public.usage_monitored_pages FOR SELECT TO authenticated
USING (is_org_member(auth.uid(), organization_id));

-- usage_ai_generations
DROP POLICY IF EXISTS "Org members can insert AI generations usage" ON public.usage_ai_generations;
DROP POLICY IF EXISTS "Org members can update AI generations usage" ON public.usage_ai_generations;
DROP POLICY IF EXISTS "Org members can view AI generations usage" ON public.usage_ai_generations;

CREATE POLICY "Org members can insert AI generations usage"
ON public.usage_ai_generations FOR INSERT TO authenticated
WITH CHECK (is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org members can update AI generations usage"
ON public.usage_ai_generations FOR UPDATE TO authenticated
USING (is_org_member(auth.uid(), organization_id))
WITH CHECK (is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org members can view AI generations usage"
ON public.usage_ai_generations FOR SELECT TO authenticated
USING (is_org_member(auth.uid(), organization_id));
