
-- 1) Soft-delete column for chat conversations
ALTER TABLE public.regulatory_chat_conversations
  ADD COLUMN IF NOT EXISTS hidden_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_reg_chat_conv_user_visible
  ON public.regulatory_chat_conversations(user_id, organization_id, updated_at DESC)
  WHERE hidden_at IS NULL;

-- 2) Per-source-type fallback rules
CREATE TABLE IF NOT EXISTS public.fetch_fallback_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  source_type text NOT NULL,
  min_content_length integer NOT NULL DEFAULT 500,
  min_link_count integer NOT NULL DEFAULT 3,
  min_word_count integer NOT NULL DEFAULT 80,
  min_semantic_density numeric(4,3) NOT NULL DEFAULT 0.000,
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(organization_id, source_type),
  CHECK (source_type IN ('default','html','pdf')),
  CHECK (min_content_length >= 0),
  CHECK (min_link_count >= 0),
  CHECK (min_word_count >= 0),
  CHECK (min_semantic_density >= 0 AND min_semantic_density <= 1)
);

ALTER TABLE public.fetch_fallback_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Block anon fetch_fallback_rules"
  ON public.fetch_fallback_rules FOR SELECT TO anon USING (false);

CREATE POLICY "Org members view fallback rules"
  ON public.fetch_fallback_rules FOR SELECT TO authenticated
  USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Admins manage fallback rules insert"
  ON public.fetch_fallback_rules FOR INSERT TO authenticated
  WITH CHECK (public.is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Admins manage fallback rules update"
  ON public.fetch_fallback_rules FOR UPDATE TO authenticated
  USING (public.is_org_admin(auth.uid(), organization_id))
  WITH CHECK (public.is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Admins manage fallback rules delete"
  ON public.fetch_fallback_rules FOR DELETE TO authenticated
  USING (public.is_org_admin(auth.uid(), organization_id));

CREATE TRIGGER trg_fetch_fallback_rules_updated_at
BEFORE UPDATE ON public.fetch_fallback_rules
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
