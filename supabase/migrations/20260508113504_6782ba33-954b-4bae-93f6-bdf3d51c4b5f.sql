create table if not exists public.stripe_price_discrepancies (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete set null,
  stripe_event_id text,
  stripe_event_type text,
  stripe_customer_id text,
  stripe_subscription_id text,
  stripe_invoice_id text,
  stripe_session_id text,
  price_id text,
  plan text,
  interval text,
  expected_amount_cents bigint,
  actual_amount_cents bigint,
  currency text,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists stripe_price_discrepancies_created_at_idx
  on public.stripe_price_discrepancies (created_at desc);
create index if not exists stripe_price_discrepancies_org_idx
  on public.stripe_price_discrepancies (organization_id);

alter table public.stripe_price_discrepancies enable row level security;

drop policy if exists "Super admins can view price discrepancies"
  on public.stripe_price_discrepancies;
create policy "Super admins can view price discrepancies"
  on public.stripe_price_discrepancies
  for select
  to authenticated
  using (public.is_super_admin(auth.uid()));
