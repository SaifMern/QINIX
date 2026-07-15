-- =============================================
-- COMPLAI DATABASE SCHEMA EXTENSION
-- =============================================

-- 1. Update role enum to match ComplAI requirements
-- First, drop the existing org_role type and recreate with new values
ALTER TABLE public.organization_memberships DROP CONSTRAINT IF EXISTS organization_memberships_role_check;
ALTER TABLE public.organization_memberships ALTER COLUMN role DROP DEFAULT;
ALTER TABLE public.organization_memberships ALTER COLUMN role TYPE TEXT;

DROP TYPE IF EXISTS public.org_role CASCADE;
CREATE TYPE public.complai_role AS ENUM ('owner', 'admin', 'marketer', 'compliance', 'viewer');

ALTER TABLE public.organization_memberships ALTER COLUMN role TYPE public.complai_role USING role::public.complai_role;
ALTER TABLE public.organization_memberships ALTER COLUMN role SET DEFAULT 'viewer';

-- 2. Create territories table
CREATE TABLE public.territories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT true,
    risk_level TEXT DEFAULT 'medium' CHECK (risk_level IN ('low', 'medium', 'high')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Create organization_territories junction table
CREATE TABLE public.organization_territories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    territory_id UUID NOT NULL REFERENCES public.territories(id) ON DELETE CASCADE,
    enabled BOOLEAN NOT NULL DEFAULT true,
    risk_score INTEGER DEFAULT 50 CHECK (risk_score >= 0 AND risk_score <= 100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(organization_id, territory_id)
);

-- 4. Create ad_copy_requests table
CREATE TABLE public.ad_copy_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    territory_id UUID NOT NULL REFERENCES public.territories(id),
    product_details TEXT NOT NULL,
    channel TEXT DEFAULT 'display' CHECK (channel IN ('search_ads', 'social', 'display', 'landing_page')),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'generating', 'completed', 'failed')),
    created_by UUID NOT NULL REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Create ad_copy_variants table
CREATE TABLE public.ad_copy_variants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID NOT NULL REFERENCES public.ad_copy_requests(id) ON DELETE CASCADE,
    score INTEGER NOT NULL CHECK (score >= 0 AND score <= 100),
    headline TEXT NOT NULL,
    body TEXT NOT NULL,
    analysis_json JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Create review_queue table
CREATE TABLE public.review_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('ad_copy', 'reg_update')),
    territory_id UUID REFERENCES public.territories(id),
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_review', 'changes_requested', 'approved', 'archived')),
    risk_level TEXT DEFAULT 'medium' CHECK (risk_level IN ('low', 'medium', 'high')),
    payload_json JSONB NOT NULL DEFAULT '{}',
    created_by UUID REFERENCES public.profiles(id),
    assigned_to UUID REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Create review_comments table
CREATE TABLE public.review_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    review_item_id UUID NOT NULL REFERENCES public.review_queue(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id),
    comment TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Create audit_log table
CREATE TABLE public.audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id),
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id UUID,
    metadata_json JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Create knowledge_base_docs table
CREATE TABLE public.knowledge_base_docs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    territory_id UUID REFERENCES public.territories(id),
    channel TEXT CHECK (channel IN ('search_ads', 'social', 'display', 'landing_page')),
    product_type TEXT CHECK (product_type IN ('sportsbook', 'casino', 'exchange', 'general')),
    title TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1,
    effective_date DATE,
    content_text TEXT NOT NULL,
    attachment_path TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. Create reg_sources table (regulatory sources to monitor)
CREATE TABLE public.reg_sources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    territory_id UUID NOT NULL REFERENCES public.territories(id),
    name TEXT NOT NULL,
    url TEXT NOT NULL,
    fetch_type TEXT DEFAULT 'html' CHECK (fetch_type IN ('html', 'pdf')),
    frequency TEXT DEFAULT 'daily' CHECK (frequency IN ('hourly', 'daily', 'weekly')),
    enabled BOOLEAN NOT NULL DEFAULT true,
    last_checked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 11. Create reg_fetch_runs table
CREATE TABLE public.reg_fetch_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id UUID NOT NULL REFERENCES public.reg_sources(id) ON DELETE CASCADE,
    fetched_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    checksum TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'success', 'failed', 'changed')),
    raw_path TEXT,
    extracted_text TEXT,
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12. Create reg_updates table (detected regulatory changes)
CREATE TABLE public.reg_updates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    source_id UUID NOT NULL REFERENCES public.reg_sources(id),
    fetch_run_id UUID REFERENCES public.reg_fetch_runs(id),
    detected_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    summary_json JSONB NOT NULL DEFAULT '{}',
    evidence_path TEXT,
    previous_text TEXT,
    new_text TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 13. Create subscriptions table for Stripe billing
