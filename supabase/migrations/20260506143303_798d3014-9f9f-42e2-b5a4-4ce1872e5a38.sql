DROP POLICY IF EXISTS "Admin/Owner can update subscription" ON public.subscriptions;
CREATE POLICY "Admin/Owner can update subscription"
ON public.subscriptions
FOR UPDATE
USING (public.is_org_admin(auth.uid(), organization_id))
WITH CHECK (public.is_org_admin(auth.uid(), organization_id));