-- Create function to get user organization memberships for admin panel
CREATE OR REPLACE FUNCTION public.get_user_memberships_admin(p_user_id uuid)
RETURNS TABLE(
    membership_id uuid,
    organization_id uuid,
    organization_name text,
    role text,
    joined_at timestamp with time zone
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
    SELECT 
        om.id as membership_id,
        om.organization_id,
        o.name as organization_name,
        om.role::text,
        om.created_at as joined_at
    FROM organization_memberships om
    JOIN organizations o ON o.id = om.organization_id
    WHERE om.user_id = p_user_id
    AND is_super_admin(auth.uid())
    ORDER BY om.created_at DESC
$$;