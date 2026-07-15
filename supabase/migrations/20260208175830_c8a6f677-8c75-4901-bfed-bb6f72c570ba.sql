-- Table for tracking user ban/pause status
CREATE TABLE public.user_status (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL UNIQUE,
    status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'soft_banned', 'disabled')),
    banned_at timestamp with time zone,
    banned_by uuid,
    ban_reason text,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on user_status
ALTER TABLE public.user_status ENABLE ROW LEVEL SECURITY;

-- Super admins can do everything on user_status
CREATE POLICY "Super admins can manage user_status"
ON public.user_status
FOR ALL
USING (is_super_admin(auth.uid()))
WITH CHECK (is_super_admin(auth.uid()));

-- Block unauthenticated access
CREATE POLICY "Block unauthenticated access to user_status"
ON public.user_status
FOR SELECT
USING (false);

-- Users can check their own status (for login check)
CREATE POLICY "Users can view own status"
ON public.user_status
FOR SELECT
USING (user_id = auth.uid());

-- Trigger to update updated_at
CREATE TRIGGER update_user_status_updated_at
BEFORE UPDATE ON public.user_status
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

-- Add super admin bypass policies to key tables
-- Profiles: Super admin can view all
CREATE POLICY "Super admins can view all profiles"
ON public.profiles
FOR SELECT
USING (is_super_admin(auth.uid()));

-- Profiles: Super admin can update all
CREATE POLICY "Super admins can update all profiles"
ON public.profiles
FOR UPDATE
USING (is_super_admin(auth.uid()));

-- Profiles: Super admin can delete
CREATE POLICY "Super admins can delete profiles"
ON public.profiles
FOR DELETE
USING (is_super_admin(auth.uid()));

-- Organization memberships: Super admin full access
CREATE POLICY "Super admins can view all memberships"
ON public.organization_memberships
FOR SELECT
USING (is_super_admin(auth.uid()));

CREATE POLICY "Super admins can manage all memberships"
ON public.organization_memberships
FOR ALL
USING (is_super_admin(auth.uid()))
WITH CHECK (is_super_admin(auth.uid()));

-- Organizations: Super admin full access
CREATE POLICY "Super admins can view all organizations"
ON public.organizations
FOR SELECT
USING (is_super_admin(auth.uid()));

CREATE POLICY "Super admins can manage all organizations"
ON public.organizations
FOR ALL
USING (is_super_admin(auth.uid()))
WITH CHECK (is_super_admin(auth.uid()));

-- Subscriptions: Super admin full access (critical for subscription management)
CREATE POLICY "Super admins can view all subscriptions"
ON public.subscriptions
FOR SELECT
USING (is_super_admin(auth.uid()));

CREATE POLICY "Super admins can manage all subscriptions"
ON public.subscriptions
FOR ALL
USING (is_super_admin(auth.uid()))
WITH CHECK (is_super_admin(auth.uid()));

-- Audit log: Super admin can view all and insert
CREATE POLICY "Super admins can view all audit logs"
ON public.audit_log
FOR SELECT
USING (is_super_admin(auth.uid()));

CREATE POLICY "Super admins can insert audit logs"
ON public.audit_log
FOR INSERT
WITH CHECK (is_super_admin(auth.uid()));

-- Create enhanced audit function for super admin actions
CREATE OR REPLACE FUNCTION public.log_super_admin_action(
    p_action text,
    p_entity_type text,
    p_entity_id uuid,
    p_org_id uuid,
    p_before_state jsonb DEFAULT NULL,
    p_after_state jsonb DEFAULT NULL,
    p_extra_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    new_id uuid;
BEGIN
    INSERT INTO public.audit_log (
        action,
        entity_type,
        entity_id,
        organization_id,
        user_id,
        metadata_json
    ) VALUES (
        p_action,
        p_entity_type,
        p_entity_id,
        p_org_id,
        auth.uid(),
        jsonb_build_object(
            'super_admin_action', true,
            'before_state', p_before_state,
            'after_state', p_after_state,
            'timestamp', now()
        ) || p_extra_metadata
    )
    RETURNING id INTO new_id;
    
    RETURN new_id;
END;
$$;

-- Function to get all users with their status (for super admin)
CREATE OR REPLACE FUNCTION public.get_all_users_admin()
RETURNS TABLE (
    user_id uuid,
    email text,
    full_name text,
    avatar_url text,
    created_at timestamp with time zone,
    status text,
    banned_at timestamp with time zone,
    ban_reason text,
    organization_count bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT 
        p.id as user_id,
        p.email,
        p.full_name,
        p.avatar_url,
        p.created_at,
        COALESCE(us.status, 'active') as status,
        us.banned_at,
        us.ban_reason,
        (SELECT COUNT(*) FROM organization_memberships om WHERE om.user_id = p.id) as organization_count
    FROM profiles p
    LEFT JOIN user_status us ON us.user_id = p.id
    WHERE is_super_admin(auth.uid())
    ORDER BY p.created_at DESC
$$;

-- Function to get all subscriptions (for super admin)
CREATE OR REPLACE FUNCTION public.get_all_subscriptions_admin()
RETURNS TABLE (
    subscription_id uuid,
    organization_id uuid,
    organization_name text,
    plan text,
    status text,
    stripe_customer_id text,
    stripe_subscription_id text,
    current_period_start timestamp with time zone,
    current_period_end timestamp with time zone,
    max_seats integer,
    max_territories integer,
    ai_generations_per_month integer,
    reg_sources_limit integer,
    created_at timestamp with time zone
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT 
        s.id as subscription_id,
        s.organization_id,
        o.name as organization_name,
        s.plan,
        s.status,
        s.stripe_customer_id,
        s.stripe_subscription_id,
        s.current_period_start,
        s.current_period_end,
        s.max_seats,
        s.max_territories,
        s.ai_generations_per_month,
        s.reg_sources_limit,
        s.created_at
    FROM subscriptions s
    JOIN organizations o ON o.id = s.organization_id
    WHERE is_super_admin(auth.uid())
    ORDER BY s.created_at DESC
$$;