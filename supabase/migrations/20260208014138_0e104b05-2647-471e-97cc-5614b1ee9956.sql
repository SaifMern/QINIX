-- Fix is_org_admin to also include 'owner' role
CREATE OR REPLACE FUNCTION public.is_org_admin(_user_id uuid, _org_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.organization_memberships
        WHERE user_id = _user_id AND organization_id = _org_id AND role IN ('admin', 'owner')
    )
$$;