// Server-only PostgREST adapter. Never forward a browser's headers, paths,
// filters, auth token or error payloads to or from Supabase.
export const practiceOnly=false
const month = 31 * 86400
const input = () => { throw Error('store-input') }
const str = (s, max = 256) => typeof s === 'string' && s.length >= 1 && s.length <= max && !s.includes('\0') ? s : input()
const integer = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max ? n : input()
const player = s => typeof s === 'string' && /^[A-Z0-9]{10}$/.test(s) ? s : input()
const record = x => x && typeof x === 'object' && !Array.isArray(x) ? x : input()
const count = n => Math.min(50, integer(n, 1, Number.MAX_SAFE_INTEGER))
const ttl = n => integer(n, 1, month)

function config() {
  const { PW_DB_URL: url, PW_DB_KEY: key, PW_DB_TOKEN: token } = process.env
  if (typeof url !== 'string' || !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url) ||
      !key?.startsWith('sb_publishable_') || !token || !/^[\x21-\x7e]{16,512}$/.test(token)) {
    throw Error('store-offline')
  }
  return { base: url.replace(/\/$/, ''), key, token }
}
async function call(name, args) {
  const { base, key, token } = config()
  let body
  try { body = JSON.stringify(args) } catch { input() }
  if (Buffer.byteLength(body) > 2_000_000) input()
  let response, result
  try {
    response = await fetch(base + '/rest/v1/rpc/pw_' + name, {
      method: 'POST', body, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(5500),
      headers: {
        'content-type': 'application/json', accept: 'application/json',
        apikey: key, 'x-postwing-secret': token,
      },
    })
    const raw = await response.text()
    result = raw ? JSON.parse(raw) : null
  } catch { throw Error('store-offline') }
  if (response.ok) return result
  if (response.status === 409 || result?.code === '23505' || result?.code === 'PT409') throw Error('conflict')
  if ([401, 403].includes(response.status) || result?.code === '42501') throw Error('store-denied')
  if (response.status === 400 || String(result?.code).startsWith('22')) input()
  throw Error('store-offline')
}

export async function createPlayer({ id, hash, state, card }) {
  return call('create', { p_id: player(id), p_hash: str(hash), p_state: record(state), p_card: record(card) })
}
export async function loadPlayer(id) {
  return call('load', { p_id: player(id) })
}
export async function commitPlayer(id, rev, state, card, evidence = null, replacementHash = null) {
  let packet = null
  if (evidence !== null) {
    if (!Object.hasOwn(record(evidence), 'data') || evidence.data === undefined) input()
    packet = { id: str(evidence.id), kind: str(evidence.kind, 64), data: evidence.data }
  }
  return call('commit', {
    p_id: player(id), p_rev: integer(rev, 0, 2147483646), p_state: record(state), p_card: record(card),
    p_evidence: packet, p_hash: replacementHash === null ? null : str(replacementHash),
  })
}
export async function creatorTrail(token) {
  if(typeof token!=='string'||!/^0x[0-9a-f]{64}$/.test(token))input()
  return call('trail',{p_token:token})
}
export async function recentDiscoveries() {
  return call('discoveries', {})
}
export async function recentMarket() {
  return call('market', {})
}
export async function proof(id) {
  return call('proof', { p_id: str(id) })
}
export async function cards(ids) {
  if (!Array.isArray(ids) || ids.length > 50) input()
  if (!ids.length) return []
  return call('cards', { p_ids: [...new Set(ids.map(player))] })
}
export async function leaderboard(season, limit = 20) {
  return call('leaderboard', { p_season: str(season, 128), p_limit: count(limit) })
}
export async function defenders(id, limit = 12) {
  return call('defenders', { p_id: player(id), p_limit: count(limit) })
}
export async function reserve(key, limit, periodSecs) {
  return (await call('reserve', { p_key: str(key), p_cap: integer(limit, 1, 2147483647), p_period: ttl(periodSecs) })) === true
}
export async function cacheGet(key) {
  return call('cache_get', { p_key: str(key) })
}
export async function cacheSet(key, json, ttlSecs) {
  if (json === undefined) input()
  return call('cache_set', { p_key: str(key), p_data: json, p_ttl: ttl(ttlSecs) })
}
export async function content(key) {
  return call('content', { p_key: str(key) })
}
