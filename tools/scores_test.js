#!/usr/bin/env node
/* Tests for api/scores.js against the in-memory store:  node tools/scores_test.js */
process.env.PLAY_STORE = 'memory'; process.env.ADMIN_SECRET = 'test-secret';
const SIM = require('../play/sim.js'), h = require('../api/scores.js'), store = require('../api/_store.js'), rate = require('../api/_rate.js');
let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + n, c ? '' : x); };
const call = (method, body, headers = {}) => new Promise(done => { const r = { h: {}, setHeader(k, v) { this.h[k] = v; }, status(c) { this.c = c; return this; }, json(o) { done({ c: this.c, ...o }); } }; h({ method, body, headers }, r); });
/* a player who taps before each thing in the way, a little early or late depending on the seed */
function play(seed) {
  let s = seed * 7919 + 1; const rnd = () => (s = s * 48271 % 2147483647) / 2147483647;
  const G = SIM.newRun(0), T = []; let held = false, until = 0;
  while (!G.over) {
    const p = G.p, near = G.ents.find(e => (e.t === 'fan') && !e.done && !e.past && e.x > p.x && e.x - p.x < 34 + rnd() * 10);
    let want = G.tick < until; if (!want && near && !p.air) { until = G.tick + 20 + Math.floor(rnd() * 14); want = true; }
    if (want !== held) { held = want; T.push(G.tick + 1); }
    SIM.step(G, held); G.ev.length = 0;
  }
  return { run: SIM.pack(T), score: G.score, over: G.over };
}
(async () => {
  const V = SIM.VERSION, post = (name, run, v = V, x = {}) => call('POST', { name, run, v }, x);
  const A = play(1), B = play(2), C = play(3);
  ok('three runs give points', A.score > 0 && B.score > 0 && C.score > 0, [A.score, B.score, C.score]);
  let r = await call('GET'); ok('empty board', r.c === 200 && r.top.length === 0 && r.total === 0, r);
  r = await post(' jay  dee ', A.run); ok('score comes from the replay', r.c === 200 && r.score === A.score && r.rank === 1 && r.top[0].name === 'JAY DEE', r);
  r = await post('MIA', A.run); ok('same run twice is refused', r.c === 409, r);
  r = await call('POST', { name: 'CHEAT', run: B.run, v: V, score: 999999 }); ok('a score sent by the browser is ignored', r.score === B.score, r);
  const lo = A.score < C.score ? A : C; r = await post('JAY DEE', C.run); ok('a name keeps its best', r.best === Math.max(A.score, C.score) && r.total === 2, r);
  for (const [n, run, v, c] of [['', C.run, V, 422], ['ABCDEFGHIJKLM', C.run, V, 422], ['<B>X</B>', C.run, V, 422], ['ÉMILE', C.run, V, 422], ['OK', 'zz!!', V, 400], ['OK', '', V, 400], ['OK', 'a'.repeat(12001), V, 400], ['OK', null, V, 400], ['OK', C.run, V + 1, 409]]) {
    rate._reset(); r = await post(n, run, v); ok(`refused (${c}): ${JSON.stringify(n)} ${String(run).slice(0, 6)} v${v}`, r.c === c, r);
  }
  const R = s => s.replace(/[A-Z]/g, c => String.fromCharCode((c.charCodeAt(0) - 52) % 26 + 65));
  for (const w of ['SHPX', 'S.H.P.X', 'SHHPX LBH', 'A1TTRE', 'NFF', 'PHAG']) ok('blocked name ' + w, h.rude(R(w)) || w === 'A1TTRE' && h.rude('N1GGER'));
  for (const w of ['CASSIE', 'DJ BASS', 'SCOTT', 'COCKTAIL', 'GRAPE', 'DICKSON', 'KANSAS', 'MISSY 99', 'GRLS CRY', 'TITAN', 'ANALOG', 'ESSEX', 'ASSASSIN', 'LIVVIEP', 'DJ 808', 'RAVE BABE']) ok('allowed name ' + w, !h.rude(w));
  rate._reset(); for (let i = 0; i < 12; i++) await post('OK', 'zz!!'); r = await post('OK', 'zz!!'); ok('13th post in 10 minutes waits', r.c === 429, r);
  rate._reset(); r = await call('DELETE', { name: 'CHEAT' }); ok('delete needs the password', r.c === 401, r);
  r = await call('DELETE', { name: 'cheat' }, { 'x-admin-secret': 'test-secret' }); ok('delete works', r.c === 200, r); r = await call('GET'); ok('and the name is gone', r.total === 1, r);
  r = await call('PUT'); ok('other methods refused', r.c === 405, r);
  const real = store.run; store.run = async () => { throw new Error('down'); }; r = await call('GET'); ok('store down: 503, no crash', r.c === 503, r); store.run = real;
  console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
