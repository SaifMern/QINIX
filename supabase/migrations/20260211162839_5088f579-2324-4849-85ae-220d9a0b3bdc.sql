
-- Create topup_products table
CREATE TABLE public.topup_products (
  id TEXT NOT NULL PRIMARY KEY,
  name TEXT NOT NULL,
  stripe_price_id TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL CHECK (type IN ('ai', 'monitor')),
  amount INTEGER NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.topup_products ENABLE ROW LEVEL SECURITY;

-- Everyone can read topup products
CREATE POLICY "Anyone can read topup products"
  ON public.topup_products FOR SELECT
  USING (true);

-- No client modifications
CREATE POLICY "No client modifications to topup_products"
  ON public.topup_products FOR ALL
  USING (false)
  WITH CHECK (false);

-- Seed topup products
INSERT INTO public.topup_products (id, name, type, amount, stripe_price_id, active) VALUES
  ('AI_100', '+100 AI Generations', 'ai', 100, '', true),
  ('AI_500', '+500 AI Generations', 'ai', 500, '', true),
  ('MON_10K', '+10,000 Monitored Pages', 'monitor', 10000, '', true),
  ('MON_50K', '+50,000 Monitored Pages', 'monitor', 50000, '', true);

-- Create topup_grants table
CREATE TABLE public.topup_grants (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id),
  month TEXT NOT NULL,
  topup_product_id TEXT NOT NULL REFERENCES public.topup_products(id),
  amount INTEGER NOT NULL,
  stripe_payment_intent_id TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.topup_grants ENABLE ROW LEVEL SECURITY;

-- Block unauthenticated access
CREATE POLICY "Block unauthenticated access to topup_grants"
  ON public.topup_grants FOR SELECT
  USING (false);

-- Org members can read their org's topup grants
CREATE POLICY "Org members can view topup grants"
  ON public.topup_grants FOR SELECT
  USING (is_org_member(auth.uid(), organization_id));

-- No client inserts (webhook only via service role)
CREATE POLICY "No client inserts to topup_grants"
  ON public.topup_grants FOR INSERT
  WITH CHECK (false);

-- No client updates or deletes
CREATE POLICY "No client modifications to topup_grants"
  ON public.topup_grants FOR UPDATE
  USING (false);

CREATE POLICY "No client deletes of topup_grants"
  ON public.topup_grants FOR DELETE
  USING (false);

-- Create index for fast lookups
CREATE INDEX idx_topup_grants_org_month ON public.topup_grants (organization_id, month);
