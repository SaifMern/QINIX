-- Fix 1: organization_memberships INSERT policy - the self-join had a bug comparing the table to itself
DROP POLICY IF EXISTS "Org admins can add members" ON public.organization_memberships;

CREATE POLICY "Org admins can add members"
ON public.organization_memberships
FOR INSERT
TO authenticated
WITH CHECK (
  is_org_admin(auth.uid(), organization_id)
  OR (
    -- Allow self-add only when the org has no existing members (initial owner bootstrap)
    user_id = auth.uid()
    AND NOT EXISTS (
      SELECT 1 FROM public.organization_memberships existing
      WHERE existing.organization_id = organization_memberships.organization_id
    )
  )
);

-- Fix 2: Add UPDATE policy on storage.objects for policy-documents bucket
CREATE POLICY "Compliance can update own org policy documents"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'policy-documents'
  AND EXISTS (
    SELECT 1 FROM public.organization_memberships om
    WHERE om.user_id = auth.uid()
      AND om.role IN ('compliance', 'admin', 'owner')
      AND name LIKE om.organization_id::text || '/%'
  )
)
WITH CHECK (
  bucket_id = 'policy-documents'
  AND EXISTS (
    SELECT 1 FROM public.organization_memberships om
    WHERE om.user_id = auth.uid()
      AND om.role IN ('compliance', 'admin', 'owner')
      AND name LIKE om.organization_id::text || '/%'
  )
);

-- Fix 3: Realtime channel authorization - require authenticated users and scope by user_id/org membership
-- Drop any existing permissive policy first
DROP POLICY IF EXISTS "Authenticated users can receive scoped realtime" ON realtime.messages;

CREATE POLICY "Authenticated users can receive scoped realtime"
ON realtime.messages
FOR SELECT
TO authenticated
USING (
  -- Only allow listening on channels the user is authorized for.
  -- Topics should be namespaced by user id (e.g. 'user:<uuid>') or by org id ('org:<uuid>').
  (
    realtime.topic() LIKE 'user:' || auth.uid()::text || '%'
  )
  OR (
    realtime.topic() LIKE 'org:%'
    AND EXISTS (
      SELECT 1 FROM public.organization_memberships om
      WHERE om.user_id = auth.uid()
        AND realtime.topic() = 'org:' || om.organization_id::text
    )
  )
);