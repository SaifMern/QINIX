-- Create the update_updated_at_column function if it doesn't exist
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create organization_invitations table for pending invites
CREATE TABLE public.organization_invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    role public.complai_role NOT NULL DEFAULT 'viewer',
    invited_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    token UUID NOT NULL DEFAULT gen_random_uuid(),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'expired', 'cancelled')),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (now() + interval '7 days'),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(organization_id, email, status)
);

-- Enable RLS
ALTER TABLE public.organization_invitations ENABLE ROW LEVEL SECURITY;

-- Policy: Org admins/owners can view invitations
CREATE POLICY "Org admins can view invitations"
ON public.organization_invitations
FOR SELECT
USING (
    public.is_org_admin(organization_id, auth.uid())
);

-- Policy: Org admins/owners can create invitations
CREATE POLICY "Org admins can create invitations"
ON public.organization_invitations
FOR INSERT
WITH CHECK (
    public.is_org_admin(organization_id, auth.uid())
);

-- Policy: Org admins/owners can update invitations
CREATE POLICY "Org admins can update invitations"
ON public.organization_invitations
FOR UPDATE
USING (
    public.is_org_admin(organization_id, auth.uid())
);

-- Policy: Org admins/owners can delete invitations
CREATE POLICY "Org admins can delete invitations"
ON public.organization_invitations
FOR DELETE
USING (
    public.is_org_admin(organization_id, auth.uid())
);

-- Create trigger for updated_at
CREATE TRIGGER update_organization_invitations_updated_at
BEFORE UPDATE ON public.organization_invitations
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();