-- Apply after schema.sql. No account or wallet data is returned by this feed.
-- A digest from a signed courier receipt is required. Only public proof IDs
-- and public timestamps are exposed via the same server gate as pw_proof.
create index if not exists pw_proof_uses on private.pw_proofs
  using gin ((data #> '{voucher,typedData,message,uses}'))
  where kind in ('usage','result');
create index if not exists pw_proof_minted on private.pw_proofs
  ((data #>> '{voucher,tokenId}')) where kind = 'mint';

create or replace function public.pw_trail(p_token text) returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
declare answer jsonb;
begin
  perform private.pw_require();
  if p_token is null or p_token !~ '^0x[0-9a-f]{64}$' then
    raise sqlstate '22023' using message='token';
  end if;
  select jsonb_build_object(
    'source', (select id from private.pw_proofs
        where kind='mint' and data #>> '{voucher,tokenId}' = p_token order by created,id limit 1),
    'total', count(*),
    'arena', count(*) filter (where kind='result'),
    'loan', count(*) filter (where kind='usage'),
    'recent', coalesce(jsonb_agg(jsonb_build_object('id',id,'kind',kind,'replay',replay,'day',to_char(created at time zone 'Asia/Bangkok','YYYY-MM-DD')) order by created desc,id)
                      filter (where rn <= 6), '[]'::jsonb))
  into answer
  from (
    select id,kind,created,case when kind='usage' then data ? 'match' else true end as replay,row_number() over (order by created desc,id) as rn
    from private.pw_proofs
    where kind in ('usage','result') and (data #> '{voucher,typedData,message,uses}') ? p_token
  ) matching;
  return answer;
end $$;
revoke all on function public.pw_trail(text) from public, anon, authenticated, service_role;
grant execute on function public.pw_trail(text) to anon;
notify pgrst, 'reload schema';
