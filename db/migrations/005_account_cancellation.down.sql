drop policy "Account members manage account vehicles" on public.vehicles;
create policy "Account members manage account vehicles"
  on public.vehicles for all
  using (account_id = public.current_account_id ())
  with check (account_id = public.current_account_id ());

drop function public.account_is_cancelled (uuid);
alter table public.accounts drop column cancelled_at;