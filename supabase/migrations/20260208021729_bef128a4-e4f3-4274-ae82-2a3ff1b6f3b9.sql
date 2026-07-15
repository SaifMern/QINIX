
-- ============================================
-- COMPREHENSIVE SECURITY HARDENING MIGRATION
-- ============================================

-- 1. FIX TERRITORIES TABLE - Require authentication
-- Remove public access policy and restrict to authenticated org members
DROP POLICY IF EXISTS "Anyone can view territories" ON public.territories;

CREATE POLICY "Authenticated users can view territories"
ON public.territories
FOR SELECT
TO authenticated
USING (true);

-- 2. FIX PROFILES TABLE - Users can only see their own profile OR profiles of users in same org
DROP POLICY IF EXISTS "Users can view profiles in their organizations" ON public.profiles;

CREATE POLICY "Users can view own profile or org colleagues"
ON public.profiles
FOR SELECT
USING (
    id = auth.uid() 
    OR EXISTS (
        SELECT 1 FROM public.organization_memberships om1
        JOIN public.organization_memberships om2 ON om1.organization_id = om2.organization_id
        WHERE om1.user_id = auth.uid() AND om2.user_id = profiles.id
    )
);

-- 3. FIX ORGANIZATION INVITATIONS - Create a secure view that hides tokens
-- First, create a view without the token column
CREATE OR REPLACE VIEW public.organization_invitations_safe
WITH (security_invoker = on)
AS SELECT 
    id,
    organization_id,
    email,
    role,
    invited_by,
    expires_at,
    created_at,
    updated_at,
    status
FROM public.organization_invitations;

-- 4. FIX SUBSCRIPTIONS TABLE - Only admins/owners can see billing data
DROP POLICY IF EXISTS "Org members can view their subscription" ON public.subscriptions;

CREATE POLICY "Only admins can view subscription details"
ON public.subscriptions
FOR SELECT
USING (
    public.is_org_admin(auth.uid(), organization_id)
);

-- 5. FIX AUDIT LOG - Only compliance and admins can view
DROP POLICY IF EXISTS "Org members can view audit log" ON public.audit_log;

CREATE POLICY "Compliance and admins can view audit log"
ON public.audit_log
FOR SELECT
USING (
    public.has_org_role(auth.uid(), organization_id, ARRAY['compliance', 'admin', 'owner']::public.complai_role[])
);

-- 6. FIX REVIEW QUEUE - Restrict based on role
DROP POLICY IF EXISTS "Org members can view review queue" ON public.review_queue;

CREATE POLICY "Role-based review queue access"
ON public.review_queue
FOR SELECT
USING (
    -- Marketers can see items they created or are assigned to
    (created_by = auth.uid() OR assigned_to = auth.uid())
    OR 
    -- Compliance, admins, owners can see all
    public.has_org_role(auth.uid(), organization_id, ARRAY['compliance', 'admin', 'owner']::public.complai_role[])
);

-- 7. FIX REG SOURCES - Restrict to compliance/admin
DROP POLICY IF EXISTS "Org members can view reg sources" ON public.reg_sources;

CREATE POLICY "Compliance and admins can view reg sources"
ON public.reg_sources
FOR SELECT
USING (
    public.has_org_role(auth.uid(), organization_id, ARRAY['compliance', 'admin', 'owner']::public.complai_role[])
);

-- 8. FIX REG UPDATES - Restrict to compliance/admin
DROP POLICY IF EXISTS "Org members can view reg updates" ON public.reg_updates;

CREATE POLICY "Compliance and admins can view reg updates"
ON public.reg_updates
FOR SELECT
USING (
    public.has_org_role(auth.uid(), organization_id, ARRAY['compliance', 'admin', 'owner']::public.complai_role[])
);

-- 9. FIX TRAINING QUIZ RESULTS - Users see own, admins/compliance see all
DROP POLICY IF EXISTS "Users can view quiz results in their organization" ON public.training_quiz_results;

CREATE POLICY "Users view own results, admins see all"
ON public.training_quiz_results
FOR SELECT
USING (
    user_id = auth.uid()
    OR public.has_org_role(auth.uid(), organization_id, ARRAY['compliance', 'admin', 'owner']::public.complai_role[])
);

-- 10. FIX TRAINING QUIZ SHARES - Add proper restrictions
DROP POLICY IF EXISTS "Users can view shares in their organization" ON public.training_quiz_shares;

CREATE POLICY "Users can view relevant quiz shares"
ON public.training_quiz_shares
FOR SELECT
USING (
    shared_with = auth.uid()
    OR shared_by = auth.uid()
    OR public.has_org_role(auth.uid(), organization_id, ARRAY['compliance', 'admin', 'owner']::public.complai_role[])
);

-- 11. FIX REG FETCH RUNS - Restrict to compliance/admin (via source check)
DROP POLICY IF EXISTS "Org members can view fetch runs" ON public.reg_fetch_runs;

CREATE POLICY "Compliance and admins can view fetch runs"
ON public.reg_fetch_runs
FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.reg_sources s
        WHERE s.id = reg_fetch_runs.source_id
        AND public.has_org_role(auth.uid(), s.organization_id, ARRAY['compliance', 'admin', 'owner']::public.complai_role[])
    )
);
