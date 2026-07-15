-- Add explicit policies to block unauthenticated access to sensitive tables
-- This ensures the 'anon' role cannot access these tables without authentication

-- Block anonymous access to profiles
CREATE POLICY "Block unauthenticated access to profiles"
ON public.profiles FOR SELECT
TO anon
USING (false);

-- Block anonymous access to enterprise_inquiries
CREATE POLICY "Block unauthenticated access to enterprise_inquiries"
ON public.enterprise_inquiries FOR SELECT
TO anon
USING (false);

-- Block anonymous INSERT on enterprise_inquiries
CREATE POLICY "Block unauthenticated insert on enterprise_inquiries"
ON public.enterprise_inquiries FOR INSERT
TO anon
WITH CHECK (false);

-- Block anonymous access to subscriptions
CREATE POLICY "Block unauthenticated access to subscriptions"
ON public.subscriptions FOR SELECT
TO anon
USING (false);

-- Block anonymous access to organization_memberships
CREATE POLICY "Block unauthenticated access to organization_memberships"
ON public.organization_memberships FOR SELECT
TO anon
USING (false);

-- Block anonymous access to organization_settings
CREATE POLICY "Block unauthenticated access to organization_settings"
ON public.organization_settings FOR SELECT
TO anon
USING (false);

-- Block anonymous access to notifications
CREATE POLICY "Block unauthenticated access to notifications"
ON public.notifications FOR SELECT
TO anon
USING (false);

-- Block anonymous access to organization_invitations
CREATE POLICY "Block unauthenticated access to organization_invitations"
ON public.organization_invitations FOR SELECT
TO anon
USING (false);

-- Block anonymous access to training tables
CREATE POLICY "Block unauthenticated access to training_quiz_results"
ON public.training_quiz_results FOR SELECT
TO anon
USING (false);

CREATE POLICY "Block unauthenticated access to training_quiz_shares"
ON public.training_quiz_shares FOR SELECT
TO anon
USING (false);

-- Block anonymous access to review queue
CREATE POLICY "Block unauthenticated access to review_queue"
ON public.review_queue FOR SELECT
TO anon
USING (false);

CREATE POLICY "Block unauthenticated access to review_comments"
ON public.review_comments FOR SELECT
TO anon
USING (false);

-- Block anonymous access to audit_log
CREATE POLICY "Block unauthenticated access to audit_log"
ON public.audit_log FOR SELECT
TO anon
USING (false);

-- Block anonymous access to ad_copy tables
CREATE POLICY "Block unauthenticated access to ad_copy_requests"
ON public.ad_copy_requests FOR SELECT
TO anon
USING (false);

CREATE POLICY "Block unauthenticated access to ad_copy_variants"
ON public.ad_copy_variants FOR SELECT
TO anon
USING (false);

-- Block anonymous access to knowledge_base_docs
CREATE POLICY "Block unauthenticated access to knowledge_base_docs"
ON public.knowledge_base_docs FOR SELECT
TO anon
USING (false);

-- Block anonymous access to regulatory monitoring tables
CREATE POLICY "Block unauthenticated access to reg_sources"
ON public.reg_sources FOR SELECT
TO anon
USING (false);

CREATE POLICY "Block unauthenticated access to reg_fetch_runs"
ON public.reg_fetch_runs FOR SELECT
TO anon
USING (false);

CREATE POLICY "Block unauthenticated access to reg_updates"
ON public.reg_updates FOR SELECT
TO anon
USING (false);

-- Block anonymous access to organizations
CREATE POLICY "Block unauthenticated access to organizations"
ON public.organizations FOR SELECT
TO anon
USING (false);

-- Block anonymous access to organization_territories
CREATE POLICY "Block unauthenticated access to organization_territories"
ON public.organization_territories FOR SELECT
TO anon
USING (false);

-- Block anonymous access to tasks and teams
CREATE POLICY "Block unauthenticated access to tasks"
ON public.tasks FOR SELECT
TO anon
USING (false);

CREATE POLICY "Block unauthenticated access to task_tags"
ON public.task_tags FOR SELECT
TO anon
USING (false);

CREATE POLICY "Block unauthenticated access to teams"
ON public.teams FOR SELECT
TO anon
USING (false);

CREATE POLICY "Block unauthenticated access to team_memberships"
ON public.team_memberships FOR SELECT
TO anon
USING (false);

-- Block anonymous access to super_admins (already restricted but adding explicit block)
CREATE POLICY "Block unauthenticated access to super_admins"
ON public.super_admins FOR SELECT
TO anon
USING (false);

-- Add comment to organization_invitations_safe view for documentation
COMMENT ON VIEW public.organization_invitations_safe IS 
'Protected by RLS on organization_invitations base table. Anonymous access blocked via base table policy.';