-- Fleet Glance vehicle data.
--
-- Vehicles belong to an account (the "parent user" that owns the fleet); every
-- member of that account - owner and invited managers - can read and manage
-- them. Lookups here were refined into FKs in 002; records are split per-lifecycle
-- table (MOT, service, recall) instead of one discriminated history table.

create table public.vehicles (
  id uuid primary key default gen_random_uuid (),
  account_id uuid not null references public.accounts (id) on delete cascade,
  registration text not null,
  brand_id uuid references public.vehicle_brands (id),
  model_id uuid references public.vehicle_models (id),
  fuel_type_id uuid references public.vehicle_fuel_types (id),
  transmission_id uuid references public.vehicle_transmissions (id),
  variant text,
  engine_size_cc integer,
  colour text,
  first_registered date,
  created_at timestamptz not null default now (),
  unique (account_id, registration)
);

create index vehicles_account_idx on public.vehicles (account_id);

-- every vehicle has its own lifecycle history, kept in per-kind tables because
-- the columns genuinely diverge (recall campaign refs vs MOT expiry vs next service)
create table public.vehicle_mots (
  id uuid primary key default gen_random_uuid (),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  test_date date not null,
  expiry_date date not null,
  result text check (result in ('passed', 'failed', 'advisory')),
  odometer integer,
  created_at timestamptz not null default now ()
);

create table public.vehicle_services (
  id uuid primary key default gen_random_uuid (),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  service_date date not null,
  due_date date,
  odometer integer,
  notes text,
  created_at timestamptz not null default now ()
);

create table public.vehicle_recalls (
  id uuid primary key default gen_random_uuid (),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  campaign_ref text check (btrim (campaign_ref) <> ''),
  issued_at date,
  risk text,
  fix text,
  status text not null default 'open' check (status in ('open', 'remedied')),
  created_at timestamptz not null default now ()
);

create index vehicle_mots_lookup_idx on public.vehicle_mots (vehicle_id, test_date desc);
create index vehicle_services_lookup_idx on public.vehicle_services (vehicle_id, service_date desc);
create index vehicle_recalls_lookup_idx on public.vehicle_recalls (vehicle_id, issued_at desc);

alter table public.vehicles enable row level security;
alter table public.vehicle_mots enable row level security;
alter table public.vehicle_services enable row level security;
alter table public.vehicle_recalls enable row level security;

-- security definer: RLS is bypassed inside, so this is safe inside policies
-- without recursive policy checks
create or replace function public.vehicle_in_account (vehicle_id uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.vehicles v
    where v.id = vehicle_id and v.account_id = public.current_account_id ()
  )
$$;

create policy "Account members manage account vehicles"
  on public.vehicles for all
  using (account_id = public.current_account_id ())
  with check (account_id = public.current_account_id ());

create policy "Account members manage vehicle MOT records"
  on public.vehicle_mots for all
  using (public.vehicle_in_account (vehicle_id))
  with check (public.vehicle_in_account (vehicle_id));

create policy "Account members manage vehicle service records"
  on public.vehicle_services for all
  using (public.vehicle_in_account (vehicle_id))
  with check (public.vehicle_in_account (vehicle_id));

create policy "Account members manage vehicle recall records"
  on public.vehicle_recalls for all
  using (public.vehicle_in_account (vehicle_id))
  with check (public.vehicle_in_account (vehicle_id));