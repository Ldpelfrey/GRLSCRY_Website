/* GRLS CRY · Run to Sunbar: the rules of the game. No drawing, no sound, no clock of its own.
   The page plays through this file (window.GCSim) and api/scores.js replays a sent-in run through the same file,
   so both reach the same score. Only + - * / and Math.sqrt are used: those give the same bits in every browser.
   Raise VERSION whenever a change here could change a score; the server turns away runs from another version. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else root.GCSim = make();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';

const VERSION = 1, HZ = 120, DT = 1 / HZ;
const CLOCK = 150;                                   // seconds for the whole run, all four levels
const SPEED = [100, 110, 120, 130];                  // px a second on a full tank, one per level
const WALK = 22, RUSH = 30, FLAP = 25;               // how fast walkers, chasers and birds come at you
const JUMP = 310, GRAVITY = 950, HOP = 243, CUT = 150; // let go early and the rise is cut to CUT, from HOP on: 0.07 to 0.17 s of hold is the whole range
const STOP = 1.25, SAFE = 0.8, STAR = 6;             // seconds: stopped by a fan or bird, safe after it, headphones on
const USB_PTS = 10, STREAK = 10, MAX_MULT = 4, SEC_PTS = 50;
const ROOF = 34, HIGH = 66;                          // height of a train roof or low ledge, and of the ledge above it

/* ---------- levels: [gap since the last thing, what, extra] ---------- */
const PLAN = [
  [ // 1 the warm-up: one new thing at a time
    [310, 'fan'], [120, 'row', 4], [110, 'fan'], [90, 'donut'], [90, 'roof', 190], [120, 'fan'], [130, 'walk'], [100, 'row', 4],
    [90, 'roof', 210, 'fan'], [100, 'donut'], [90, 'high'], [130, 'pair'], [130, 'pair'],
  ],
  [ // 2 last mile: birds. Stay down for low ones, hop short under high ones
    [220, 'fan'], [150, 'bird'], [130, 'flock', 3], [100, 'donut'], [110, 'hopbird'], [130, 'roof', 190, 'fan'], [120, 'under'], [110, 'donut'],
    [110, 'gate'], [110, 'phones', 13], [80, 'crowd', 4], [120, 'under'], [110, 'rush'], [100, 'donut'], [110, 'gate'], [120, 'pair'],
  ],
  [ // 3 the line: the queue outside Sunbar, hop after hop
    [200, 'pair'], [120, 'rush'], [110, 'flock', 2], [90, 'donut'], [100, 'queue', 4], [100, 'roof', 180, 'bird'], [100, 'donuthigh'], [100, 'roof', 150, 'fan', 'phones'],
    [50, 'crowd', 4], [120, 'under'], [90, 'donut'], [100, 'hopbird'], [120, 'queue', 4], [120, 'trio'],
  ],
  [ // 4 decadence: ledges two high, everything faster
    [230, 'fan'], [130, 'ledges', 260], [120, 'rush'], [110, 'donut'], [110, 'under'], [140, 'trio'], [130, 'ledges', 290, 'bird'], [110, 'donut'],
    [120, 'gate'], [110, 'rush'], [120, 'donuthigh'], [120, 'ledges', 300, 'phones'], [60, 'crowd', 6], [130, 'under'], [130, 'trio'],
  ],
];
const TAIL = [170, 170, 330, 300];                   // clear road before the end of each level

