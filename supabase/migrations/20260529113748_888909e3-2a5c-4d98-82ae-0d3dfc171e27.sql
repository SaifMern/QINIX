
-- =========================================================
-- Brand Hub: profiles, assets, samples + storage bucket
-- =========================================================

-- helper: writer role check (owner/admin/marketer)
CREATE OR REPLACE FUNCTION public.can_edit_brand(_user_id uuid, _org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_org_role(_user_id, _org_id, ARRAY['owner','admin','marketer']::public.complai_role[])
$$;

-- ---------------------------------------------------------
-- brand_profiles
-- ---------------------------------------------------------
CREATE TABLE public.brand_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL UNIQUE REFERENCES public.organizations(id) ON DELETE CASCADE,

  -- verbal identity
  brand_name text,
  tagline text,
  positioning text,
  mission text,
  audience text,
  voice jsonb NOT NULL DEFAULT '{}'::jsonb,       -- { adjectives:[], do:[], dont:[], examples:[] }

  -- visual identity
  visual jsonb NOT NULL DEFAULT '{}'::jsonb,       -- { logo_light, logo_dark, favicon, colors:{primary,secondary,accent,bg,fg}, fonts:{heading,body}, imagery_style }

  -- rules
  rules jsonb NOT NULL DEFAULT '{}'::jsonb,        -- { forbidden_words:[], required_disclaimers:[], preferred_ctas:[] }

  -- meta
  source text NOT NULL DEFAULT 'manual',           -- manual | scrape | upload | imported
  source_url text,
  last_synced_at timestamptz,
  apply_to_ad_generator boolean NOT NULL DEFAULT true,

  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.brand_profiles TO authenticated;
GRANT ALL ON public.brand_profiles TO service_role;

ALTER TABLE public.brand_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Org members view brand profile"
  ON public.brand_profiles FOR SELECT TO authenticated
  USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Writers insert brand profile"
  ON public.brand_profiles FOR INSERT TO authenticated
  WITH CHECK (public.can_edit_brand(auth.uid(), organization_id));

CREATE POLICY "Writers update brand profile"
  ON public.brand_profiles FOR UPDATE TO authenticated
  USING (public.can_edit_brand(auth.uid(), organization_id))
  WITH CHECK (public.can_edit_brand(auth.uid(), organization_id));

CREATE POLICY "Writers delete brand profile"
  ON public.brand_profiles FOR DELETE TO authenticated
  USING (public.can_edit_brand(auth.uid(), organization_id));

CREATE TRIGGER trg_brand_profiles_updated
  BEFORE UPDATE ON public.brand_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ---------------------------------------------------------
-- brand_assets
-- ---------------------------------------------------------
CREATE TABLE public.brand_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  brand_profile_id uuid REFERENCES public.brand_profiles(id) ON DELETE CASCADE,
  kind text NOT NULL,                              -- logo_light | logo_dark | favicon | mood | brand_book | other
  label text,
  storage_path text NOT NULL,                      -- in 'brand-assets' bucket, prefixed by organization_id
  mime_type text,
  size_bytes integer,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_brand_assets_org ON public.brand_assets(organization_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.brand_assets TO authenticated;
GRANT ALL ON public.brand_assets TO service_role;

ALTER TABLE public.brand_assets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Org members view brand assets"
  ON public.brand_assets FOR SELECT TO authenticated
  USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Writers insert brand assets"
  ON public.brand_assets FOR INSERT TO authenticated
  WITH CHECK (public.can_edit_brand(auth.uid(), organization_id));

CREATE POLICY "Writers update brand assets"
  ON public.brand_assets FOR UPDATE TO authenticated
  USING (public.can_edit_brand(auth.uid(), organization_id))
  WITH CHECK (public.can_edit_brand(auth.uid(), organization_id));

CREATE POLICY "Writers delete brand assets"
  ON public.brand_assets FOR DELETE TO authenticated
  USING (public.can_edit_brand(auth.uid(), organization_id));

-- ---------------------------------------------------------
-- brand_samples
-- ---------------------------------------------------------
CREATE TABLE public.brand_samples (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  brand_profile_id uuid REFERENCES public.brand_profiles(id) ON DELETE CASCADE,
  channel text,                                    -- meta | google | email | etc, optional
  content text NOT NULL,
  note text,
  source text NOT NULL DEFAULT 'manual',           -- manual | imported
  source_review_item_id uuid,                      -- review_queue.id when imported
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_brand_samples_org ON public.brand_samples(organization_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.brand_samples TO authenticated;
GRANT ALL ON public.brand_samples TO service_role;

ALTER TABLE public.brand_samples ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Org members view brand samples"
  ON public.brand_samples FOR SELECT TO authenticated
  USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Writers insert brand samples"
  ON public.brand_samples FOR INSERT TO authenticated
  WITH CHECK (public.can_edit_brand(auth.uid(), organization_id));

CREATE POLICY "Writers update brand samples"
  ON public.brand_samples FOR UPDATE TO authenticated
  USING (public.can_edit_brand(auth.uid(), organization_id))
  WITH CHECK (public.can_edit_brand(auth.uid(), organization_id));

CREATE POLICY "Writers delete brand samples"
  ON public.brand_samples FOR DELETE TO authenticated
  USING (public.can_edit_brand(auth.uid(), organization_id));

-- ---------------------------------------------------------
-- Storage bucket: brand-assets (private)
-- Folder layout: <organization_id>/<kind>/<filename>
-- ---------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('brand-assets', 'brand-assets', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Org members read brand-assets"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'brand-assets'
    AND public.is_org_member(auth.uid(), ((storage.foldername(name))[1])::uuid)
  );

CREATE POLICY "Writers upload brand-assets"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'brand-assets'
    AND public.can_edit_brand(auth.uid(), ((storage.foldername(name))[1])::uuid)
  );

CREATE POLICY "Writers update brand-assets"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'brand-assets'
    AND public.can_edit_brand(auth.uid(), ((storage.foldername(name))[1])::uuid)
  );

CREATE POLICY "Writers delete brand-assets"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'brand-assets'
    AND public.can_edit_brand(auth.uid(), ((storage.foldername(name))[1])::uuid)
  );
