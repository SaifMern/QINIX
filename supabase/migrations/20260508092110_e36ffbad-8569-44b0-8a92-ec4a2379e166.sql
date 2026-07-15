-- Public demo rate-limit log (hashed IP only — no PII)
CREATE TABLE public.demo_chat_rate_limit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_demo_chat_rate_limit_ip_time
  ON public.demo_chat_rate_limit (ip_hash, created_at DESC);

ALTER TABLE public.demo_chat_rate_limit ENABLE ROW LEVEL SECURITY;
-- No policies = no access for anon/authenticated. Only service role bypasses RLS.

-- Public demo analytics events
CREATE TABLE public.demo_chat_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL,
  ip_hash text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_demo_chat_events_type_time
  ON public.demo_chat_events (event_type, created_at DESC);

ALTER TABLE public.demo_chat_events ENABLE ROW LEVEL SECURITY;
-- No policies = backend-only access.