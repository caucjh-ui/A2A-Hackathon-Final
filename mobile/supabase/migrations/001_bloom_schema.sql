-- Bloom Tasks: profiles, tasks, flowers, friendships + RLS
-- Run in Supabase SQL editor or via `supabase db push` after linking project.

create extension if not exists "pgcrypto";

-- ---------- profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'You',
  invite_code text not null unique,
  streak int not null default 0,
  max_streak_ever int not null default 0,
  updated_at timestamptz not null default now()
);

create index if not exists profiles_invite_code_idx on public.profiles (upper(invite_code));

-- ---------- tasks ----------
create table if not exists public.tasks (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  done boolean not null default false,
  day_key text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tasks_user_day_idx on public.tasks (user_id, day_key);

-- ---------- flowers ----------
create table if not exists public.flowers (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  day_key text not null,
  round_index int not null check (round_index in (1, 2)),
  type_id text not null,
  name text not null,
  emoji text not null,
  rarity text not null,
  earned_at timestamptz not null default now()
);

create index if not exists flowers_user_day_idx on public.flowers (user_id, day_key);

-- ---------- friendships (normalized pair a < b) ----------
create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  a uuid not null references auth.users (id) on delete cascade,
  b uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  check (a < b),
  unique (a, b)
);

create index if not exists friendships_a_idx on public.friendships (a);
create index if not exists friendships_b_idx on public.friendships (b);

-- ---------- new user profile ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  code text;
begin
  code := upper(substring(replace(gen_random_uuid()::text, '-', '') from 1 for 6));
  while exists (select 1 from public.profiles p where p.invite_code = code) loop
    code := upper(substring(replace(gen_random_uuid()::text, '-', '') from 1 for 6));
  end loop;

  insert into public.profiles (id, display_name, invite_code)
  values (new.id, 'You', code);
  return new;
end;
$$;

drop trigger if exists bloom_on_auth_user_created on auth.users;
create trigger bloom_on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- RPC: add friend by invite code ----------
create or replace function public.add_friend_by_invite(target_invite text)
returns table (
  friend_id uuid,
  friend_display_name text,
  friend_invite_code text,
  friend_streak int,
  friend_max_streak int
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
  where upper(trim(p.invite_code)) = upper(trim(target_invite))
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
  select p.id, p.display_name, p.invite_code, p.streak, p.max_streak_ever
  from public.profiles p
  where p.id = other;
end;
$$;

grant execute on function public.add_friend_by_invite(text) to authenticated;

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.tasks enable row level security;
alter table public.flowers enable row level security;
alter table public.friendships enable row level security;

-- profiles: own row full; read friends' public fields via friendship
create policy profiles_select_own on public.profiles
  for select using (id = auth.uid());

create policy profiles_select_friends on public.profiles
  for select using (
    exists (
      select 1 from public.friendships f
      where (f.a = auth.uid() and f.b = profiles.id)
         or (f.b = auth.uid() and f.a = profiles.id)
    )
  );

create policy profiles_update_own on public.profiles
  for update using (id = auth.uid());

-- tasks
create policy tasks_all_own on public.tasks
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- flowers
create policy flowers_all_own on public.flowers
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- friendships: see rows where you are a member
create policy friendships_select on public.friendships
  for select using (a = auth.uid() or b = auth.uid());

-- Inserts are performed by security definer RPC `add_friend_by_invite` (bypasses RLS as table owner).
