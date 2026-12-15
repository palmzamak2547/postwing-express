-- Apply after schema.sql. The guarded view reads the committed player saves.
-- The latest 120 listings are a window, not a limit on managing older offers.
create index if not exists pw_market_sellers on private.pw_players (id)
  where not is_test and state ? 'market';

create or replace function public.pw_market() returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
declare answer jsonb;
begin
  perform private.pw_require();
  select coalesce(jsonb_agg(jsonb_build_object(
    'seller', seller, 'id', courier, 'price', offer->'price', 'at', offer->'at',
    'wallet', offer->'wallet', 'child', family->'child',
    'variant', family->'variant', 'share', family->'share',
    'unit', jsonb_build_object(
      'id', courier, 'kind', portrait->'kind', 'role', portrait->'role',
      'color', portrait->'color', 'hue', portrait->'hue', 'accent', portrait->'accent',
      'hat', portrait->'hat', 'name', jsonb_build_object(
        'th', portrait#>>'{name,th}', 'en', portrait#>>'{name,en}'))
    ) order by posted desc, seller, courier), '[]'::jsonb)
  into answer from (
    select p.id as seller, m.key as courier, m.value as offer,
      (m.value->>'at')::bigint as posted, p.state->'merges'->m.key as family,
      p.state->'forged'->m.key as portrait
    from private.pw_players p
    cross join lateral jsonb_each(p.state->'market') as m
    where not p.is_test and p.state ? 'market'
      and p.state->>'wallet' = m.value->>'wallet'
      and p.state->'units' ? m.key and p.state->'forged' ? m.key
      and p.state->'merges'->m.key ? 'recipe'
    order by posted desc, seller, courier limit 120
  ) recent;
  return answer;
end $$;
revoke all on function public.pw_market() from public, anon, authenticated, service_role;
grant execute on function public.pw_market() to anon;
notify pgrst, 'reload schema';
