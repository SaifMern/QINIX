-- 1. Remove client INSERT on notifications; only service role / SECURITY DEFINER triggers should insert
DROP POLICY IF EXISTS "Users can only create notifications for self" ON public.notifications;
CREATE POLICY "No client inserts to notifications"
ON public.notifications
FOR INSERT
TO authenticated, anon
WITH CHECK (false);

-- 2. Remove client INSERT on organization_memberships; must go through service-role edge functions
DROP POLICY IF EXISTS "Org admins can add members" ON public.organization_memberships;
CREATE POLICY "No client inserts to organization_memberships"
ON public.organization_memberships
FOR INSERT
TO authenticated, anon
WITH CHECK (false);

-- 3. Fix swapped argument order in reg_source_health_checks SELECT policy
DROP POLICY IF EXISTS "Members can view health checks for org sources" ON public.reg_source_health_checks;
CREATE POLICY "Members can view health checks for org sources"
ON public.reg_source_health_checks
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.reg_sources rs
    WHERE rs.id = reg_source_health_checks.source_id
    AND public.is_org_member(auth.uid(), rs.organization_id)
  )
);