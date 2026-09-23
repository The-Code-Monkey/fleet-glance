-- Vehicle attribute dictionaries.
--
-- Brand, model, fuel type and transmission get referential integrity via
-- lookup tables keyed from vehicles. Engine size, colour, variant and first
-- registration stay as typed values (a "cc lookup" would hold every integer).

create table public.vehicle_brands (
  id uuid primary key default gen_random_uuid (),
  name text not null unique check (btrim (name) <> '')
);

create table public.vehicle_models (
  id uuid primary key default gen_random_uuid (),
  brand_id uuid not null references public.vehicle_brands (id) on delete cascade,
  name text not null check (btrim (name) <> ''),
  unique (brand_id, name)
);

create table public.vehicle_fuel_types (
  id uuid primary key default gen_random_uuid (),
  name text not null unique check (btrim (name) <> '')
);

create table public.vehicle_transmissions (
  id uuid primary key default gen_random_uuid (),
  name text not null unique check (btrim (name) <> '')
);

-- seed the small finite sets; DVSA/market outliers are upserted by the app on first contact
insert into public.vehicle_fuel_types (name) values
  ('petrol'), ('diesel'), ('electric'), ('hybrid'), ('plug-in hybrid'), ('hydrogen')
on conflict (name) do nothing;

insert into public.vehicle_transmissions (name) values
  ('manual'), ('automatic'), ('semi-automatic'), ('unknown')
on conflict (name) do nothing;

-- dictionaries are readable and insertable by signed-in users so the app can
-- upsert new values on first contact; rows are never updated or deleted in place
alter table public.vehicle_brands enable row level security;
alter table public.vehicle_models enable row level security;
alter table public.vehicle_fuel_types enable row level security;
alter table public.vehicle_transmissions enable row level security;

create policy "Signed-in users can read vehicle brands"
  on public.vehicle_brands for select using (auth.uid () is not null);
create policy "Signed-in users can add vehicle brands"
  on public.vehicle_brands for insert with check (auth.uid () is not null);

create policy "Signed-in users can read vehicle models"
  on public.vehicle_models for select using (auth.uid () is not null);
create policy "Signed-in users can add vehicle models"
  on public.vehicle_models for insert with check (auth.uid () is not null);

create policy "Signed-in users can read vehicle fuel types"
  on public.vehicle_fuel_types for select using (auth.uid () is not null);
create policy "Signed-in users can add vehicle fuel types"
  on public.vehicle_fuel_types for insert with check (auth.uid () is not null);

create policy "Signed-in users can read vehicle transmissions"
  on public.vehicle_transmissions for select using (auth.uid () is not null);
create policy "Signed-in users can add vehicle transmissions"
  on public.vehicle_transmissions for insert with check (auth.uid () is not null);