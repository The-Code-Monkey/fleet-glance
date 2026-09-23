-- Fleet Glance subscription cancellation.
--
-- A cancelled account keeps read access to its fleet but can no longer add
-- vehicles (the vehicles policy below), won't be scanned by recurring jobs
-- (subscription-checks skips cancelled accounts) and receives no reminder
-- emails. cancelled_at is written only via the service role.

alter table public.accounts
  add column cancelled_at timestamptz;

-- security definer + fully-qualified names: safe inside the vehicles policy
-- without recursive policy checks
create or replace function public.account_is_cancelled (account_id uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.accounts a
    where a.id = account_id and a.cancelled_at is not null
  )
$$;

drop policy "Account members manage account vehicles" on public.vehicles;
create policy "Account members manage account vehicles"
  on public.vehicles for all
  using (account_id = public.current_account_id ())
  with check (
    account_id = public.current_account_id ()
    and not public.account_is_cancelled (account_id)
  );