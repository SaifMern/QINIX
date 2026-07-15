-- Fix: Profiles table SELECT policy is too permissive
-- Users should only view their own profile directly
-- For viewing colleagues, create a restricted view that hides sensitive fields

-- Drop the existing overly permissive SELECT policy
DROP POLICY IF EXISTS "Users can view own profile or org colleagues" ON public.profiles;

-- Create a strict policy: Users can ONLY view their own profile
CREATE POLICY "Users can view own profile only"
ON public.profiles
FOR SELECT
TO authenticated
USING (id = auth.uid());

-- Create a secure view for organization member listings (without email)
CREATE OR REPLACE VIEW public.organization_members_public
WITH (security_invoker = on)
AS
SELECT 
  p.id,
  p.full_name,
  p.avatar_url,
  om.organization_id,
  om.role
FROM public.profiles p
INNER JOIN public.organization_memberships om ON om.user_id = p.id;

-- Grant access to the view
GRANT SELECT ON public.organization_members_public TO authenticated;

-- Add RLS to the view's underlying query via security_invoker
-- The view uses security_invoker=on, so it respects the caller's permissions
-- Since profiles now only allows own profile, we need a function to get org members

-- Create a secure function to get organization members (bypasses RLS safely)
CREATE OR REPLACE FUNCTION public.get_org_members(org_id uuid)
RETURNS TABLE (
  id uuid,
  full_name text,
  avatar_url text,
  role text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    p.id,
    p.full_name,
    p.avatar_url,
    om.role::text
  FROM profiles p
  INNER JOIN organization_memberships om ON om.user_id = p.id
  WHERE om.organization_id = org_id
    AND is_org_member(auth.uid(), org_id)  -- Verify caller is member of this org
$$;