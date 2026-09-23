-- Fleet Glance accounts and profiles.
--
-- Every user belongs to exactly one account. A standard signup creates a solo
-- account; an invited user joins the inviter's account as a member. Vehicles
-- and history are anchored to the account, which is what "the parent user's
-- data" means - every manager on the account shares that fleet.

create type public.account_tier as enum ('standard', 'pro', 'enterprise');

create table public.accounts (
  id uuid primary key default gen_random_uuid (),
  name text,
  account_type public.account_tier not null default 'standard',
  stripe_customer_id text,
  created_at timestamptz not null default now ()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  account_id uuid not null references public.accounts (id) on delete cascade,
  -- the profile that added this member; null for the account creator
  invited_by uuid references public.profiles (id) on delete set null,
  role text not null check (role in ('owner', 'member')),
  created_at timestamptz not null default now ()
);

create index profiles_account_idx on public.profiles (account_id);

alter table public.accounts enable row level security;
alter table public.profiles enable row level security;

-- security definer + fully-qualified names: RLS is bypassed inside, so this is
-- safe to call from other tables' policies without recursive policy checks
create or replace function public.current_account_id ()
returns uuid
language sql
security definer
set search_path = ''
as $$
  select account_id from public.profiles p where p.id = auth.uid ()
$$;

create policy "Account members can read their account"
  on public.accounts for select
  using (id = public.current_account_id ());

-- account members read their own profile and every profile in their account,
-- so a child (member) can read the parent (owner) and vice versa.
create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid () = id);

create policy "Account members can read profiles in their account"
  on public.profiles for select
  using (account_id = public.current_account_id ());

-- users can only edit their own profile; membership/tier columns are revoked
-- column-level so they can never be bumped (service role still writes them)
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid () = id)
  with check (auth.uid () = id);

revoke update (account_id, role, invited_by)
  on public.profiles from anon, authenticated;

revoke update (account_type, stripe_customer_id)
  on public.accounts from anon, authenticated;

-- Supabase-specific: profiles are created by an AFTER INSERT hook on auth.users.
-- upgrade (if Fleet Glance ever leaves Supabase): point this trigger at the new auth users table
create or replace function public.handle_new_user ()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  inviter uuid;
  inviter_account uuid;
  inviter_tier public.account_tier;
  solo_account uuid;
begin
  begin
    inviter := (new.raw_user_meta_data ->> 'invited_by')::uuid;
  exception when invalid_text_representation then
    inviter := null;
  end;

  if inviter is not null then
    select p.account_id, a.account_type into inviter_account, inviter_tier
      from public.profiles p
      join public.accounts a on a.id = p.account_id
      where p.id = inviter;

    -- invitations are a hard contract: bogus or standard-tier invites fail
    -- the signup rather than silently creating a broken orphan account.
    if inviter_account is null or inviter_tier = 'standard' then
      raise exception 'FleetGlance: invitations require a Pro or Enterprise account';
    end if;

    insert into public.profiles (id, email, account_id, invited_by, role)
    values (new.id, new.email, inviter_account, inviter, 'member')
    on conflict (id) do nothing;
  else
    insert into public.accounts (name, account_type)
    values (new.raw_user_meta_data ->> 'name', 'standard')
    returning id into solo_account;

    insert into public.profiles (id, email, account_id, role)
    values (new.id, new.email, solo_account, 'owner')
    on conflict (id) do nothing;
  end if;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user ();