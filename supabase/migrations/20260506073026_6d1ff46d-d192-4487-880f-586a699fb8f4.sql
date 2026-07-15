
CREATE TABLE public.regulatory_chat_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,
  user_id uuid NOT NULL,
  title text NOT NULL DEFAULT 'New conversation',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_reg_chat_conv_user ON public.regulatory_chat_conversations(user_id, organization_id, updated_at DESC);

ALTER TABLE public.regulatory_chat_conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Block unauthenticated reg chat conv"
  ON public.regulatory_chat_conversations FOR SELECT TO anon USING (false);

CREATE POLICY "Compliance can view own conversations"
  ON public.regulatory_chat_conversations FOR SELECT TO authenticated
  USING (user_id = auth.uid() AND public.has_org_role(auth.uid(), organization_id, ARRAY['compliance','admin','owner']::public.complai_role[]));

CREATE POLICY "Compliance can create conversations"
  ON public.regulatory_chat_conversations FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.has_org_role(auth.uid(), organization_id, ARRAY['compliance','admin','owner']::public.complai_role[]));

CREATE POLICY "Compliance can update own conversations"
  ON public.regulatory_chat_conversations FOR UPDATE TO authenticated
  USING (user_id = auth.uid() AND public.has_org_role(auth.uid(), organization_id, ARRAY['compliance','admin','owner']::public.complai_role[]));

CREATE POLICY "Compliance can delete own conversations"
  ON public.regulatory_chat_conversations FOR DELETE TO authenticated
  USING (user_id = auth.uid() AND public.has_org_role(auth.uid(), organization_id, ARRAY['compliance','admin','owner']::public.complai_role[]));

CREATE TRIGGER trg_reg_chat_conv_updated
  BEFORE UPDATE ON public.regulatory_chat_conversations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.regulatory_chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.regulatory_chat_conversations(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user','assistant')),
  content text NOT NULL,
  citations jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_reg_chat_msg_conv ON public.regulatory_chat_messages(conversation_id, created_at);

ALTER TABLE public.regulatory_chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Block unauthenticated reg chat msg"
  ON public.regulatory_chat_messages FOR SELECT TO anon USING (false);

CREATE POLICY "View messages in own conversations"
  ON public.regulatory_chat_messages FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.regulatory_chat_conversations c
    WHERE c.id = conversation_id
      AND c.user_id = auth.uid()
      AND public.has_org_role(auth.uid(), c.organization_id, ARRAY['compliance','admin','owner']::public.complai_role[])
  ));

CREATE POLICY "Insert messages in own conversations"
  ON public.regulatory_chat_messages FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.regulatory_chat_conversations c
    WHERE c.id = conversation_id
      AND c.user_id = auth.uid()
      AND public.has_org_role(auth.uid(), c.organization_id, ARRAY['compliance','admin','owner']::public.complai_role[])
  ));

CREATE POLICY "Delete messages in own conversations"
  ON public.regulatory_chat_messages FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.regulatory_chat_conversations c
    WHERE c.id = conversation_id
      AND c.user_id = auth.uid()
      AND public.has_org_role(auth.uid(), c.organization_id, ARRAY['compliance','admin','owner']::public.complai_role[])
  ));
