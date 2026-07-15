
-- Plans reference table
CREATE TABLE public.plans (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  price_monthly INTEGER NOT NULL, -- cents
  users_max INTEGER, -- null = unlimited
  territories_max INTEGER,
  regulatory_sources_max INTEGER,
  monitoring_cadence TEXT NOT NULL DEFAULT 'weekly',
  ai_generations_per_month INTEGER NOT NULL DEFAULT 100,
  monitored_pages_per_month INTEGER NOT NULL DEFAULT 2000,
  audit_retention_days INTEGER NOT NULL DEFAULT 30,
  formats_enabled TEXT[] NOT NULL DEFAULT ARRAY['google_ads_search_rsa','meta_feed','x_post','promo_email'],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Seed plans
INSERT INTO public.plans (slug, name, price_monthly, users_max, territories_max, regulatory_sources_max, monitoring_cadence, ai_generations_per_month, monitored_pages_per_month, audit_retention_days)
VALUES
  ('starter', 'Starter', 24900, 1, 1, 5, 'weekly', 100, 2000, 30),
  ('pro', 'Pro', 49900, 5, 3, 10, 'weekly', 200, 5000, 90),
  ('business', 'Business', 99900, 20, 6, 20, 'weekly_plus_daily', 500, 25000, 365),
  ('enterprise', 'Enterprise', 0, NULL, NULL, NULL, 'daily_custom', 2000, 100000, 1825);

-- Plans are public read, admin write
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Plans are readable by everyone" ON public.plans FOR SELECT USING (true);

-- Usage tracking: AI generations per org per month
CREATE TABLE public.usage_ai_generations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  month TEXT NOT NULL, -- format: YYYY-MM
  count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, month)
);

ALTER TABLE public.usage_ai_generations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Org members can view their usage" ON public.usage_ai_generations
  FOR SELECT USING (public.is_org_member(organization_id, auth.uid()));
CREATE POLICY "Org members can insert usage" ON public.usage_ai_generations
  FOR INSERT WITH CHECK (public.is_org_member(organization_id, auth.uid()));
CREATE POLICY "Org members can update usage" ON public.usage_ai_generations
  FOR UPDATE USING (public.is_org_member(organization_id, auth.uid()));

-- Usage tracking: monitored pages per org per month
CREATE TABLE public.usage_monitored_pages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  month TEXT NOT NULL, -- format: YYYY-MM
  count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, month)
);

ALTER TABLE public.usage_monitored_pages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Org members can view their usage" ON public.usage_monitored_pages
  FOR SELECT USING (public.is_org_member(organization_id, auth.uid()));
CREATE POLICY "Org members can insert usage" ON public.usage_monitored_pages
  FOR INSERT WITH CHECK (public.is_org_member(organization_id, auth.uid()));
CREATE POLICY "Org members can update usage" ON public.usage_monitored_pages
  FOR UPDATE USING (public.is_org_member(organization_id, auth.uid()));

-- Add plan_id to subscriptions table for linking to plans
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS plan_slug TEXT REFERENCES public.plans(slug);

-- Add monitored_pages_per_month to subscriptions
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS monitored_pages_per_month INTEGER;
