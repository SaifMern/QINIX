
-- Recreate the view with security_invoker = true so it respects RLS on the base table
DROP VIEW IF EXISTS public.organization_invitations_safe;

CREATE VIEW public.organization_invitations_safe
WITH (security_invoker = true)
AS
SELECT id,
    organization_id,
    email,
    role,
    status,
    invited_by,
    expires_at,
    created_at,
    updated_at
FROM organization_invitations;
