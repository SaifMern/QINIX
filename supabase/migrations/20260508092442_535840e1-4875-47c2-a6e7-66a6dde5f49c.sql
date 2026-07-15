ALTER TABLE public.demo_chat_rate_limit
  ADD COLUMN client_hash text;

CREATE INDEX idx_demo_chat_rate_limit_client_time
  ON public.demo_chat_rate_limit (client_hash, created_at DESC)
  WHERE client_hash IS NOT NULL;