
-- 1. Lock down usage_ai_generations: no client writes
DROP POLICY IF EXISTS "Org members can insert AI generations usage" ON public.usage_ai_generations;
DROP POLICY IF EXISTS "Org members can update AI generations usage" ON public.usage_ai_generations;

CREATE POLICY "No client inserts to usage_ai_generations"
  ON public.usage_ai_generations FOR INSERT
  TO anon, authenticated
  WITH CHECK (false);

CREATE POLICY "No client updates to usage_ai_generations"
  ON public.usage_ai_generations FOR UPDATE
  TO anon, authenticated
  USING (false);

CREATE POLICY "No client deletes from usage_ai_generations"
  ON public.usage_ai_generations FOR DELETE
  TO anon, authenticated
  USING (false);

-- 2. Lock down usage_monitored_pages: no client writes
DROP POLICY IF EXISTS "Org members can insert monitored pages usage" ON public.usage_monitored_pages;
DROP POLICY IF EXISTS "Org members can update monitored pages usage" ON public.usage_monitored_pages;

CREATE POLICY "No client inserts to usage_monitored_pages"
  ON public.usage_monitored_pages FOR INSERT
  TO anon, authenticated
  WITH CHECK (false);

CREATE POLICY "No client updates to usage_monitored_pages"
  ON public.usage_monitored_pages FOR UPDATE
  TO anon, authenticated
  USING (false);

CREATE POLICY "No client deletes from usage_monitored_pages"
  ON public.usage_monitored_pages FOR DELETE
  TO anon, authenticated
  USING (false);

-- 3. Fix organization_memberships self-insert privilege escalation
DROP POLICY IF EXISTS "Org admins can add members" ON public.organization_memberships;

CREATE POLICY "Org admins can add members"
  ON public.organization_memberships FOR INSERT
  TO authenticated
  WITH CHECK (is_org_admin(auth.uid(), organization_id));

-- 4. Explicit deny for client writes to demo_chat_events and demo_chat_rate_limit
CREATE POLICY "No client inserts to demo_chat_events"
  ON public.demo_chat_events FOR INSERT
  TO anon, authenticated
  WITH CHECK (false);

CREATE POLICY "No client updates to demo_chat_events"
  ON public.demo_chat_events FOR UPDATE
  TO anon, authenticated
  USING (false);

CREATE POLICY "No client deletes from demo_chat_events"
  ON public.demo_chat_events FOR DELETE
  TO anon, authenticated
  USING (false);

CREATE POLICY "No client inserts to demo_chat_rate_limit"
  ON public.demo_chat_rate_limit FOR INSERT
  TO anon, authenticated
  WITH CHECK (false);

CREATE POLICY "No client updates to demo_chat_rate_limit"
  ON public.demo_chat_rate_limit FOR UPDATE
  TO anon, authenticated
  USING (false);

CREATE POLICY "No client deletes from demo_chat_rate_limit"
  ON public.demo_chat_rate_limit FOR DELETE
  TO anon, authenticated
  USING (false);
