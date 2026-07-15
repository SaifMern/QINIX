-- Drop and recreate policies with correct argument order
DROP POLICY IF EXISTS "Org admins can view invitations" ON public.organization_invitations;
DROP POLICY IF EXISTS "Org admins can create invitations" ON public.organization_invitations;
DROP POLICY IF EXISTS "Org admins can update invitations" ON public.organization_invitations;
DROP POLICY IF EXISTS "Org admins can delete invitations" ON public.organization_invitations;

-- Recreate with correct argument order: is_org_admin(user_id, org_id)
CREATE POLICY "Org admins can view invitations"
ON public.organization_invitations
FOR SELECT
USING (
    public.is_org_admin(auth.uid(), organization_id)
);

CREATE POLICY "Org admins can create invitations"
ON public.organization_invitations
FOR INSERT
WITH CHECK (
    public.is_org_admin(auth.uid(), organization_id)
);

CREATE POLICY "Org admins can update invitations"
ON public.organization_invitations
FOR UPDATE
USING (
    public.is_org_admin(auth.uid(), organization_id)
);

CREATE POLICY "Org admins can delete invitations"
ON public.organization_invitations
FOR DELETE
USING (
    public.is_org_admin(auth.uid(), organization_id)
);