function build(i) {
  const E = [], R = [], v = SPEED[i];
  let x = 0, id = 0;
  const put = o => { o.id = id++; E.push(o); };
  const usb = (a, y) => put({ t: 'usb', x: a, y });
  const fan = (a, mode, start) => put({ t: 'fan', x: start || a, mode: mode || 'stand', look: id * 7 % 3 });
  const bird = (a, y) => put({ t: 'bird', x: a + 420 * FLAP / (v + FLAP), y });
  const arc = (a, up) => { usb(a - 18, 34 + up); usb(a, 46 + up * 1.06); usb(a + 18, 34 + up); };
  const row = (a, n, y) => { for (let j = 0; j < n; j++) usb(a + j * 18, y); };
  const walk = a => fan(a, 'walk', a + 420 * WALK / (v + WALK));
  const below = (k, a) => { if (k === 'fan') fan(a); else if (k === 'walk') walk(a); };
  for (const [gap, kind, n, extra, more] of PLAN[i]) {
    x += gap;
    if (kind === 'fan') { fan(x); arc(x, 0); }
    else if (kind === 'high') { fan(x); arc(x, 30); }
    else if (kind === 'pair') { fan(x); fan(x + 13); arc(x + 6, 0); x += 13; }
    else if (kind === 'trio') { fan(x); fan(x + 13); fan(x + 26); arc(x + 13, 14); x += 26; }
    else if (kind === 'walk') walk(x);
    else if (kind === 'rush') fan(x, 'rush', x + 230 * RUSH / (v + RUSH));
    else if (kind === 'row') { row(x, n, 13); x += (n - 1) * 18; }
    else if (kind === 'donut') put({ t: 'donut', x, y: 13 });
    else if (kind === 'donuthigh') put({ t: 'donut', x, y: 62 });
    else if (kind === 'phones') put({ t: 'phones', x, y: n });
    else if (kind === 'bird') { bird(x, 54); row(x - 27, 4, 13); x += 27; }
    else if (kind === 'hopbird') { fan(x); arc(x, 0); bird(x + 76, 54); x += 76; }
    else if (kind === 'under') { fan(x); arc(x, 0); bird(x, 84); }
    else if (kind === 'flock') { for (let j = 0; j < n; j++) bird(x + j * 62, 54); row(x - 20, Math.round(n * 62 / 18), 13); x += (n - 1) * 62; }
    else if (kind === 'gate') { bird(x, 54); fan(x + 62); arc(x + 62, 0); bird(x + 124, 54); x += 124; }
    else if (kind === 'queue') { for (let j = 0; j < n; j++) { fan(x + j * 104); if (j % 2) fan(x + 13 + j * 104); arc(x + (j % 2 ? 6 : 0) + j * 104, 0); } x += (n - 1) * 104 + 13; }
    else if (kind === 'roof') {
      R.push({ x, w: n, y: ROOF });
      for (let a = x + 34; a <= x + n - 12; a += 18) usb(a, ROOF + 13);
      if (extra === 'bird') { bird(x + n * 0.6, ROOF + 54); fan(x + n * 0.6); } else below(extra, x + n * 0.55);
      if (more === 'phones') put({ t: 'phones', x: x + n + 14, y: ROOF + 13 });
      x += n;
    } else if (kind === 'ledges') {
      R.push({ x, w: n, y: ROOF }); R.push({ x: x + 90, w: n - 130, y: HIGH });
      usb(x + 34, ROOF + 13); usb(x + 52, ROOF + 13); usb(x + 70, ROOF + 13);
      for (let a = x + 116; a <= x + n - 50; a += 15) usb(a, HIGH + 13);
      fan(x + n * 0.4); fan(x + n * 0.75);
      if (extra === 'bird') bird(x + n * 0.62, HIGH + 54);
      if (extra === 'phones') put({ t: 'phones', x: x + n - 30, y: HIGH + 13 });
      x += n;
    } else if (kind === 'crowd') {
      for (let j = 0; j < n; j++) { fan(x + 30 + j * 96); fan(x + 43 + j * 96); if (j) arc(x - 11 + j * 96, j % 2 ? 0 : 14); }
      x += 43 + (n - 1) * 96;
    }
  }
  E.sort((a, b) => a.x - b.x || a.id - b.id);
  return { ents: E, roofs: R, len: Math.round(x + TAIL[i]) };
}
const LEVELS = PLAN.map((_, i) => build(i));
const LEN = LEVELS.map(l => l.len), TOTAL = LEN.reduce((a, b) => a + b, 0);

/* ---------- a run ---------- */
function load(G, i) {
  G.lvl = i; G.len = LEN[i]; G.roofs = LEVELS[i].roofs;
  G.ents = LEVELS[i].ents.map(e => Object.assign({}, e));
  Object.assign(G.p, { x: 0, y: 0, vy: 0, air: false, stop: 0, safe: 0, late: 0 });
}
function newRun(lvl) {
  const G = { tick: 0, held: false, buf: 0, over: '', score: 0, bonus: 0, usb: 0, streak: 0, bestStreak: 0, stops: 0, donuts: 0, ev: [],
    p: { energy: 1, star: 0 } };
  load(G, lvl || 0);
  return G;
}
const secondsLeft = G => Math.max(0, CLOCK - G.tick * DT);
const mult = G => Math.min(MAX_MULT, 1 + Math.floor(G.streak / STREAK));
const speed = G => G.p.stop > 0 ? 0 : SPEED[G.lvl] * (0.58 + 0.42 * Math.sqrt(G.p.energy));
const progress = G => { let a = 0; for (let i = 0; i < G.lvl; i++) a += LEN[i]; return (a + Math.min(G.p.x, G.len)) / TOTAL; };

function roofUnder(G, y) {
  const x = G.p.x;
  for (const r of G.roofs) if (r.y === y && x > r.x - 7 && x < r.x + r.w + 7) return true;
  return false;
}
function over(G, kind) {
  G.over = kind;
  if (kind !== 'lose') { G.bonus = Math.floor(secondsLeft(G)) * SEC_PTS; G.score += G.bonus; }
  G.ev.push({ k: 'over' });
}
function halt(G, k, e) {
  const p = G.p;
  const was = mult(G);
  e.done = true; p.stop = STOP; p.why = k; G.stops++; G.streak = 0;
  if (k === 'fan') { e.x = p.x + 12; e.pic = STOP; }
  G.ev.push({ k, x: p.x, y: p.y, was });
}

