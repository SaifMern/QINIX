
-- Add RLS-like protection by ensuring the view uses security_invoker
-- The view already has security_invoker=on, which means RLS on the base table applies
-- However, we need to ensure the base table policies work correctly for the view

-- For the invitations, the SELECT policy on organization_invitations requires is_org_admin
-- This means the view will inherit those permissions automatically

-- But let's also create a clear comment documenting this is intentional
COMMENT ON VIEW public.organization_invitations_safe IS 
'Secure view of organization_invitations that excludes the invitation token. 
Uses security_invoker=on so base table RLS policies apply. 
Only org admins can access via is_org_admin policy on organization_invitations.';
