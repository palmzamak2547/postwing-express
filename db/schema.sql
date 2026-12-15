-- Bootstrap a NEW, empty Supabase project. Substitute the lowercase SHA-256
-- hex digest of PW_DB_TOKEN at provisioning. Keep private out of exposed schemas.
begin;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to anon;
grant usage on schema public to anon;

create function private.pw_ok() returns boolean
language sql stable security invoker set search_path = '' as $$
  select coalesce(
    pg_catalog.encode(
      pg_catalog.sha256(pg_catalog.convert_to(nullif(
        nullif(pg_catalog.current_setting('request.headers', true), '')::jsonb ->> 'x-postwing-secret', ''
      ), 'UTF8')), 'hex'
    ) = '__TOKEN_HASH__', false
  )
$$;

create function private.pw_require() returns void
language plpgsql stable security invoker set search_path = '' as $$
begin
  if not private.pw_ok() then raise insufficient_privilege using message = 'denied'; end if;
end $$;
revoke all on function private.pw_ok(), private.pw_require() from public, anon, authenticated, service_role;
grant execute on function private.pw_ok(), private.pw_require() to anon;

create table private.pw_players (
  id text collate "C" primary key check (id ~ '^[A-Z0-9]{10}$'),
  hash text not null check (length(hash) between 1 and 256),
  state jsonb not null check (jsonb_typeof(state) = 'object'),
  card jsonb not null check (jsonb_typeof(card) = 'object'),
  rev integer not null default 0 check (rev >= 0),
  changed timestamptz not null default statement_timestamp(),
  season text generated always as (card ->> 'season') stored,
  rating bigint generated always as (
    case when jsonb_typeof(card -> 'rating') = 'number' and (card ->> 'rating') ~ '^[0-9]{1,10}$'
      then (card ->> 'rating')::bigint end
  ) stored,
  is_test boolean generated always as (coalesce(card ->> 'test', 'false') = 'true') stored,
  has_defense boolean generated always as (
    jsonb_typeof(card -> 'defense') = 'array' and (card -> 'defense') <> '[]'::jsonb
  ) stored
);
create index pw_rankings on private.pw_players (season, rating desc, id)
  where not is_test and rating is not null;
create index pw_defenders on private.pw_players (is_test, changed desc, id) where has_defense;

create table private.pw_proofs (
  id text primary key check (length(id) between 1 and 256),
  kind text not null check (length(kind) between 1 and 64),
  player text collate "C" not null references private.pw_players(id),
  data jsonb not null,
  created timestamptz not null default statement_timestamp()
);
create index pw_proof_owner on private.pw_proofs (player, created desc);

create table private.pw_limits (
  k text primary key check (length(k) between 1 and 256),
  hits integer not null check (hits >= 1),
  expires timestamptz not null
);
create index pw_limits_expiry on private.pw_limits (expires);
create table private.pw_cache (
  k text primary key check (length(k) between 1 and 256),
  data jsonb not null,
  expires timestamptz not null
);
create index pw_cache_expiry on private.pw_cache (expires);

-- Only the project owner may seed or change event, stage and courier data.
create table private.pw_content (
  k text primary key check (length(k) between 1 and 256),
  data jsonb not null,
  active boolean not null default true,
  starts timestamptz not null default '-infinity',
  ends timestamptz not null default 'infinity',
  check (ends > starts)
);

revoke all on private.pw_players, private.pw_proofs, private.pw_limits, private.pw_cache,
  private.pw_content from public, anon, authenticated, service_role;
grant select, insert, update (hash, state, card, rev, changed) on private.pw_players to anon;
grant select, insert on private.pw_proofs to anon;
grant select, insert, update, delete on private.pw_limits, private.pw_cache to anon;
grant select on private.pw_content to anon;

alter table private.pw_players enable row level security;
alter table private.pw_proofs enable row level security;
alter table private.pw_limits enable row level security;
alter table private.pw_cache enable row level security;
alter table private.pw_content enable row level security;
create policy pw_players_worker on private.pw_players for all to anon
  using ((select private.pw_ok())) with check ((select private.pw_ok()));
create policy pw_proof_read on private.pw_proofs for select to anon using ((select private.pw_ok()));
create policy pw_proof_append on private.pw_proofs for insert to anon with check ((select private.pw_ok()));
create policy pw_content_read on private.pw_content for select to anon using ((select private.pw_ok()));
create policy pw_cache_worker on private.pw_cache for all to anon
  using ((select private.pw_ok())) with check ((select private.pw_ok()));
create policy pw_limit_worker on private.pw_limits for all to anon
  using ((select private.pw_ok())) with check ((select private.pw_ok()));
create policy pw_cache_expired on private.pw_cache as restrictive for delete to anon
  using (expires <= statement_timestamp());
create policy pw_limit_expired on private.pw_limits as restrictive for delete to anon
  using (expires <= statement_timestamp());

-- Only small, fixed-shape RPCs are exposed. No dynamic SQL or definer rights.
create function public.pw_create(p_id text, p_hash text, p_state jsonb, p_card jsonb)
returns integer language plpgsql security invoker set search_path = '' as $$
begin
  perform private.pw_require();
  insert into private.pw_players(id, hash, state, card) values (p_id, p_hash, p_state, p_card);
  return 0;
exception when unique_violation then raise sqlstate 'PT409' using message = 'conflict';
end $$;

create function public.pw_load(p_id text) returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
begin
  perform private.pw_require();
  return (select jsonb_build_object('id', id, 'hash', hash, 'state', state, 'card', card, 'rev', rev)
          from private.pw_players where id = p_id);
end $$;

