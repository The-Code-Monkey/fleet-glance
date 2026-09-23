-- Fleet Glance vehicle tax records.
--
-- VED (road tax) expiry tracking per vehicle, following the same per-kind
-- lifecycle pattern as MOTs (003). Populated by DVSA lookups/sync jobs.

create table public.vehicle_tax (
  id uuid primary key default gen_random_uuid (),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  expiry_date date not null,
  status text not null default 'taxed' check (status in ('taxed', 'sorn', 'unknown')),
  created_at timestamptz not null default now ()
);

create index vehicle_tax_lookup_idx on public.vehicle_tax (vehicle_id, expiry_date desc);

alter table public.vehicle_tax enable row level security;

create policy "Account members manage vehicle tax records"
  on public.vehicle_tax for all
  using (public.vehicle_in_account (vehicle_id))
  with check (public.vehicle_in_account (vehicle_id));