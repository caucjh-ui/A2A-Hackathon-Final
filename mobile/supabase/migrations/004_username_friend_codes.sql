-- Friend codes: unique lowercase username + four digits (invite_code = username || invite_suffix).

alter table public.profiles
  add column if not exists username text,
  add column if not exists invite_suffix text;

-- Backfill existing rows (stable per user id).
update public.profiles p
set
  username = coalesce(
    p.username,
    'u' || substr(replace(p.id::text, '-', ''), 1, 8)
  ),
  invite_suffix = coalesce(
    p.invite_suffix,
    lpad((abs(hashtext(p.id::text)) % 10000)::text, 4, '0')
  )
where p.username is null or p.invite_suffix is null;

alter table public.profiles alter column username set not null;
alter table public.profiles alter column invite_suffix set not null;

alter table public.profiles
  add constraint profiles_username_format check (username ~ '^[a-z0-9_]{3,20}$');

alter table public.profiles
  add constraint profiles_invite_suffix_format check (invite_suffix ~ '^[0-9]{4}$');

alter table public.profiles add constraint profiles_username_unique unique (username);

update public.profiles set invite_code = username || invite_suffix;

create or replace function public.sync_profile_invite_code()
returns trigger
language plpgsql
as $$
begin
  if new.username is not null and new.invite_suffix is not null then
    new.invite_code := new.username || new.invite_suffix;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_sync_invite_code on public.profiles;
create trigger profiles_sync_invite_code
  before insert or update of username, invite_suffix on public.profiles
  for each row execute function public.sync_profile_invite_code();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  uname text;
  suf text;
begin
  uname := 'u' || substr(replace(new.id::text, '-', ''), 1, 8);
  suf := lpad((floor(random() * 10000))::int::text, 4, '0');

  insert into public.profiles (id, display_name, username, invite_suffix)
  values (new.id, 'You', uname, suf);

  return new;
end;
$$;

drop trigger if exists bloom_on_auth_user_created on auth.users;
create trigger bloom_on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.add_friend_by_invite(target_invite text)
returns table (
  friend_id uuid,
  friend_display_name text,
  friend_invite_code text,
  friend_streak int,
  friend_max_streak int,
  friend_username text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  other uuid;
  lo uuid;
  hi uuid;
begin
  if me is null then
    raise exception 'not authenticated';
  end if;

  select p.id into other
  from public.profiles p
  where lower(trim(p.invite_code)) = lower(trim(target_invite))
  limit 1;

  if other is null then
    raise exception 'invite_not_found';
  end if;

  if other = me then
    raise exception 'cannot_friend_self';
  end if;

  if me < other then
    lo := me; hi := other;
  else
    lo := other; hi := me;
  end if;

  insert into public.friendships (a, b)
  values (lo, hi)
  on conflict (a, b) do nothing;

  return query
  select p.id, p.display_name, p.invite_code, p.streak, p.max_streak_ever, p.username
  from public.profiles p
  where p.id = other;
end;
$$;

grant execute on function public.add_friend_by_invite(text) to authenticated;
