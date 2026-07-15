
-- Demo Company is a permanent enterprise account with unlimited credit.
-- Refresh its subscription window forward and ensure plan/limits reflect enterprise.
UPDATE public.subscriptions
SET
  plan = 'enterprise',
  plan_slug = 'enterprise',
  status = 'active',
  current_period_start = now(),
  current_period_end = now() + interval '100 years',
  max_seats = 9999,
  max_territories = 9999,
  ai_generations_per_month = 999999999,
  reg_sources_limit = 9999,
  monitored_pages_per_month = 999999999,
  updated_at = now()
WHERE organization_id = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
