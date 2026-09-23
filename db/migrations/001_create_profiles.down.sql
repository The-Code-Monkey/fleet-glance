drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user ();
drop function if exists public.current_account_id ();
drop table if exists public.profiles;
drop table if exists public.accounts;
drop type if exists public.account_tier;