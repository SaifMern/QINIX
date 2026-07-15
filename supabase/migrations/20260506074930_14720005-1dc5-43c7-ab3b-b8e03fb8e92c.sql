-- 1) Add rating + promotion columns to chat messages
ALTER TABLE public.regulatory_chat_messages
  ADD COLUMN IF NOT EXISTS rating text CHECK (rating IN ('up','down')),
  ADD COLUMN IF NOT EXISTS rated_by uuid,
  ADD COLUMN IF NOT EXISTS rated_at timestamptz,
  ADD COLUMN IF NOT EXISTS promoted_to_kb_id uuid;

-- Allow rating updates by org compliance/admin/owner
DROP POLICY IF EXISTS "Compliance can rate messages" ON public.regulatory_chat_messages;
CREATE POLICY "Compliance can rate messages"
ON public.regulatory_chat_messages
FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.regulatory_chat_conversations c
    WHERE c.id = regulatory_chat_messages.conversation_id
      AND public.has_org_role(auth.uid(), c.organization_id,
        ARRAY['compliance','admin','owner']::public.complai_role[])
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.regulatory_chat_conversations c
    WHERE c.id = regulatory_chat_messages.conversation_id
      AND public.has_org_role(auth.uid(), c.organization_id,
        ARRAY['compliance','admin','owner']::public.complai_role[])
  )
);

-- 2) Create regulatory_insights table (org-wide learning pool)
CREATE TABLE IF NOT EXISTS public.regulatory_insights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,
  question text NOT NULL,
  answer text NOT NULL,
  citations jsonb NOT NULL DEFAULT '[]'::jsonb,
  source_message_id uuid,
  source_conversation_id uuid,
  created_by uuid,
  upvotes integer NOT NULL DEFAULT 0,
  downvotes integer NOT NULL DEFAULT 0,
  promoted_to_kb_id uuid,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reg_insights_org ON public.regulatory_insights(organization_id, is_active, upvotes DESC, created_at DESC);

ALTER TABLE public.regulatory_insights ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Block unauthenticated access to regulatory_insights"
ON public.regulatory_insights FOR SELECT TO anon USING (false);

CREATE POLICY "Compliance can view org insights"
ON public.regulatory_insights FOR SELECT TO authenticated
USING (public.has_org_role(auth.uid(), organization_id,
  ARRAY['compliance','admin','owner']::public.complai_role[]));

-- Inserts only happen via service role from the edge function
CREATE POLICY "No client inserts to regulatory_insights"
ON public.regulatory_insights FOR INSERT TO authenticated
WITH CHECK (false);

CREATE POLICY "Compliance can update org insights"
ON public.regulatory_insights FOR UPDATE TO authenticated
USING (public.has_org_role(auth.uid(), organization_id,
  ARRAY['compliance','admin','owner']::public.complai_role[]))
WITH CHECK (public.has_org_role(auth.uid(), organization_id,
  ARRAY['compliance','admin','owner']::public.complai_role[]));

CREATE POLICY "Admins can delete org insights"
ON public.regulatory_insights FOR DELETE TO authenticated
USING (public.is_org_admin(auth.uid(), organization_id));

CREATE TRIGGER trg_reg_insights_updated_at
BEFORE UPDATE ON public.regulatory_insights
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();