CREATE TABLE public.subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE UNIQUE,
    stripe_customer_id TEXT,
    stripe_subscription_id TEXT,
    plan TEXT DEFAULT 'starter' CHECK (plan IN ('starter', 'pro', 'enterprise')),
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'canceled', 'past_due', 'trialing')),
    max_territories INTEGER DEFAULT 1,
    max_seats INTEGER DEFAULT 3,
    ai_generations_per_month INTEGER DEFAULT 50,
    reg_sources_limit INTEGER DEFAULT 3,
    current_period_start TIMESTAMPTZ,
    current_period_end TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =============================================
-- INDEXES
-- =============================================

CREATE INDEX idx_ad_copy_requests_org ON public.ad_copy_requests(organization_id);
CREATE INDEX idx_ad_copy_requests_territory ON public.ad_copy_requests(territory_id);
CREATE INDEX idx_ad_copy_variants_request ON public.ad_copy_variants(request_id);
CREATE INDEX idx_review_queue_org ON public.review_queue(organization_id);
CREATE INDEX idx_review_queue_status ON public.review_queue(status);
CREATE INDEX idx_review_queue_type ON public.review_queue(type);
CREATE INDEX idx_audit_log_org ON public.audit_log(organization_id);
CREATE INDEX idx_audit_log_entity ON public.audit_log(entity_type, entity_id);
CREATE INDEX idx_knowledge_base_org ON public.knowledge_base_docs(organization_id);
CREATE INDEX idx_knowledge_base_territory ON public.knowledge_base_docs(territory_id);
CREATE INDEX idx_reg_sources_org ON public.reg_sources(organization_id);
CREATE INDEX idx_reg_fetch_runs_source ON public.reg_fetch_runs(source_id);
CREATE INDEX idx_reg_updates_org ON public.reg_updates(organization_id);

-- =============================================
-- UPDATE TRIGGERS
-- =============================================

CREATE TRIGGER update_ad_copy_requests_updated_at
    BEFORE UPDATE ON public.ad_copy_requests
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_review_queue_updated_at
    BEFORE UPDATE ON public.review_queue
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_knowledge_base_docs_updated_at
    BEFORE UPDATE ON public.knowledge_base_docs
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_reg_sources_updated_at
    BEFORE UPDATE ON public.reg_sources
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_subscriptions_updated_at
    BEFORE UPDATE ON public.subscriptions
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- =============================================
-- ENABLE RLS ON ALL NEW TABLES
-- =============================================

ALTER TABLE public.territories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_territories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_copy_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_copy_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_base_docs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reg_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reg_fetch_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reg_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

-- =============================================
-- HELPER FUNCTIONS FOR ROLE-BASED ACCESS
-- =============================================