-- If the revision has moved or the evidence ID already exists, rollback BOTH
-- writes. No duplicate reward, rating change or session rotation survives.
create function public.pw_commit(
  p_id text, p_rev integer, p_state jsonb, p_card jsonb, p_evidence jsonb, p_hash text
) returns integer language plpgsql security invoker set search_path = '' as $$
declare revision integer;
begin
  perform private.pw_require();
  update private.pw_players
    set state = p_state, card = p_card, rev = rev + 1,
        hash = coalesce(p_hash, hash), changed = statement_timestamp()
    where id = p_id and rev = p_rev returning rev into revision;
  if not found then raise sqlstate 'PT409' using message = 'conflict'; end if;
  if p_evidence is not null and p_evidence <> 'null'::jsonb then
    insert into private.pw_proofs(id, kind, player, data)
      values (p_evidence ->> 'id', p_evidence ->> 'kind', p_id, p_evidence -> 'data');
  end if;
  return revision;
exception when unique_violation then raise sqlstate 'PT409' using message = 'conflict';
end $$;

create function public.pw_proof(p_id text) returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
begin
  perform private.pw_require();
  return (select jsonb_build_object('id', id, 'kind', kind, 'data', data)
          from private.pw_proofs where id = p_id);
end $$;

create function public.pw_cards(p_ids text[]) returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
begin
  perform private.pw_require();
  if cardinality(p_ids) > 50 then raise sqlstate '22023' using message = 'limit'; end if;
  return (select coalesce(jsonb_agg(p.card || jsonb_build_object('id', p.id) order by f.pos), '[]'::jsonb)
          from unnest(p_ids) with ordinality as f(id, pos) join private.pw_players p on p.id = f.id);
end $$;

create function public.pw_leaderboard(p_season text, p_limit integer) returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
begin
  perform private.pw_require();
  return (select coalesce(jsonb_agg(card || jsonb_build_object('id', id) order by rating desc, id), '[]'::jsonb)
          from (select card, id, rating from private.pw_players
                where season = p_season and not is_test and rating is not null
                order by rating desc, id limit least(50, greatest(1, p_limit))) rows_);
end $$;

create function public.pw_defenders(p_id text, p_limit integer) returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
begin
  perform private.pw_require();
  return (select coalesce(jsonb_agg(card || jsonb_build_object('id', id) order by is_test, changed desc, id), '[]'::jsonb)
          from (select card, id, is_test, changed from private.pw_players
                where id <> p_id and has_defense
                order by is_test, changed desc, id limit least(50, greatest(1, p_limit))) rows_);
end $$;

create function public.pw_reserve(p_key text, p_cap integer, p_period integer) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare n integer;
begin
  perform private.pw_require();
  if p_cap is null or p_cap < 1 or p_period is null or p_period not between 1 and 2678400 then
    raise sqlstate '22023' using message = 'limit';
  end if;
  insert into private.pw_limits as bucket(k, hits, expires)
    values (p_key, 1, statement_timestamp() + make_interval(secs => p_period))
    on conflict (k) do update
      set hits = case when bucket.expires <= statement_timestamp() then 1 else bucket.hits + 1 end,
          expires = case when bucket.expires <= statement_timestamp() then excluded.expires else bucket.expires end
      where bucket.expires <= statement_timestamp() or bucket.hits < p_cap
    returning hits into n;
  if n = 1 then
    delete from private.pw_limits where k in (
      select k from private.pw_limits where expires <= statement_timestamp()
      order by expires limit 8 for update skip locked
    );
  end if;
  return n is not null;
end $$;

create function public.pw_cache_get(p_key text) returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
begin
  perform private.pw_require();
  return (select data from private.pw_cache where k = p_key and expires > statement_timestamp());
end $$;

create function public.pw_cache_set(p_key text, p_data jsonb, p_ttl integer) returns boolean
language plpgsql security invoker set search_path = '' as $$
begin
  perform private.pw_require();
  if p_ttl is null or p_ttl not between 1 and 2678400 then raise sqlstate '22023' using message = 'ttl'; end if;
  insert into private.pw_cache(k, data, expires)
    values (p_key, coalesce(p_data, 'null'::jsonb), statement_timestamp() + make_interval(secs => p_ttl))
    on conflict (k) do update set data = excluded.data, expires = excluded.expires;
  delete from private.pw_cache where k in (
    select k from private.pw_cache where expires <= statement_timestamp()
    order by expires limit 8 for update skip locked
  );
  return true;
end $$;

create function public.pw_content(p_key text) returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
begin
  perform private.pw_require();
  return (select data from private.pw_content
          where k = p_key and active and starts <= statement_timestamp() and ends > statement_timestamp());
end $$;

revoke all on function
  public.pw_create(text,text,jsonb,jsonb), public.pw_load(text),
  public.pw_commit(text,integer,jsonb,jsonb,jsonb,text), public.pw_proof(text),
  public.pw_cards(text[]), public.pw_leaderboard(text,integer), public.pw_defenders(text,integer),
  public.pw_reserve(text,integer,integer), public.pw_cache_get(text),
  public.pw_cache_set(text,jsonb,integer), public.pw_content(text)
from public, anon, authenticated, service_role;
grant execute on function
  public.pw_create(text,text,jsonb,jsonb), public.pw_load(text),
  public.pw_commit(text,integer,jsonb,jsonb,jsonb,text), public.pw_proof(text),
  public.pw_cards(text[]), public.pw_leaderboard(text,integer), public.pw_defenders(text,integer),
  public.pw_reserve(text,integer,integer), public.pw_cache_get(text),
  public.pw_cache_set(text,jsonb,integer), public.pw_content(text)
to anon;
notify pgrst, 'reload schema';
commit;
