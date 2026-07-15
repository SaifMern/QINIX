-- Allow 'chat' topup type
ALTER TABLE public.topup_products DROP CONSTRAINT IF EXISTS topup_products_type_check;
ALTER TABLE public.topup_products ADD CONSTRAINT topup_products_type_check
  CHECK (type = ANY (ARRAY['ai'::text, 'monitor'::text, 'chat'::text]));

-- Insert the two new chat top-up products with the Stripe price IDs created via API
INSERT INTO public.topup_products (id, name, type, amount, stripe_price_id, active)
VALUES
  ('CHAT_100', '+100 AI Questions', 'chat', 100, 'price_1TU3q9QgdnMzeMQZXhSN5WXT', true),
  ('CHAT_500', '+500 AI Questions', 'chat', 500, 'price_1TU3qBQgdnMzeMQZetlHglDK', true)
ON CONFLICT (id) DO UPDATE SET
  stripe_price_id = EXCLUDED.stripe_price_id,
  amount = EXCLUDED.amount,
  active = true;

-- Usage tracking for conversational AI questions
CREATE TABLE IF NOT EXISTS public.usage_chat_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  asked_at timestamptz NOT NULL DEFAULT now(),
  month text NOT NULL DEFAULT to_char(now(), 'YYYY-MM')
);

CREATE INDEX IF NOT EXISTS idx_usage_chat_questions_org_month
  ON public.usage_chat_questions(organization_id, month);

ALTER TABLE public.usage_chat_questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Org members can read chat usage"
  ON public.usage_chat_questions FOR SELECT
  USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "No client writes to chat usage"
  ON public.usage_chat_questions FOR ALL
  USING (false) WITH CHECK (false);
