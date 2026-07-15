
CREATE TABLE public.ad_copy_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  variant_local_id text NOT NULL,
  format text NOT NULL,
  rating text NOT NULL CHECK (rating IN ('up','down')),
  reason text,
  tags text[] NOT NULL DEFAULT '{}',
  score integer,
  creativity integer,
  temperature numeric,
  model text,
  headline_snippet text,
  body_snippet text,
  payload_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  context_summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_ad_copy_feedback_org_created ON public.ad_copy_feedback(organization_id, created_at DESC);
CREATE INDEX idx_ad_copy_feedback_org_format ON public.ad_copy_feedback(organization_id, format, created_at DESC);
CREATE UNIQUE INDEX uniq_ad_copy_feedback_user_variant ON public.ad_copy_feedback(user_id, variant_local_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ad_copy_feedback TO authenticated;
GRANT ALL ON public.ad_copy_feedback TO service_role;

ALTER TABLE public.ad_copy_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Org members view feedback"
  ON public.ad_copy_feedback FOR SELECT
  TO authenticated
  USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Users insert own feedback in their org"
  ON public.ad_copy_feedback FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Users update own feedback"
  ON public.ad_copy_feedback FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users delete own feedback"
  ON public.ad_copy_feedback FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());