/* one tick (1/120 s). `held` = the one button is down. What happened is left in G.ev for the page to draw and play. */
function step(G, held) {
  if (G.over) return;
  const p = G.p;
  G.tick++;
  if (held && !G.held) G.buf = 0.12; else G.buf = Math.max(0, G.buf - DT);
  G.held = held;
  if (G.tick >= CLOCK * HZ) return over(G, 'lose');
  p.energy = Math.max(0, p.energy - DT / 24);
  p.safe = Math.max(0, p.safe - DT);
  p.star = Math.max(0, p.star - DT);
  p.late = Math.max(0, p.late - DT);
  if (p.stop > 0) { p.stop -= DT; if (p.stop <= 0) { p.stop = 0; p.safe = SAFE; G.ev.push({ k: 'go' }); } }
  else if (G.buf > 0 && (!p.air || p.late > 0)) { p.vy = JUMP; p.air = true; p.late = 0; G.buf = 0; G.ev.push({ k: 'jump', x: p.x, y: p.y }); }
  if (p.air) {
    if (!held && p.vy > CUT && p.vy <= HOP) p.vy = CUT;
    const y0 = p.y;
    p.vy -= GRAVITY * DT; p.y += p.vy * DT;
    let floor = p.y <= 0 ? 0 : -1;
    if (p.vy <= 0) for (const y of [ROOF, HIGH]) if (y0 >= y && p.y <= y && roofUnder(G, y)) floor = y;
    if (floor >= 0) { p.y = floor; p.vy = 0; p.air = false; G.ev.push({ k: 'land', x: p.x, y: floor }); }
  } else if (p.y > 0 && !roofUnder(G, p.y)) { p.air = true; p.vy = 0; p.late = 0.1; }
  p.x += speed(G) * DT;
  for (const e of G.ents) {
    const dx = e.x - p.x;
    if (dx < -80) continue;
    if (dx > 440) break;
    if (e.t === 'usb' && !e.got && !e.gone && dx < -11) { e.gone = true; const was = mult(G); G.streak = 0; if (was > mult(G)) G.ev.push({ k: 'miss', x: p.x, y: p.y, was }); }
    if (e.t === 'fan') {
      if (e.pic > 0) { e.pic -= DT; continue; }
      if (e.done) continue;
      if (e.mode === 'walk' && dx < 420) e.x -= WALK * DT;
      if (e.mode === 'rush') { if (dx < 230) e.act = true; if (e.act) e.x -= RUSH * DT; }
      if (dx < 9 && dx > -9 && p.y < 20) {
        if (p.star > 0) { e.done = true; e.past = true; G.ev.push({ k: 'past', x: e.x }); }
        else if (p.safe <= 0 && p.stop <= 0) halt(G, 'fan', e);
      }
    } else if (e.t === 'bird') {
      if (e.done) continue;
      if (dx < 420) e.x -= FLAP * DT;
      if (dx < 11 && dx > -11 && p.y + 36 > e.y - 7 && p.y < e.y + 5) {
        if (p.star > 0) { e.done = true; e.past = true; G.ev.push({ k: 'past', x: e.x }); }
        else if (p.safe <= 0 && p.stop <= 0) halt(G, 'bird', e);
      }
    } else if (!e.got && dx < 11 && dx > -11 && p.y < e.y + 7 && p.y + 30 > e.y - 7) {
      e.got = true;
      if (e.t === 'usb') {
        const m = mult(G); G.usb++; G.streak++; if (G.streak > G.bestStreak) G.bestStreak = G.streak;
        G.score += USB_PTS * m; G.ev.push({ k: 'usb', x: e.x, y: e.y, pts: USB_PTS * m, up: mult(G) > m ? mult(G) : 0 });
      } else if (e.t === 'donut') { p.energy = Math.min(1, p.energy + 0.5); G.donuts++; G.ev.push({ k: 'donut', x: e.x, y: e.y }); }
      else { p.star = STAR; G.ev.push({ k: 'phones', x: e.x, y: e.y }); }
    }
  }
  if (p.x >= G.len) {
    if (G.lvl < LEVELS.length - 1) { load(G, G.lvl + 1); G.ev.push({ k: 'level' }); }
    else over(G, G.usb ? 'win' : 'nousb');
  }
}

/* ---------- a run as text: the ticks where the button went down or up, as gaps in base 36 ---------- */
const pack = t => t.map((v, i) => (v - (i ? t[i - 1] : 0)).toString(36)).join('.');
function unpack(s) {
  if (typeof s !== 'string' || s.length > 12000 || !/^([0-9a-z]{1,4}(\.[0-9a-z]{1,4})*)?$/.test(s)) return null;
  const out = []; let at = 0;
  if (s) for (const g of s.split('.')) { const n = parseInt(g, 36); if (n < 1) return null; at += n; if (at > CLOCK * HZ) return null; out.push(at); }
  return out;
}
function replay(ticks) {
  const G = newRun(0); let held = false, n = 0;
  while (!G.over) {
    if (ticks[n] === G.tick + 1) { held = !held; n++; }
    step(G, held); G.ev.length = 0;
  }
  return G;
}

return { VERSION, HZ, DT, CLOCK, STAR, STOP, STREAK, MAX_MULT, SEC_PTS, ROOF, HIGH, LEVELS, LEN, TOTAL, newRun, step, secondsLeft, mult, speed, progress, pack, unpack, replay };
});
