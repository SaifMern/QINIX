
CREATE TABLE public.ad_variant_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  variant_key uuid NOT NULL,
  review_item_id uuid REFERENCES public.review_queue(id) ON DELETE CASCADE,
  request_id uuid REFERENCES public.ad_copy_requests(id) ON DELETE SET NULL,
  version_number integer NOT NULL,
  source text NOT NULL CHECK (source IN ('ai_initial','ai_regenerate','manual_create','manual_edit','resubmit','restore')),
  ad_format text,
  payload_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  score integer,
  analysis text,
  checks_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  note text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  restored_from_version_id uuid REFERENCES public.ad_variant_versions(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (variant_key, version_number)
);

CREATE INDEX idx_avv_variant_key ON public.ad_variant_versions(variant_key, version_number DESC);
CREATE INDEX idx_avv_org ON public.ad_variant_versions(organization_id);
CREATE INDEX idx_avv_review_item ON public.ad_variant_versions(review_item_id);

GRANT SELECT, INSERT ON public.ad_variant_versions TO authenticated;
GRANT ALL ON public.ad_variant_versions TO service_role;

ALTER TABLE public.ad_variant_versions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Org members can view variant versions"
  ON public.ad_variant_versions FOR SELECT
  TO authenticated
  USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org members can insert variant versions"
  ON public.ad_variant_versions FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_org_member(auth.uid(), organization_id)
    AND created_by = auth.uid()
  );
