-- MycoForma 001: profiles with roles, identification history, account deletion.
-- Run once in the Supabase SQL Editor of the MycoForma project.
--
-- Roles:
--   user        everyone who signs up (default)
--   mycologist  sees the draft keys (BOZZA) to review them
--   admin       sees the draft keys and assigns roles in the app (Account → Gestione utenti)
-- The first admin is set by hand, see the end of this file.

-- ---------------------------------------------------------------- profiles
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  email        text not null,
  display_name text not null default '',
  role         text not null default 'user' check (role in ('user', 'mycologist', 'admin')),
  created_at   timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Is the signed-in user an admin? (security definer: avoids recursive RLS)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

drop policy if exists "profiles: read own or admin" on public.profiles;
create policy "profiles: read own or admin" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

-- Users may change only their display name; the role is changed with set_user_role().
drop policy if exists "profiles: update own name" on public.profiles;
create policy "profiles: update own name" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

revoke update on public.profiles from authenticated;
grant update (display_name) on public.profiles to authenticated;
grant select on public.profiles to authenticated;

-- Create the profile when someone signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(coalesce(new.email, ''), '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Admins assign roles. An admin cannot remove their own admin role (no lock-out).
create or replace function public.set_user_role(target uuid, new_role text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if new_role not in ('user', 'mycologist', 'admin') then
    raise exception 'invalid role';
  end if;
  if target = auth.uid() and new_role <> 'admin' then
    raise exception 'an admin cannot remove their own admin role';
  end if;
  update public.profiles set role = new_role where id = target;
end;
$$;

revoke all on function public.set_user_role(uuid, text) from public;
grant execute on function public.set_user_role(uuid, text) to authenticated;

-- ---------------------------------------------------------------- history
create table if not exists public.history_entries (
  id          text not null,
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),
  finished_at timestamptz not null,
  entry       jsonb not null,
  note        text,
  primary key (user_id, id)
);

create index if not exists history_entries_user_finished on public.history_entries (user_id, finished_at desc);

alter table public.history_entries enable row level security;

drop policy if exists "history: own rows" on public.history_entries;
create policy "history: own rows" on public.history_entries
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

grant select, insert, update, delete on public.history_entries to authenticated;

-- ---------------------------------------------------------------- delete account
-- Deletes the signed-in user; profile and history go with it (on delete cascade).
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;

-- ---------------------------------------------------------------- first admin
-- After signing up in the app with your email, run (with your address):
--   update public.profiles set role = 'admin' where email = 'tua-email@esempio.it';
