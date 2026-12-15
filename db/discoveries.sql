-- Apply after schema.sql. No raw player profiles, wallet addresses or parent data.
create index if not exists pw_family_recent on private.pw_proofs (created desc, id) where kind = 'family';
create or replace function public.pw_discoveries() returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
declare answer jsonb;
begin
  perform private.pw_require();
  select coalesce(jsonb_agg(jsonb_build_object('id', id,
    'data', jsonb_build_object('discoverer', data->>'discoverer')) order by created desc, id), '[]'::jsonb)
  into answer from (
    select id, data, created from private.pw_proofs
    where kind='family' order by created desc, id limit 100
  ) recent;
  return answer;
end $$;
revoke all on function public.pw_discoveries() from public, anon, authenticated, service_role;
grant execute on function public.pw_discoveries() to anon;
notify pgrst, 'reload schema';
