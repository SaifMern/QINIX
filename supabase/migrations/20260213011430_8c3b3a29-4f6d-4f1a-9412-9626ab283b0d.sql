-- Fix 1: Restrict territory INSERT to org admins/owners only
DROP POLICY IF EXISTS "Authenticated users can insert territories" ON public.territories;

CREATE POLICY "Admins can insert territories"
ON public.territories
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.organization_memberships
    WHERE user_id = auth.uid()
    AND role IN ('admin', 'owner')
  )
);

-- Fix 2: Make audit_log immutable - deny UPDATE and DELETE from clients
CREATE POLICY "No client updates to audit_log"
ON public.audit_log
FOR UPDATE
USING (false);

CREATE POLICY "No client deletes from audit_log"
ON public.audit_log
FOR DELETE
USING (false);