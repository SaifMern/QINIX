
-- Enable pgvector for KB semantic matching
CREATE EXTENSION IF NOT EXISTS vector;

-- 1. kb_source_links (join KB docs ↔ reg sources)
CREATE TABLE public.kb_source_links (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    kb_doc_id uuid NOT NULL REFERENCES public.knowledge_base_docs(id) ON DELETE CASCADE,
    source_id uuid NOT NULL REFERENCES public.reg_sources(id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (kb_doc_id, source_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.kb_source_links TO authenticated;
GRANT ALL ON public.kb_source_links TO service_role;
ALTER TABLE public.kb_source_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Org members view kb_source_links" ON public.kb_source_links
    FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "KB editors manage kb_source_links" ON public.kb_source_links
    FOR ALL USING (public.can_edit_kb(auth.uid(), organization_id))
    WITH CHECK (public.can_edit_kb(auth.uid(), organization_id));
CREATE INDEX idx_kb_source_links_source ON public.kb_source_links(source_id);
CREATE INDEX idx_kb_source_links_doc ON public.kb_source_links(kb_doc_id);

-- 2. kb_doc_embeddings (semantic search source; 1536 dims for openai/text-embedding-3-small)
CREATE TABLE public.kb_doc_embeddings (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    kb_doc_id uuid NOT NULL REFERENCES public.knowledge_base_docs(id) ON DELETE CASCADE,
    chunk_index integer NOT NULL DEFAULT 0,
    chunk_text text NOT NULL,
    embedding vector(1536) NOT NULL,
    model_version text NOT NULL DEFAULT 'openai/text-embedding-3-small',
    created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.kb_doc_embeddings TO authenticated;
GRANT ALL ON public.kb_doc_embeddings TO service_role;
ALTER TABLE public.kb_doc_embeddings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Org members view kb_doc_embeddings" ON public.kb_doc_embeddings
    FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));
CREATE INDEX idx_kb_doc_embeddings_doc ON public.kb_doc_embeddings(kb_doc_id);
CREATE INDEX idx_kb_doc_embeddings_hnsw ON public.kb_doc_embeddings
    USING hnsw (embedding vector_cosine_ops);

-- 3. remediation_plans
CREATE TABLE public.remediation_plans (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    reg_update_id uuid NOT NULL REFERENCES public.reg_updates(id) ON DELETE CASCADE,
    title text NOT NULL,
    summary text,
    status text NOT NULL DEFAULT 'open'
        CHECK (status IN ('open','in_progress','blocked','complete','dismissed')),
    severity text NOT NULL DEFAULT 'medium'
        CHECK (severity IN ('low','medium','high','critical')),
    due_date date,
    created_by uuid REFERENCES public.profiles(id),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    completed_at timestamptz
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.remediation_plans TO authenticated;
GRANT ALL ON public.remediation_plans TO service_role;
ALTER TABLE public.remediation_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Org members view remediation_plans" ON public.remediation_plans
    FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "Compliance manage remediation_plans" ON public.remediation_plans
    FOR ALL USING (public.can_approve(auth.uid(), organization_id))
    WITH CHECK (public.can_approve(auth.uid(), organization_id));
CREATE INDEX idx_remediation_plans_org ON public.remediation_plans(organization_id);
CREATE INDEX idx_remediation_plans_status ON public.remediation_plans(status);
CREATE INDEX idx_remediation_plans_reg_update ON public.remediation_plans(reg_update_id);
CREATE TRIGGER trg_remediation_plans_updated_at
    BEFORE UPDATE ON public.remediation_plans
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- 4. remediation_items
CREATE TABLE public.remediation_items (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id uuid NOT NULL REFERENCES public.remediation_plans(id) ON DELETE CASCADE,
    organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    entity_type text NOT NULL
        CHECK (entity_type IN ('kb_doc','review_item','deployed_ad','ad_template')),
    entity_id uuid NOT NULL,
    impact_reason text,
    suggested_action text,
    proposed_revision text,
    ai_confidence numeric(3,2),
    status text NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending','acknowledged','in_progress','updated','dismissed')),
    assignee_id uuid REFERENCES public.profiles(id),
    resolved_by uuid REFERENCES public.profiles(id),
    resolved_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.remediation_items TO authenticated;
GRANT ALL ON public.remediation_items TO service_role;
ALTER TABLE public.remediation_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Org members view remediation_items" ON public.remediation_items
    FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "Compliance manage remediation_items" ON public.remediation_items
    FOR ALL USING (public.can_approve(auth.uid(), organization_id))
    WITH CHECK (public.can_approve(auth.uid(), organization_id));
CREATE POLICY "Assignees can update their remediation_items" ON public.remediation_items
    FOR UPDATE TO authenticated
    USING (assignee_id = auth.uid())
    WITH CHECK (assignee_id = auth.uid());
CREATE INDEX idx_remediation_items_plan ON public.remediation_items(plan_id);
CREATE INDEX idx_remediation_items_entity ON public.remediation_items(entity_type, entity_id);
CREATE INDEX idx_remediation_items_assignee ON public.remediation_items(assignee_id);
CREATE TRIGGER trg_remediation_items_updated_at
    BEFORE UPDATE ON public.remediation_items
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- 5. remediation_training_links
CREATE TABLE public.remediation_training_links (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id uuid NOT NULL REFERENCES public.remediation_plans(id) ON DELETE CASCADE,
    quiz_share_id uuid NOT NULL REFERENCES public.training_quiz_shares(id) ON DELETE CASCADE,
    organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (plan_id, quiz_share_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.remediation_training_links TO authenticated;
GRANT ALL ON public.remediation_training_links TO service_role;
ALTER TABLE public.remediation_training_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Org members view remediation_training_links" ON public.remediation_training_links
    FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "Compliance manage remediation_training_links" ON public.remediation_training_links
    FOR ALL USING (public.can_approve(auth.uid(), organization_id))
    WITH CHECK (public.can_approve(auth.uid(), organization_id));
CREATE INDEX idx_remediation_training_links_plan ON public.remediation_training_links(plan_id);

-- 6. Backlinks on existing tables
ALTER TABLE public.review_queue
    ADD COLUMN IF NOT EXISTS remediation_plan_id uuid REFERENCES public.remediation_plans(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_review_queue_remediation_plan ON public.review_queue(remediation_plan_id);

ALTER TABLE public.ad_copy_requests
    ADD COLUMN IF NOT EXISTS remediation_plan_id uuid REFERENCES public.remediation_plans(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_ad_copy_requests_remediation_plan ON public.ad_copy_requests(remediation_plan_id);

-- 7. Semantic match function (KB docs by cosine similarity)
CREATE OR REPLACE FUNCTION public.match_kb_docs(
    query_embedding vector(1536),
    org_id uuid,
    match_count integer DEFAULT 10,
    min_similarity numeric DEFAULT 0.5
)
RETURNS TABLE (
    kb_doc_id uuid,
    chunk_text text,
    similarity numeric
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT
        e.kb_doc_id,
        e.chunk_text,
        (1 - (e.embedding <=> query_embedding))::numeric AS similarity
    FROM public.kb_doc_embeddings e
    WHERE e.organization_id = org_id
      AND public.is_org_member(auth.uid(), org_id)
      AND (1 - (e.embedding <=> query_embedding)) >= min_similarity
    ORDER BY e.embedding <=> query_embedding
    LIMIT match_count;
$$;

-- 8. Audit trigger for remediation plans
CREATE OR REPLACE FUNCTION public.audit_remediation_plans()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        PERFORM public._write_audit(
            'remediation.created', 'remediation_plans', NEW.id, NEW.organization_id,
            jsonb_build_object('title', LEFT(NEW.title, 200), 'severity', NEW.severity)
        );
    ELSIF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
        PERFORM public._write_audit(
            CASE NEW.status
                WHEN 'complete' THEN 'remediation.completed'
                WHEN 'dismissed' THEN 'remediation.dismissed'
                ELSE 'remediation.status_change'
            END,
            'remediation_plans', NEW.id, NEW.organization_id,
            jsonb_build_object('from', OLD.status, 'to', NEW.status)
        );
    END IF;
    RETURN NEW;
END;
$$;
CREATE TRIGGER trg_audit_remediation_plans
    AFTER INSERT OR UPDATE ON public.remediation_plans
    FOR EACH ROW EXECUTE FUNCTION public.audit_remediation_plans();