-- Check if user has a specific role in an org
CREATE OR REPLACE FUNCTION public.has_org_role(_user_id UUID, _org_id UUID, _roles public.complai_role[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.organization_memberships
        WHERE user_id = _user_id 
        AND organization_id = _org_id 
        AND role = ANY(_roles)
    )
$$;

-- Check if user can approve/reject (compliance, admin, owner)
CREATE OR REPLACE FUNCTION public.can_approve(_user_id UUID, _org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT public.has_org_role(_user_id, _org_id, ARRAY['compliance', 'admin', 'owner']::public.complai_role[])
$$;

-- Check if user can edit knowledge base (admin, owner)
CREATE OR REPLACE FUNCTION public.can_edit_kb(_user_id UUID, _org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT public.has_org_role(_user_id, _org_id, ARRAY['admin', 'owner']::public.complai_role[])
$$;

-- =============================================
-- RLS POLICIES
-- =============================================

-- TERRITORIES (public read, no user modification)
CREATE POLICY "Anyone can view territories"
    ON public.territories FOR SELECT
    USING (true);

-- ORGANIZATION_TERRITORIES
CREATE POLICY "Org members can view their territories"
    ON public.organization_territories FOR SELECT
    USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Admins can manage org territories"
    ON public.organization_territories FOR ALL
    USING (public.is_org_admin(auth.uid(), organization_id));

-- AD_COPY_REQUESTS
CREATE POLICY "Org members can view ad requests"
    ON public.ad_copy_requests FOR SELECT
    USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org members can create ad requests"
    ON public.ad_copy_requests FOR INSERT
    WITH CHECK (public.is_org_member(auth.uid(), organization_id) AND created_by = auth.uid());

CREATE POLICY "Org members can update their own ad requests"
    ON public.ad_copy_requests FOR UPDATE
    USING (public.is_org_member(auth.uid(), organization_id) AND created_by = auth.uid());

-- AD_COPY_VARIANTS
CREATE POLICY "Org members can view variants"
    ON public.ad_copy_variants FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.ad_copy_requests r 
        WHERE r.id = ad_copy_variants.request_id 
        AND public.is_org_member(auth.uid(), r.organization_id)
    ));

CREATE POLICY "System can create variants"
    ON public.ad_copy_variants FOR INSERT
    WITH CHECK (EXISTS (
        SELECT 1 FROM public.ad_copy_requests r 
        WHERE r.id = ad_copy_variants.request_id 
        AND public.is_org_member(auth.uid(), r.organization_id)
    ));

-- REVIEW_QUEUE
CREATE POLICY "Org members can view review queue"
    ON public.review_queue FOR SELECT
    USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org members can create review items"
    ON public.review_queue FOR INSERT
    WITH CHECK (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Compliance/Admin can update review items"
    ON public.review_queue FOR UPDATE
    USING (public.can_approve(auth.uid(), organization_id));

-- REVIEW_COMMENTS
CREATE POLICY "Org members can view comments"
    ON public.review_comments FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.review_queue r 
        WHERE r.id = review_comments.review_item_id 
        AND public.is_org_member(auth.uid(), r.organization_id)
    ));

CREATE POLICY "Org members can add comments"
    ON public.review_comments FOR INSERT
    WITH CHECK (EXISTS (
        SELECT 1 FROM public.review_queue r 
        WHERE r.id = review_comments.review_item_id 
        AND public.is_org_member(auth.uid(), r.organization_id)
    ) AND user_id = auth.uid());

-- AUDIT_LOG
CREATE POLICY "Org members can view audit log"
    ON public.audit_log FOR SELECT
    USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org members can create audit entries"
    ON public.audit_log FOR INSERT
    WITH CHECK (public.is_org_member(auth.uid(), organization_id));

-- KNOWLEDGE_BASE_DOCS
CREATE POLICY "Org members can view knowledge base"
    ON public.knowledge_base_docs FOR SELECT
    USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Admin/Owner can manage knowledge base"
    ON public.knowledge_base_docs FOR INSERT
    WITH CHECK (public.can_edit_kb(auth.uid(), organization_id));

CREATE POLICY "Admin/Owner can update knowledge base"
    ON public.knowledge_base_docs FOR UPDATE
    USING (public.can_edit_kb(auth.uid(), organization_id));

CREATE POLICY "Admin/Owner can delete knowledge base"
    ON public.knowledge_base_docs FOR DELETE
    USING (public.can_edit_kb(auth.uid(), organization_id));

-- REG_SOURCES
CREATE POLICY "Org members can view reg sources"
    ON public.reg_sources FOR SELECT
    USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Admin/Owner can manage reg sources"
    ON public.reg_sources FOR ALL
    USING (public.can_edit_kb(auth.uid(), organization_id));

-- REG_FETCH_RUNS
CREATE POLICY "Org members can view fetch runs"
    ON public.reg_fetch_runs FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.reg_sources s 
        WHERE s.id = reg_fetch_runs.source_id 
        AND public.is_org_member(auth.uid(), s.organization_id)
    ));

-- REG_UPDATES
CREATE POLICY "Org members can view reg updates"
    ON public.reg_updates FOR SELECT
    USING (public.is_org_member(auth.uid(), organization_id));

-- SUBSCRIPTIONS
CREATE POLICY "Org members can view their subscription"
    ON public.subscriptions FOR SELECT
    USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Admin/Owner can update subscription"
    ON public.subscriptions FOR UPDATE
    USING (public.can_edit_kb(auth.uid(), organization_id));

-- =============================================
-- SEED DATA: DEFAULT TERRITORIES
-- =============================================

INSERT INTO public.territories (code, name, risk_level) VALUES
    ('UK', 'United Kingdom', 'medium'),
    ('BR', 'Brazil', 'low'),
    ('DE', 'Germany', 'high')
ON CONFLICT (code) DO NOTHING;