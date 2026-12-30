// api/_store.js — the scoreboard's storage: Upstash Redis over its REST address.
// Without the two Upstash variables there is no storage and ready() is false.
// PLAY_STORE=memory (set by tools/play_dev.js only) keeps scores in memory for local testing.

const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';
const MEMORY = process.env.PLAY_STORE === 'memory';

const sets = new Map(), keys = new Map();
const sorted = k => [...(sets.get(k) || new Map())].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? 1 : -1));
const local = {
  ZADD(k, gt, score, m) { const s = sets.get(k) || new Map(); sets.set(k, s); if (!s.has(m) || +score > s.get(m)) s.set(m, +score); return 1; },
  ZREVRANGE(k, a, b) { return sorted(k).slice(+a, +b + 1).flatMap(([m, s]) => [m, String(s)]); },
  ZREVRANK(k, m) { const i = sorted(k).findIndex(e => e[0] === m); return i < 0 ? null : i; },
  ZSCORE(k, m) { const s = sets.get(k); return s && s.has(m) ? String(s.get(m)) : null; },
  ZCARD(k) { return sorted(k).length; },
  ZREM(k, m) { const s = sets.get(k); return s && s.delete(m) ? 1 : 0; },
  SET(k, v) { if (keys.has(k)) return null; keys.set(k, v); return 'OK'; },
  DEL(k) { return keys.delete(k) ? 1 : 0; },
};

// Run several commands in one request. Returns their results in order, or throws.
async function run(cmds) {
  if (MEMORY) return cmds.map(([c, ...a]) => local[c](...a));
  const r = await fetch(URL_.replace(/\/$/, '') + '/pipeline', { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' }, body: JSON.stringify(cmds), signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error('store ' + r.status);
  return (await r.json()).map(x => { if (x.error) throw new Error('store: ' + x.error); return x.result; });
}

module.exports = { run, ready: () => MEMORY || !!(URL_ && TOKEN), _reset: () => { sets.clear(); keys.clear(); } };
