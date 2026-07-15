-- Fix 1: Add RLS policies to organization_invitations_safe view
-- The view already hides the token column, but needs RLS enforcement
-- Since views inherit RLS from underlying tables with security_invoker, 
-- we need to ensure the view uses security invoker mode

-- Drop and recreate the view with security_invoker
DROP VIEW IF EXISTS public.organization_invitations_safe;

CREATE VIEW public.organization_invitations_safe
WITH (security_invoker = on)
AS SELECT 
  id,
  organization_id,
  email,
  role,
  status,
  invited_by,
  expires_at,
  created_at,
  updated_at
FROM public.organization_invitations;
-- Note: token column is intentionally excluded for security

-- Fix 2: Add RLS to organization_members_public view
-- This view should only be accessible to org members, not public
DROP VIEW IF EXISTS public.organization_members_public;

CREATE VIEW public.organization_members_public
WITH (security_invoker = on)
AS SELECT 
  p.id,
  p.full_name,
  p.avatar_url,
  om.organization_id,
  om.role
FROM public.profiles p
INNER JOIN public.organization_memberships om ON om.user_id = p.id;

-- Fix 3: Add stricter notification INSERT policy
-- Ensure organization_id matches user's actual org membership
DROP POLICY IF EXISTS "Users can only create notifications for self" ON public.notifications;

CREATE POLICY "Users can only create notifications for self"
ON public.notifications FOR INSERT
WITH CHECK (
  user_id = auth.uid() 
  AND EXISTS (
    SELECT 1 FROM public.organization_memberships 
    WHERE user_id = auth.uid() 
    AND organization_id = notifications.organization_id
  )
);

-- Fix 4: Add validation for review_queue assigned_to field
-- Only compliance/admin can set assigned_to on insert
DROP POLICY IF EXISTS "Org members can create review items" ON public.review_queue;

CREATE POLICY "Org members can create review items"
ON public.review_queue FOR INSERT
WITH CHECK (
  is_org_member(auth.uid(), organization_id)
  AND (
    -- Either no assignment (null)
    assigned_to IS NULL
    -- Or user has permission to assign
    OR has_org_role(auth.uid(), organization_id, ARRAY['compliance'::complai_role, 'admin'::complai_role, 'owner'::complai_role])
  )
);

-- Fix 5: Add territory-based filtering for knowledge_base_docs
-- Users can only see docs for territories their org has enabled
DROP POLICY IF EXISTS "Org members can view knowledge base" ON public.knowledge_base_docs;

CREATE POLICY "Org members can view knowledge base"
ON public.knowledge_base_docs FOR SELECT
USING (
  is_org_member(auth.uid(), organization_id)
  AND (
    -- No territory restriction
    territory_id IS NULL
    -- Or territory is enabled for the org
    OR EXISTS (
      SELECT 1 FROM public.organization_territories ot
      WHERE ot.organization_id = knowledge_base_docs.organization_id
      AND ot.territory_id = knowledge_base_docs.territory_id
      AND ot.enabled = true
    )
  )
);

-- Fix 6: Validate quiz_result_id in training_quiz_shares
-- Ensure quiz results belong to the same org
DROP POLICY IF EXISTS "Compliance and admin can create shares" ON public.training_quiz_shares;

CREATE POLICY "Compliance and admin can create shares"
ON public.training_quiz_shares FOR INSERT
WITH CHECK (
  auth.uid() = shared_by
  AND has_org_role(auth.uid(), organization_id, ARRAY['compliance'::complai_role, 'admin'::complai_role, 'owner'::complai_role])
  AND (
    quiz_result_id IS NULL
    OR EXISTS (
      SELECT 1 FROM public.training_quiz_results tqr
      WHERE tqr.id = quiz_result_id
      AND tqr.organization_id = training_quiz_shares.organization_id
    )
  )
);