-- Allow friends to read each other's flower collection (friendship-gated).
create or replace function public.get_friend_flowers(p_friend_id uuid)
returns table (
  id text,
  day_key text,
  round_index int,
  type_id text,
  name text,
  emoji text,
  rarity text,
  earned_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not authenticated';
  end if;

  if p_friend_id = me then
    return query
    select f.id, f.day_key, f.round_index, f.type_id, f.name, f.emoji, f.rarity, f.earned_at
    from public.flowers f
    where f.user_id = me
    order by f.earned_at desc
    limit 200;
    return;
  end if;

  if not exists (
    select 1 from public.friendships fs
    where (fs.a = me and fs.b = p_friend_id)
       or (fs.b = me and fs.a = p_friend_id)
  ) then
    raise exception 'not_friend';
  end if;

  return query
  select f.id, f.day_key, f.round_index, f.type_id, f.name, f.emoji, f.rarity, f.earned_at
  from public.flowers f
  where f.user_id = p_friend_id
  order by f.earned_at desc
  limit 200;
end;
$$;

grant execute on function public.get_friend_flowers(uuid) to authenticated;
