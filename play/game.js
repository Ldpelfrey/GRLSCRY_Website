/* GRLS CRY · Run to Sunbar: the picture, the sound and the menus. The rules live in sim.js. All art is drawn in code.
   Debug flags: ?sheet=1 (sprite sheet) ?lvl=2 (start level) ?ts=4 (time scale) ?end=win|nousb|lose ?card=1 (link-preview art)
   ?run=<text> plays a saved run back, ?at=<seconds> starts it part way in. Runs from any of these are never sent to the scoreboard. */
(() => {
'use strict';
const SIM = window.GCSim;
const cv = document.getElementById('g'), cx = cv.getContext('2d');
const Q = new URLSearchParams(location.search);
const TAU = Math.PI * 2, PI = Math.PI;
const INK = '#0b0820', OL = '#1a0f2b', CREAM = '#f2e3c8', PINK = '#ff5aa0', GOLD = '#ffcf7a', RED = '#ff4d5e';
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- seeded random ---------- */
let seed = 1;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const rint = (a, b) => a + Math.floor(rnd() * (b - a + 1));

/* ---------- colour ---------- */
const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const shade = (c, f) => toHex(hex(c).map(v => v * f));
const mix = (a, b, t) => { const x = hex(a), y = hex(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };

/* ---------- pixel buffer for sprites ---------- */
class Buf {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Array(w * h).fill(null); }
  get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.d[y * this.w + x]; }
  set(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); }
  limb(x0, y0, x1, y1, t, c) {
    const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) * 2 || 1, o = (t - 1) / 2;
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + (x1 - x0) * i / n - o), y = Math.round(y0 + (y1 - y0) * i / n - o);
      this.rect(x, y, t, t, c);
    }
  }
  stamp(rows, x, y, pal) {
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = pal[r[i]]; if (c) this.set(x + i, y + j, c); } });
  }
  /* draw another buffer on top, with a dark edge where it overlaps what is already there */
  over(t) {
    const N = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) {
      if (!t.get(x, y)) continue;
      for (const [dx, dy] of N) if (!t.get(x + dx, y + dy) && this.get(x + dx, y + dy)) this.set(x + dx, y + dy, OL);
    }
    for (let i = 0; i < t.d.length; i++) if (t.d[i]) this.d[i] = t.d[i];
  }
  outline(c) {
    const add = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (this.get(x, y)) continue;
      if (this.get(x + 1, y) || this.get(x - 1, y) || this.get(x, y + 1) || this.get(x, y - 1)) add.push(y * this.w + x);
    }
    add.forEach(i => this.d[i] = c);
    return this;
  }
  canvas() {
    const c = document.createElement('canvas'); c.width = this.w; c.height = this.h;
    const g = c.getContext('2d');
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const p = this.d[y * this.w + x]; if (p) { g.fillStyle = p; g.fillRect(x, y, 1, 1); }
    }
    return c;
  }
}
const sprite = (rows, pal, pad = 1) => {
  const b = new Buf(rows[0].length + pad * 2, rows.length + pad * 2); b.stamp(rows, pad, pad, pal); return b.outline(OL).canvas();
};

/* ---------- characters: one rig, many fits ---------- */
const HEAD_M = [
  '....hhhhhh..',
  '..hhHHHHhhh.',
  '.hhHhhhhhss.',
  '.hhhhhhssss.',
  'hhhhhhssbbs.',
  'hhhhdssseSs.',
  'hhh.dsssssss',
  '.hh..sssmmm.',
  '.....dssmss.',
  '.....ddsss..',
  '......dss...'];
const HEAD_M_SHADES = HEAD_M.map((r, i) => i === 4 ? 'hhhhhhsssss.' : i === 5 ? 'hhhhggggwgg.' : i === 6 ? 'hhh.dssgggss' : r);
const HEAD_F = [
  '...hhhhhh...',
  '..hhHHHHhh..',
  '.hhHhhhhhhh.',
  '.hhhhhhhsss.',
  '.hhhhhsssss.',
  '.hhhhssseSs.',
  '.hhhhsssssss',
  '.hhhhsssrrs.',
  '.hhhhdssss..',
  '.hhhh.dss...',
  '.hhhh..ss...'];
const SKIN = '#e2a878';
const FITS = [
  { name: 'RUN KIT', ref: 'Dec 27 run footage IMG_5057, IMG_5071', top: '#1b1822', sleeve: 'long', sleeveCol: '#f1efe9', shoulder: '#1b1822', vest: '#c3c8d2', strap: '#d8323f', bottoms: 'shorts', bot: '#1b1822', under: '#8f929e', socks: '#f4f2ee', shoes: '#f4f2ee' },
  { name: 'STRIPED POLO', ref: 's01 s02 s03 s05 s07', top: '#8f927f', stripes: '#5c6157', sleeve: 'short', sleeveCol: '#8f927f', cuff: '#1c2238', collar: '#1c2238', bottoms: 'pants', bot: '#2a2433', shoes: '#efe9df' },
  { name: 'GRLS CRY JERSEY', ref: 's04 s06 s08 s10 s13', top: '#15131c', sleeve: 'short', sleeveCol: '#15131c', cuff: '#f4efe6', collar: '#f4efe6', logo: true, bottoms: 'pants', bot: '#23202b', shoes: '#efe9df' },
  { name: 'BLACK TANK + SHADES', ref: 's16 s19', top: '#121016', sleeve: 'none', tank: true, shades: true, belt: '#c9ccd6', bottoms: 'pants', bot: '#27304a', shoes: '#15131c' },
];
const FANS = [
  { fem: true, hair: '#f0c35a', skin: '#f1c7a4', top: '#e0457f', shoes: '#f4efe6' },
  { fem: true, hair: '#5a2f24', skin: '#c98d62', top: '#f2e3c8', shoes: '#15131c' },
  { fem: true, hair: '#17121d', skin: '#8f5d3f', top: '#9d86d9', shoes: '#f4efe6' },
];
const CW = 32, CH = 40, GROUND = 38;      // sprite cell; row 38 is the sole

function drawDude(o, pose) {
  const B = new Buf(CW, CH), fem = !!o.fem, skin = o.skin || SKIN, far = c => shade(c, 0.7);
  const lean = pose.lean || 0, TL = 6, LT = fem ? 2 : 3;
  const legs = pose.legs.map(([a, k]) => {
    const kx = Math.sin(a) * TL, ky = Math.cos(a) * TL, s = a - k;
    return { kx, ky, fx: kx + Math.sin(s) * TL, fy: ky + Math.cos(s) * TL, s };
  });
  const hipX = 15, hipY = 36 - Math.max(...legs.map(l => l.fy)) - (pose.hop || 0);
  const top = Math.round(hipY) - 10;                       // first shirt row
  const hx = hipX - 6 + lean + (fem ? 0 : 1), hy = top - 10;
  const shX = hipX + lean, shY = top + 2;

  const leg = (b, l, isFar) => {
    const c = v => isFar ? far(v) : v;
    const thigh = o.bottoms === 'pants' ? o.bot : fem ? skin : o.bot, shin = o.bottoms === 'pants' ? o.bot : skin;
    const kx = hipX + l.kx, ky = hipY + l.ky, fx = hipX + l.fx, fy = hipY + l.fy;
    b.limb(hipX, hipY, kx, ky, LT, c(thigh));
    if (o.bottoms === 'shorts' && !fem) b.limb(hipX + l.kx * 0.7, hipY + l.ky * 0.7, kx, ky, LT, c(o.under || skin));
    b.limb(kx, ky, fx, fy, LT, c(shin));
    if (o.socks) b.limb(kx + (fx - kx) * 0.65, ky + (fy - ky) * 0.65, fx, fy, LT, c(o.socks));
    const X = Math.round(fx), Y = Math.round(fy);
    if (l.s < -0.85) { b.rect(X - 2, Y - 1, 3, 4, c(o.shoes)); }                      // kicked back: shoe points down
    else { b.rect(X - 1, Y, 5, 2, c(o.shoes)); b.rect(X - 1, Y + 2, 5, 1, c(fem ? o.shoes : '#f4efe6')); }
  };
  const arm = (b, [a, e], isFar) => {
    const c = v => isFar ? far(v) : v, UL = 5;
    const ex = shX + Math.sin(a) * UL, ey = shY + Math.cos(a) * UL;
    const wx = ex + Math.sin(a + e) * UL, wy = ey + Math.cos(a + e) * UL;
    const sl = o.sleeve, up = sl === 'none' || fem ? skin : o.sleeveCol;
    b.limb(shX, shY, ex, ey, 2, c(up));
    if (o.shoulder) b.limb(shX, shY, shX + (ex - shX) * 0.4, shY + (ey - shY) * 0.4, 2, c(o.shoulder));
    if (sl === 'short') {
      b.limb(shX + (ex - shX) * 0.6, shY + (ey - shY) * 0.6, ex, ey, 2, c(skin));
      if (o.cuff) b.limb(shX + (ex - shX) * 0.5, shY + (ey - shY) * 0.5, shX + (ex - shX) * 0.6, shY + (ey - shY) * 0.6, 2, c(o.cuff));
    }
    b.limb(ex, ey, wx, wy, 2, c(sl === 'long' ? o.sleeveCol : skin));
    if (sl === 'long') b.rect(Math.round(wx), Math.round(wy), 2, 2, c(skin));
    if (pose.phone && !isFar) { const X = Math.round(wx), Y = Math.round(wy); b.rect(X, Y - 4, 3, 5, '#17121d'); b.rect(X + 1, Y - 3, 1, 3, '#9fe8ff'); }
    if (pose.peace && !isFar) { const X = Math.round(wx), Y = Math.round(wy); b.set(X, Y - 2, skin); b.set(X + 2, Y - 2, skin); b.set(X, Y - 1, skin); b.set(X + 2, Y - 1, skin); }
  };

  arm(B, pose.arms[1], true);
  leg(B, legs[1], true);
  if (fem) B.rect(hx + 1, hy + 10, 4, 7, shade(o.hair, 0.8));
  // torso
  for (let r = 0; r < 8; r++) {
    const xo = Math.round(lean * (1 - r / 10)), y = top + r;
    for (let i = 0; i < 7; i++) {
      let c = o.stripes && r % 2 ? o.stripes : o.top;
      if (i === 0) c = shade(c, 0.78);
      if (o.tank && r < 2 && (i === 0 || i === 6)) c = skin;
      if (fem && r > 3 && (i === 0 || i === 6)) continue;
      if (fem && r < 2 && (i < 1 || i > 5)) c = skin;
      B.set(12 + xo + i, y, c);
    }
    if (o.collar && r === 0) B.rect(14 + xo, y, 4, 1, o.collar);
    if (o.logo && r === 3) B.rect(16 + xo, y, 2, 1, '#f4efe6');
    if (o.vest && r < 7) { B.rect(13 + xo, y, 2, 1, o.vest); B.rect(17 + xo, y, 1, 1, o.vest); if (r === 2 || r === 5) B.rect(15 + xo, y, 2, 1, o.strap); }
  }
  if (!fem) {
    B.rect(12, top + 8, 7, 3, o.bot); B.rect(12, top + 8, 1, 3, shade(o.bot, 0.78));
    if (o.belt) { B.rect(12, top + 8, 7, 1, o.belt); B.set(17, top + 8, '#ffffff'); B.set(14, top + 8, shade(o.belt, 0.7)); }
  }
  const T = new Buf(CW, CH); leg(T, legs[0], false); B.over(T);
  if (fem) for (let r = 0; r < 6; r++) { const w = 7 + Math.min(4, r + 1), x = 12 - Math.floor((w - 7) / 2); B.rect(x, top + 8 + r, w, 1, r === 5 ? shade(o.top, 0.8) : o.top); B.set(x, top + 8 + r, shade(o.top, 0.75)); }
  const Hd = new Buf(CW, CH);
  Hd.stamp(fem ? HEAD_F : o.shades ? HEAD_M_SHADES : HEAD_M, hx, hy, fem
    ? { h: o.hair, H: mix(o.hair, '#ffffff', 0.35), s: skin, d: shade(skin, 0.82), e: '#2a1a2e', S: skin, r: '#d8456f' }
    : { h: '#2b1c19', H: '#5a4036', s: skin, d: shade(skin, 0.8), e: '#1d1420', S: skin, m: '#24150f', b: '#2b1c19', g: '#0b0a10', w: '#8fa3c7' });
  if (o.phones) {
    const top2 = '#f4f2ee', cup = '#38d3f2';
    Hd.rect(hx + 3, hy - 1, 5, 1, top2); Hd.rect(hx + 1, hy, 2, 1, top2); Hd.rect(hx + 8, hy, 2, 1, top2); Hd.rect(hx + 1, hy + 1, 1, 3, top2);
    Hd.rect(hx + 1, hy + 4, 4, 5, cup); Hd.rect(hx + 2, hy + 5, 2, 3, '#0d5f78'); Hd.set(hx + 1, hy + 4, '#c9f6ff');
  }
  B.over(Hd);
  const A = new Buf(CW, CH); arm(A, pose.arms[0], false); B.over(A);
  return B.outline(o.edge || OL).canvas();
}

const legPose = ph => [0.15 + 0.85 * Math.sin(ph), 0.25 + 1.3 * Math.pow(Math.max(0, Math.cos(ph)), 1.5)];
const runPose = (i, n, extra) => {
  const ph = i / n * TAU, s = Math.sin(ph);
  return Object.assign({ legs: [legPose(ph), legPose(ph + PI)], arms: [[-0.95 * s, 1.35], [0.95 * s, 1.35]], lean: 1 }, extra);
};
const POSE = {
  stand: { legs: [[0.12, 0], [-0.12, 0]], arms: [[0.1, 0.25], [-0.1, 0.25]] },
  up: { legs: [[1.05, 1.5], [-0.35, 0.9]], arms: [[1.75, 0.95], [-1.0, 0.9]], lean: 1 },
  down: { legs: [[0.55, 0.5], [-0.5, 0.35]], arms: [[1.5, 0.7], [-1.6, 0.4]], lean: 1 },
  peace: { legs: [[0.12, 0], [-0.12, 0]], arms: [[1.8, 1.1], [-0.1, 0.25]], peace: true },
  film: { legs: [[0.1, 0], [-0.1, 0]], arms: [[1.7, 0.75], [0.3, 0.5]], phone: true },
  film2: { legs: [[0.1, 0], [-0.1, 0]], arms: [[1.85, 0.75], [0.3, 0.5]], phone: true, hop: 1 },
  selfie: { legs: [[0.1, 0], [-0.1, 0]], arms: [[2.25, 0.25], [0.2, 0.4]], phone: true },
  dj: { legs: [[0.14, 0], [-0.14, 0]], arms: [[0.95, 0.55], [0.6, 0.7]], lean: 1 },
};
const RUN_N = 8;
const mkSet = o => ({
  run: Array.from({ length: RUN_N }, (_, i) => drawDude(o, runPose(i, RUN_N))),
  up: drawDude(o, POSE.up), down: drawDude(o, POSE.down), stand: drawDude(o, POSE.stand), peace: drawDude(o, POSE.peace), dj: drawDude(o, POSE.dj),
});
const mkFan = o => {
  o = Object.assign({ sleeve: 'none', bottoms: 'shorts', bot: o.top }, o);
  return {
    idle: [drawDude(o, POSE.film), drawDude(o, POSE.film2)],
    run: Array.from({ length: RUN_N }, (_, i) => drawDude(o, runPose(i, RUN_N, { arms: [[1.6, 0.6], [1.3, 0.6]], phone: true }))),
    selfie: drawDude(o, POSE.selfie),
  };
};
const DUDE = FITS.map(mkSet), FAN = FANS.map(mkFan);
const LIT = FITS.map(o => mkSet(Object.assign({ edge: '#8d7fc9' }, o)));      // lighter edge for every dark backdrop
const STARRED = FITS.map(o => mkSet(Object.assign({}, o, { phones: true, edge: '#ffe07a' })));      // headphones on

/* ---------- small sprites ---------- */
const USB = sprite(['..sSs..', '..sss..', '..sSs..', '.ppppp.', '.pPppp.', '.pPppp.', '.ppwpp.', '.ppppp.', '.ppppp.', '..ppp..'],
  { s: '#c9ccd6', S: '#ffffff', p: '#ff5aa0', P: '#ffb3d1', w: '#fff4e6' });
const DONUT = sprite(['....fffff....', '..ffwffffff..', '.fffffffwfff.', 'ffwff...fffff', 'dffff...ffwfd', 'ddffwffffffdd', 'dddffffffddd.', '.ddddddddddd.', '...ddddddd...'],
  { f: '#8a4a2b', w: '#ffe9c4', d: '#f2b04f' });
const CAM = sprite(['.kkkkk.', 'kwwwwwk', 'kwccCwk', 'kwcccwk', 'kwppcwk', 'kwppcwk', 'kwccCwk', 'kwwwwwk', '.kkkkk.'], { k: '#17121d', w: '#f4f2ee', c: '#5fd3ee', C: '#c9f6ff', p: '#ff5aa0' });
const PHONES = sprite(['...wwwwwww...', '..ww.....ww..', '.ww.......ww.', '.w.........w.', 'ccc.......ccc', 'cCc.......cCc', 'cCc.......cCc', 'cCc.......cCc', 'ccc.......ccc'], { w: '#f4f2ee', c: '#38d3f2', C: '#0d5f78' });
const BIRD = [
  sprite(['.........kk........', '........kwwk.......', '.......kwwwk.......', '..kk...kwwwwk......', '.kwwk.kwwwwwk......', 'okewwkkwgwwwwkk....', 'oowwwwwggwwwwwwkkk.', '..kwwwwwggwwwwwwwwk', '...kwwwwwwwwwwkkkk.', '....kkwwwwwwkk.....', '......kkkkkk.......'], { w: '#f4f2ee', g: '#a7a3bb', e: '#17121d', o: '#ff9a3c', k: '#17121d' }),
  sprite(['..kk...............', '.kwwkkkkkkk........', 'okewwwwwwwwkkk.....', 'oowwwwwwwwwwwwkkkk.', '..kwwwwgggwwwwwwwwk', '...kwwgwwwwgwwkkkk.', '....kkwwwwwwkk.....', '......kwwwwk.......', '......kwwwk........', '.......kwwk........', '........kk.........'], { w: '#f4f2ee', g: '#a7a3bb', e: '#17121d', o: '#ff9a3c', k: '#17121d' }),
];
const BANG = sprite(['yy', 'yy', 'yy', 'yy', '..', 'yy'], { y: '#ffe07a' });

/* ---------- 5x7 bitmap font ---------- */
const GLY = {
  A: '.XXX./X...X/X...X/XXXXX/X...X/X...X/X...X', B: 'XXXX./X...X/X...X/XXXX./X...X/X...X/XXXX.', C: '.XXX./X...X/X..../X..../X..../X...X/.XXX.',
  D: 'XXXX./X...X/X...X/X...X/X...X/X...X/XXXX.', E: 'XXXXX/X..../X..../XXXX./X..../X..../XXXXX', F: 'XXXXX/X..../X..../XXXX./X..../X..../X....',
  G: '.XXX./X...X/X..../X.XXX/X...X/X...X/.XXX.', H: 'X...X/X...X/X...X/XXXXX/X...X/X...X/X...X', I: '.XXX./..X../..X../..X../..X../..X../.XXX.',
  J: '..XXX/...X./...X./...X./...X./X..X./.XX..', K: 'X...X/X..X./X.X../XX.../X.X../X..X./X...X', L: 'X..../X..../X..../X..../X..../X..../XXXXX',
  M: 'X...X/XX.XX/X.X.X/X.X.X/X...X/X...X/X...X', N: 'X...X/XX..X/XX..X/X.X.X/X..XX/X..XX/X...X', O: '.XXX./X...X/X...X/X...X/X...X/X...X/.XXX.',
  P: 'XXXX./X...X/X...X/XXXX./X..../X..../X....', Q: '.XXX./X...X/X...X/X...X/X.X.X/X..X./.XX.X', R: 'XXXX./X...X/X...X/XXXX./X.X../X..X./X...X',
  S: '.XXXX/X..../X..../.XXX./....X/....X/XXXX.', T: 'XXXXX/..X../..X../..X../..X../..X../..X..', U: 'X...X/X...X/X...X/X...X/X...X/X...X/.XXX.',
  V: 'X...X/X...X/X...X/X...X/X...X/.X.X./..X..', W: 'X...X/X...X/X...X/X.X.X/X.X.X/XX.XX/X...X', X: 'X...X/X...X/.X.X./..X../.X.X./X...X/X...X',
  Y: 'X...X/X...X/.X.X./..X../..X../..X../..X..', Z: 'XXXXX/....X/...X./..X../.X.../X..../XXXXX',
  0: '.XXX./X...X/X..XX/X.X.X/XX..X/X...X/.XXX.', 1: '..X../.XX../..X../..X../..X../..X../.XXX.', 2: '.XXX./X...X/....X/...X./..X../.X.../XXXXX',
  3: 'XXXXX/...X./..X../...X./....X/X...X/.XXX.', 4: '...X./..XX./.X.X./X..X./XXXXX/...X./...X.', 5: 'XXXXX/X..../XXXX./....X/....X/X...X/.XXX.',
  6: '..XX./.X.../X..../XXXX./X...X/X...X/.XXX.', 7: 'XXXXX/....X/...X./..X../.X.../.X.../.X...', 8: '.XXX./X...X/X...X/.XXX./X...X/X...X/.XXX.',
  9: '.XXX./X...X/X...X/.XXXX/....X/...X./.XX..',
  ':': '...../.XX../.XX../...../.XX../.XX../.....', '.': '...../...../...../...../...../.XX../.XX..', ',': '...../...../...../...../..X../..X../.X...',
  '!': '..X../..X../..X../..X../..X../...../..X..', '?': '.XXX./X...X/....X/...X./..X../...../..X..', '-': '...../...../...../.XXX./...../...../.....',
  '+': '...../..X../..X../XXXXX/..X../..X../.....', "'": '..X../..X../...../...../...../...../.....', '/': '....X/...X./...X./..X../.X.../.X.../X....',
  '>': '.X.../..X../...X./....X/...X./..X../.X...', '<': '...X./..X../.X.../X..../.X.../..X../...X.', '%': 'XX..X/XX.X./...X./..X../.X.../.X.XX/X..XX',
  '=': '...../...../XXXXX/...../XXXXX/...../.....',
  '×': '...../...../X...X/.X.X./..X../.X.X./X...X',
  '#': '.X.X./.X.X./XXXXX/.X.X./XXXXX/.X.X./.X.X.', '_': '...../...../...../...../...../...../XXXXX', '&': '.XX../X..X./X.X../.X.../X.X.X/X..X./.XX.X',
  '·': '...../...../...../..X../...../...../.....', '(': '...X./..X../.X.../.X.../.X.../..X../...X.', ')': '.X.../..X../...X./...X./...X./..X../.X...',
};
for (const k in GLY) GLY[k] = GLY[k].split('/');
const textW = (s, sc = 1) => (String(s).length * 6 - 1) * sc;
function text(s, x, y, sc = 1, col = CREAM, align = 0, sh = INK) {
  s = String(s).toUpperCase().replace(/X(?=\d)/g, '×');
  x = Math.round(x - textW(s, sc) * align); y = Math.round(y);
  const pass = (ox, oy, c) => {
    cx.fillStyle = c;
    for (let i = 0; i < s.length; i++) {
      const g = GLY[s[i]]; if (!g) continue;
      for (let r = 0; r < 7; r++) for (let q = 0; q < 5; q++) if (g[r][q] === 'X') cx.fillRect(x + ox + (i * 6 + q) * sc, y + oy + r * sc, sc, sc);
    }
  };
  if (sh) pass(sc, sc, sh);
  pass(0, 0, col);
}

/* ---------- how each level looks (what is in it lives in sim.js) ---------- */
const LEVELS = [
  { n: 'THE WARM-UP', fit: 0, end: 'sign',
    sky: ['#211c57', '#5b3380', '#b3487b', '#ea7f55', '#ffc77e'], sun: '#ffe6a6', mtn: '#6d3f7d', mtn2: '#4f2d68', city: '#33204f', lit: 0.2,
    near: '#1c1232', walk: '#b3948f', walk2: '#9c7f7c', curb: '#5f4763', road: '#2c2040', line: '#c9a560', train: '#53406f' },
  { n: 'LAST MILE', fit: 1, end: 'sign',
    sky: ['#0f0d33', '#2f1b63', '#74297f', '#c93f78', '#f27c62'], stars: true, mtn: '#4a2a6b', mtn2: '#341d55', city: '#231643', lit: 0.4,
    near: '#130c26', walk: '#8d7488', walk2: '#79637a', curb: '#473652', road: '#211733', line: '#a98a58', train: '#433460' },
  { n: 'THE LINE', fit: 2, end: 'sunbar',
    sky: ['#05051a', '#0b0b2e', '#161042', '#2a1558', '#4f2170'], moon: '#f2e3c8', stars: true, mtn: '#211446', mtn2: '#170e33', city: '#150d2c', lit: 0.6, neon: true,
    near: '#1b1236', walk: '#5f5173', walk2: '#514462', curb: '#30263f', road: '#150f24', line: '#7d6a4c', train: '#3a2d58' },
  { n: 'DECADENCE', fit: 3, end: 'gate', desert: true,
    sky: ['#3f8fc4', '#8fb8bd', '#f3cf8d', '#f79a4e', '#e8622f'], sun: '#ffd35c', dunes: ['#e08a4c', '#c4642f', '#9c4527'], near: '#5a2620',
    walk: '#dfa463', walk2: '#c98a4c', curb: '#a8663a', road: '#8a4c30', line: '#a8663a', rock: '#b05a34',
    night: { sky: ['#04061c', '#0a1038', '#151a58', '#2b2470', '#57307c'], stars: true, dunes: ['#3a2f6b', '#291f52', '#1c143c'], near: '#0f0a26',
      walk: '#6a5684', walk2: '#58466f', curb: '#3d2f55', road: '#1f1738', line: '#3d2f55', rock: '#4c3866' } },
];
const FINAL = FITS.length - 1;

/* ---------- backdrops ---------- */
const TILE = 512;
let W = 200, H = 200, S = 2, gy = 150, base = 150, hudH = 45, safe = { t: 0, r: 0, b: 0, l: 0 };      // gy = where the ground is drawn now, base = where it rests
const BG = {};
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function skyColor(L, t) { const n = L.sky.length - 1, f = Math.max(0, Math.min(0.9999, t)) * n, i = Math.floor(f); return mix(L.sky[i], L.sky[i + 1], f - i); }
function hexPath(g, x, y, r) { g.beginPath(); for (let i = 0; i < 6; i++) { const a = PI / 6 + i * PI / 3; g[i ? 'lineTo' : 'moveTo'](Math.round(x + Math.cos(a) * r) + 0.5, Math.round(y + Math.sin(a) * r) + 0.5); } g.closePath(); }
function palm(g, x, base, h, c) {
  g.fillStyle = c;
  for (let i = 0; i < h; i++) g.fillRect(x + Math.round(Math.sin(i / h * 1.6) * 3), base - i, 2, 1);
  const tx = x + Math.round(Math.sin(1.6) * 3), ty = base - h;
  for (const [dx, dy] of [[-9, 3], [-7, -3], [-2, -6], [4, -5], [9, -1], [10, 4], [-10, 7], [6, 8]])
    for (let i = 0; i <= 10; i++) g.fillRect(Math.round(tx + dx * i / 10), Math.round(ty + dy * i / 10 + (i / 10) ** 2 * 3), 2, 1);
}
const orbOn = (g, x, y, r, col) => { g.fillStyle = col; for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); g.fillRect(x - w, y + j, w * 2, 1); } };
function crescent(g, x, y, r, col) {      // disc minus a smaller disc up and to the right
  const c = r - 2; g.fillStyle = col;
  for (let j = -r; j <= r; j++) {
    const w = Math.round(Math.sqrt(r * r - j * j)), k = j + 3;
    if (Math.abs(k) > c) { g.fillRect(x - w, y + j, w * 2, 1); continue; }
    const v = Math.round(Math.sqrt(c * c - k * k)), a = Math.min(x + w, x + 5 - v), b = x + 5 + v;
    if (a > x - w) g.fillRect(x - w, y + j, a - x + w, 1);
    if (b < x + w) g.fillRect(b, y + j, x + w - b, 1);
  }
}
const tall = () => Math.max(1, Math.min(1.7, base / 210));      // how much taller than a wide screen the sky is
function skyOn(L) {      // banded, with a dithered row between bands
  const [c, g] = mk(W, base), steps = 18;
  for (let y = 0; y < base; y++) {
    const s = y / base * steps, b = Math.floor(s);
    g.fillStyle = skyColor(L, b / steps); g.fillRect(0, y, W, 1);
    if (s - b > 0.7) { g.fillStyle = skyColor(L, (b + 1) / steps); for (let x = (y & 1); x < W; x += 2) g.fillRect(x, y, 1, 1); }
  }
  if (L.stars) for (let k = 0; k < 70; k++) { g.fillStyle = rnd() < 0.2 ? '#fff4e6' : '#8a7fc0'; g.fillRect(rint(0, W), rint(0, Math.round(base * 0.7)), 1, 1); }
  return c;
}
/* Decadence: dunes, a stone skyline and saguaros, built twice (day and night) so the level can fade from one to the other */
function buildDesert(L) {
  const o = {};
  seed = 777;
  o.sky = skyOn(L);
  const k = tall(), dh = Math.round(96 * k);
  let [c, g] = mk(TILE, dh);
  const dune = (col, base, a, n, ph) => {
    const top = x => { const u = x / TILE * TAU; return (base + a * Math.sin(u * n + ph) + a * 0.45 * Math.sin(u * (n * 2 + 1) + ph * 2)) * k; };
    for (let x = 0; x < TILE; x++) {
      const h = top(x), lee = top(x + 2) < h;      // the side facing away from the sun is darker
      g.fillStyle = lee ? shade(col, 0.86) : col; g.fillRect(x, dh - Math.round(h), 1, Math.round(h));
      g.fillStyle = mix(col, '#ffe9c4', 0.22); if (!lee) g.fillRect(x, dh - Math.round(h), 1, 1);
    }
  };
  dune(L.dunes[0], 52, 15, 2, 0.6); dune(L.dunes[1], 34, 11, 3, 2.1); dune(L.dunes[2], 18, 7, 4, 4.0);
  o.dunes = c;
  [c, g] = mk(TILE, 96);
  const n = L.near; g.fillStyle = n;
  const pillar = (x, w, h) => { for (let y = 0; y < h; y++) { const e = Math.round(Math.sin(y * 0.35 + x) * 1.2) + (y < 4 ? -2 : 0); g.fillRect(x + e, 96 - h + y, w - e + (y < 4 ? 2 : 0), 1); } };
  const saguaro = (x, h) => { g.fillRect(x, 96 - h, 5, h); g.fillRect(x - 6, 96 - h + 18, 6, 3); g.fillRect(x - 6, 96 - h + 10, 3, 9); g.fillRect(x + 5, 96 - h + 23, 6, 3); g.fillRect(x + 8, 96 - h + 13, 3, 11); };
  for (let x = 0; x < TILE; x++) { const h = 9 + Math.round(3 * Math.sin(x / TILE * TAU * 3)); g.fillRect(x, 96 - h, 1, h); }
  pillar(38, 16, 60); pillar(78, 14, 52); g.fillRect(36, 34, 58, 9); g.fillRect(40, 31, 48, 3);      // a stone arch
  saguaro(150, 46); pillar(214, 22, 40); pillar(236, 12, 26); saguaro(306, 54); pillar(372, 13, 70); saguaro(436, 40); pillar(474, 20, 32);
  o.near = c;
  return o;
}
function buildBG(i) {
  const L = LEVELS[i], o = {};
  if (L.desert) { const d = buildDesert(L); d.night = buildDesert(L.night); return d; }
  seed = 99 + i * 31;
  o.sky = skyOn(L);
  let c = o.sky, g = c.getContext('2d');
  const orb = (x, y, r, col) => orbOn(g, x, y, r, col);
  const k = tall(), sy = Math.round(base - 44 - (k - 1) * 90);
  if (L.sun) { orb(Math.round(W * 0.68), sy, Math.round(30 * k), mix(L.sun, L.sky[4], 0.55)); orb(Math.round(W * 0.68), sy, Math.round(24 * k), L.sun); }
  if (L.moon) { crescent(g, Math.round(W * 0.72), Math.round(Math.max(hudH + 23 + safe.t, base * 0.3)), 11, L.moon); }
  // mountains
  const mh = Math.round(80 * k);
  [c, g] = mk(TILE, mh);
  const ridge = (col, base, a, p) => { g.fillStyle = col; for (let x = 0; x < TILE; x++) { const t = x / TILE * TAU, h = base + a * Math.sin(t * 2 + p) + a * 0.6 * Math.sin(t * 5 + p * 2) + a * 0.25 * Math.sin(t * 11 + p * 3), z = Math.round(h * k); g.fillRect(x, mh - z, 1, z); } };
  ridge(L.mtn, 40, 14, 1); ridge(L.mtn2, 24, 9, 2.4);
  o.mtn = c;
  // skyline
  [c, g] = mk(TILE, 90);
  for (let x = 0; x < TILE;) {
    const w = rint(14, 36), h = rint(14, 50);
    if (x + w > TILE) break;
    g.fillStyle = L.city; g.fillRect(x, 90 - h, w, h);
    for (let wy = 90 - h + 3; wy < 86; wy += 5) for (let wx = x + 2; wx < x + w - 2; wx += 4) if (rnd() < L.lit) { g.fillStyle = rnd() < 0.85 ? GOLD : '#ff9ac2'; g.fillRect(wx, wy, 2, 2); }
    x += w + rint(0, 10);
  }
  for (let k = 0; k < 5; k++) palm(g, 30 + k * 100 + rint(0, 30), 90, rint(34, 54), L.city);
  o.city = c;
  // near strip: wall, palms, saguaros, lamps, neon
  [c, g] = mk(TILE, 96);
  g.fillStyle = L.near; g.fillRect(0, 82, TILE, 14);
  for (let x = 0; x < TILE; x += 32) g.fillRect(x, 78, 3, 18);
  for (let k = 0; k < 4; k++) {
    const x = 20 + k * 128 + rint(0, 40);
    if (k % 2) palm(g, x, 90, rint(52, 70), L.near);
    else { g.fillStyle = L.near; g.fillRect(x, 54, 5, 30); g.fillRect(x - 6, 64, 6, 3); g.fillRect(x - 6, 58, 3, 8); g.fillRect(x + 5, 68, 6, 3); g.fillRect(x + 8, 60, 3, 10); }
  }
  for (let k = 0; k < 3; k++) {
    const x = 80 + k * 170; g.fillStyle = L.near; g.fillRect(x, 26, 2, 60); g.fillRect(x, 26, 12, 2);
    g.fillStyle = GOLD; g.fillRect(x + 9, 28, 4, 2);
  }
  if (L.neon) for (let k = 0; k < 5; k++) {
    const x = 40 + k * 100 + rint(0, 20), col = [PINK, '#ffb36b', '#6ee0ff'][k % 3];
    g.strokeStyle = col; g.lineWidth = 1; hexPath(g, x, 72, 8); g.stroke(); hexPath(g, x + 14, 64, 8); g.stroke();
  }
  o.near = c;
  // foreground silhouettes (tall screens only)
  [c, g] = mk(TILE, 40); g.fillStyle = '#07051a';
  for (let k = 0; k < 9; k++) { const x = k * 57 + rint(0, 20); g.fillRect(x, 16, 5, 24); g.fillRect(x - 1, 14, 7, 3); }
  for (let k = 0; k < 4; k++) { const x = 40 + k * 128; for (let j = -4; j <= 4; j++) for (let q = 0; q < 16; q++) g.fillRect(Math.round(x + j * q * 0.45), 40 - q - 4 + Math.round(Math.abs(j) * q * 0.12), 2, 2); }
  o.fore = c;
  // Sunbar (drawn once, used at the end of the last level and on the title)
  [c, g] = mk(230, 120);
  g.fillStyle = '#1b1030'; g.fillRect(0, 26, 230, 94);
  for (let x = 0; x < 230; x += 7) { g.fillStyle = x % 14 ? '#22143a' : '#170d29'; g.fillRect(x, 26, 6, 94); }
  g.fillStyle = '#0c071a'; g.fillRect(0, 22, 230, 5);
  g.fillStyle = '#0c071a'; g.fillRect(52, 0, 126, 22); g.fillStyle = '#2a1848'; g.fillRect(54, 2, 122, 18);
  o.bar = c; o.barG = g;
  return o;
}
function drawBar(L, bg, sx, t) {
  const dy = Math.max(0, Math.min(28, safe.t + hudH + 9 - (base - 120)));      // short screen: the sign comes down onto the front of the building, clear of the clock
  if (dy) { cx.drawImage(bg.bar, 0, 22, 230, 98, sx, gy - 98, 230, 98); cx.drawImage(bg.bar, 0, 0, 230, 22, sx, gy - 120 + dy, 230, 22); }
  else cx.drawImage(bg.bar, sx, gy - 120);
  text('SUNBAR', sx + 115, gy - 116 + dy, 2, CREAM, 0.5, '#7a2a55');
  const cols = [PINK, '#ffb36b', CREAM];
  cx.lineWidth = 1;
  [[14, 62], [30, 72], [14, 82], [196, 62], [212, 72]].forEach(([x, y], k) => { cx.strokeStyle = cols[k % 3]; hexPath(cx, sx + x, gy - 120 + y, 10); cx.stroke(); });
  // door
  cx.fillStyle = '#0c071a'; cx.fillRect(sx + 136, gy - 44, 30, 44);
  cx.fillStyle = '#ffb36b'; cx.fillRect(sx + 139, gy - 41, 24, 41);
  cx.fillStyle = PINK; cx.fillRect(sx + 139, gy - 41 + Math.round(8 + 4 * Math.sin(t * 2)), 24, 41 - Math.round(8 + 4 * Math.sin(t * 2)));
  cx.fillStyle = 'rgba(255,90,160,.14)'; cx.fillRect(sx + 128, gy - 2, 46, 4);
  // rope line
  cx.fillStyle = GOLD; for (const x of [20, 70, 120]) { cx.fillRect(sx + x, gy - 14, 2, 14); cx.fillRect(sx + x - 1, gy - 15, 4, 2); }
  cx.fillStyle = '#b2304a'; for (let x = 22; x < 120; x++) cx.fillRect(sx + x, gy - 12 + Math.round(3 * Math.sin((x - 22) % 50 / 50 * PI)), 1, 1);
}
const DOOR = 151;     // door centre inside the Sunbar art

const ease = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
/* night = 0 to 1, only for Decadence: how far the level has gone from sunset to night */
function drawWorld(i, cam, night = 0) {
  const L = LEVELS[i], bg = BG[i] || (BG[i] = buildBG(i)), drop = gy - base;
  const tile = (img, f, y) => { const o = -Math.floor((cam * f) % TILE); for (let x = o; x < W; x += TILE) cx.drawImage(img, x, y); };
  if (drop > 0) { cx.fillStyle = L.desert ? mix(L.sky[4], L.night.sky[4], night) : L.sky[4]; cx.fillRect(0, base, W, drop); }
  cx.drawImage(bg.sky, 0, 0);
  const at = (k) => L.desert ? mix(L[k], L.night[k], night) : L[k];
  if (L.desert) {
    const layer = fn => { fn(bg); if (night > 0) { cx.globalAlpha = night; fn(bg.night); cx.globalAlpha = 1; } };
    if (night > 0) { cx.globalAlpha = night; cx.drawImage(bg.night.sky, 0, 0); cx.globalAlpha = 1; }
    const sx = Math.round(W * 0.66), sy = Math.round(Math.max(hudH + 42 + safe.t, base - 82 - (tall() - 1) * 90) + night * 110 * tall());
    if (night < 0.9) { orbOn(cx, sx, sy, Math.round(31 * tall()), mix(L.sky[3], L.sun, 0.45)); orbOn(cx, sx, sy, Math.round(24 * tall()), L.sun); }
    if (night > 0.35) { cx.globalAlpha = ease((night - 0.35) / 0.4); const my = Math.round(Math.max(hudH + 23 + safe.t, base * 0.3) + (1 - night) * 40), mx = Math.round(W * 0.74); crescent(cx, mx, my, 11, '#f2e3c8'); cx.globalAlpha = 1; }
    layer(b => tile(b.dunes, 0.12, gy - b.dunes.height)); layer(b => tile(b.near, 0.45, gy - 96));
  } else {
    tile(bg.mtn, 0.06, gy - bg.mtn.height - 14);
    tile(bg.city, 0.2, gy - 90);
    tile(bg.near, 0.5, gy - 96);
  }
  const o = -Math.floor(cam % 32);
  cx.fillStyle = at('walk'); cx.fillRect(0, gy, W, 12);
  cx.fillStyle = at('walk2'); cx.fillRect(0, gy, W, 1);
  if (L.desert) { for (let x = o; x < W; x += 32) { cx.fillRect(x + 4, gy + 4, 11, 1); cx.fillRect(x + 18, gy + 8, 9, 1); } }      // wind ripples in the sand
  else for (let x = o; x < W; x += 32) cx.fillRect(x, gy, 1, 12);
  cx.fillStyle = at('curb'); cx.fillRect(0, gy + 12, W, 5);
  cx.fillStyle = shade(at('curb'), 0.7); cx.fillRect(0, gy + 16, W, 1);
  cx.fillStyle = at('road'); cx.fillRect(0, gy + 17, W, H - gy - 17);
  if (H - gy > 46) { cx.fillStyle = at('line'); const lo = -Math.floor((cam * 1.15) % 48); for (let x = lo; x < W; x += 48) cx.fillRect(x, gy + 38, 22, 2); }
  return bg;
}
/* what you can run on top of: parked train cars in town, stone ledges in the desert */
function drawRoof(L, r, X, night, all) {
  const x = X(r.x), w = Math.round(r.w), y = gy - r.y;
  if (x > W + 4 || x + w < -4) return;
  if (L.desert) {
    const c = mix(L.rock, L.night.rock, night), hi = mix(c, '#ffe0ad', 0.55), lo = shade(c, 0.72);
    const under = r.y > 40 ? gy - 34 : gy;      // the upper ledge stands on the lower one
    if (r.y > 40) { for (const px of [x + 5, x + w - 17]) { cx.fillStyle = lo; cx.fillRect(px, y + 8, 12, under - y - 8); cx.fillStyle = c; cx.fillRect(px, y + 8, 4, under - y - 8); } }
    else { cx.fillStyle = lo; cx.fillRect(x + 2, y + 6, w - 4, under - y - 6); cx.fillStyle = shade(c, 0.6); for (let k = x + 14; k < x + w - 24; k += 46) { cx.fillRect(k, y + 14, 26, under - y - 14); cx.fillRect(k + 3, y + 11, 20, 3); } }
    cx.fillStyle = c; cx.fillRect(x, y, w, 8); cx.fillStyle = hi; cx.fillRect(x, y, w, 2); cx.fillStyle = shade(c, 0.6); cx.fillRect(x, y + 8, w, 1);
    return;
  }
  const c = L.train, hi = mix(c, '#ffffff', 0.62), lo = shade(c, 0.62);
  cx.fillStyle = c; cx.fillRect(x + 2, y + 3, w - 4, 26);
  cx.fillStyle = hi; cx.fillRect(x, y, w, 2); cx.fillStyle = mix(c, '#ffffff', 0.25); cx.fillRect(x, y + 2, w, 2);
  cx.fillStyle = lo; cx.fillRect(x + 2, y + 24, w - 4, 3); cx.fillRect(x + 6, y + 29, w - 12, 2);
  for (let k = x + 10, j = 0; k < x + w - 20; k += 24, j++) {
    if (j % 4 === 3) { cx.fillStyle = lo; cx.fillRect(k, y + 7, 14, 20); cx.fillStyle = shade(c, 0.8); cx.fillRect(k + 1, y + 8, 5, 18); cx.fillRect(k + 8, y + 8, 5, 18); }
    else { cx.fillStyle = lo; cx.fillRect(k - 1, y + 7, 18, 11); cx.fillStyle = mix(c, GOLD, 0.45); cx.fillRect(k, y + 8, 16, 9); cx.fillStyle = mix(c, GOLD, 0.2); cx.fillRect(k + 8, y + 8, 1, 9); }
  }
  cx.fillStyle = INK; for (let k = x + 16; k < x + w - 12; k += 40) { cx.fillRect(k, y + 29, 8, 5); }
}
/* the gate at the end of Decadence: an arch, the stage light behind it */
function drawGate(x, t) {
  const top = base - 104 < safe.t + hudH + 7 ? 84 : 104, c = '#f3b63f', hi = '#ffe7a1', lo = '#a86a1c';
  for (const px of [x - 44, x + 34]) { cx.fillStyle = lo; cx.fillRect(px, gy - top + 18, 12, top - 18); cx.fillStyle = c; cx.fillRect(px, gy - top + 18, 9, top - 18); cx.fillStyle = hi; cx.fillRect(px, gy - top + 18, 2, top - 18); }
  cx.fillStyle = lo; cx.fillRect(x - 50, gy - top, 102, 20); cx.fillStyle = c; cx.fillRect(x - 50, gy - top, 102, 18); cx.fillStyle = hi; cx.fillRect(x - 50, gy - top, 102, 2);
  text('DECADENCE', x + 1, gy - top + 6, 1, INK, 0.5, null);
  cx.fillStyle = 'rgba(255,190,80,.22)'; cx.fillRect(x - 32, gy - top + 20, 66, top - 20);
}
function drawFore(i, cam) {
  if (H - gy < 90) return;
  const L = LEVELS[i];
  if (L.desert) {
    const n = nightOf(), c = mix(L.dunes[2], L.night.dunes[2], n);
    [[58, 1.25, 0.021, 11, mix(L.road, L.night.road, n), 1.18], [96, 1.6, 0.016, 14, c, 1], [142, 2, 0.012, 16, c, 0.72]].forEach(([y, f, k, amp, col, sh]) => {
      const fill = shade(col, sh), lit = shade(col, sh * 1.2);
      for (let x = 0; x < W; x += 2) {
        const u = (x + cam * f) * k, top = Math.round(gy + y - amp * (Math.sin(u) + 0.4 * Math.sin(u * 2.3 + y)));
        cx.fillStyle = fill; cx.fillRect(x, top, 2, H - top); cx.fillStyle = lit; cx.fillRect(x, top, 2, 2);
      }
    });
    return;
  }
  const bg = BG[i], o = -Math.floor((cam * 1.6) % TILE), y = Math.min(H - 40, gy + Math.max(78, Math.round((H - gy) * 0.6)));
  for (let x = o; x < W; x += TILE) cx.drawImage(bg.fore, x, y);
  cx.fillStyle = '#07051a'; cx.fillRect(0, y + 40, W, H - y - 40);
}

/* ---------- sound ---------- */
const AU = { ctx: null, on: true, master: null, sfx: null, buf: null, src: null, pos: 0, t0: 0, music: false };
const LOOP = 48 * 4 * 60 / 140, PAD = 0.25, BLOCK = LOOP / 3;     // run-loop.mp3: 48 bars at 140 BPM, 0.25 s of wrap each side
try { AU.on = localStorage.getItem('gc-snd') !== '0'; } catch (e) {}
function audioInit() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  AU.ctx = new AC(); AU.master = AU.ctx.createGain(); AU.master.gain.value = AU.on ? 0.5 : 0; AU.master.connect(AU.ctx.destination);
  const n = AU.ctx.sampleRate * 0.2, b = AU.ctx.createBuffer(1, n, AU.ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  AU.noise = b;
  AU.sfx = AU.ctx.createGain(); AU.sfx.gain.value = 4.5; AU.sfx.connect(AU.master);
  AU.mus = AU.ctx.createGain(); AU.mus.gain.value = 0.5; AU.mus.connect(AU.master);      // levels measured in the browser: effects sit a few dB over the music
  fetch('/play/run-loop.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(a => AU.ctx.decodeAudioData(a, buf => { AU.buf = buf; }, () => {})).catch(() => {});
}
/* music follows AU.music: called every frame, starts the loop at AU.pos and keeps the place across a pause */
function musicSync() {
  if (!AU.ctx || !AU.buf) return;
  if (AU.music && !AU.src) {
    const s = AU.ctx.createBufferSource(); s.buffer = AU.buf; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + LOOP;
    s.connect(AU.mus); s.start(0, PAD + AU.pos % LOOP); AU.src = s; AU.t0 = AU.ctx.currentTime;
  } else if (!AU.music && AU.src) {
    AU.pos = (AU.pos + AU.ctx.currentTime - AU.t0) % LOOP;
    try { AU.src.stop(); } catch (e) {} AU.src.disconnect(); AU.src = null;
  }
}
function setSound(on) { AU.on = on; if (AU.master) AU.master.gain.value = on ? 0.5 : 0; try { localStorage.setItem('gc-snd', on ? '1' : '0'); } catch (e) {} }
function tone(f, d, type = 'square', v = 0.12, f2, when) {
  if (!AU.ctx) return; const t = when || AU.ctx.currentTime, o = AU.ctx.createOscillator(), g = AU.ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(g); g.connect(AU.sfx); o.start(t); o.stop(t + d + 0.02);
}
function hiss(d, v = 0.1, when, hp = 6000) {
  if (!AU.ctx) return; const t = when || AU.ctx.currentTime, s = AU.ctx.createBufferSource(), g = AU.ctx.createGain(), f = AU.ctx.createBiquadFilter();
  s.buffer = AU.noise; f.type = 'highpass'; f.frequency.value = hp; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
  s.connect(f); f.connect(g); g.connect(AU.sfx); s.start(t); s.stop(t + d + 0.02);
}
const SFX = {
  jump: () => tone(300, 0.13, 'square', 0.07, 620),
  usb: () => { tone(988, 0.06, 'square', 0.06); tone(1319, 0.1, 'square', 0.06, null, AU.ctx && AU.ctx.currentTime + 0.06); },
  donut: () => { tone(392, 0.08, 'triangle', 0.14); tone(523, 0.08, 'triangle', 0.14, null, AU.ctx && AU.ctx.currentTime + 0.08); tone(784, 0.14, 'triangle', 0.14, null, AU.ctx && AU.ctx.currentTime + 0.16); },
  oops: () => tone(220, 0.2, 'sawtooth', 0.07, 110),
  snap: () => { hiss(0.05, 0.25, null, 3000); hiss(0.08, 0.18, AU.ctx && AU.ctx.currentTime + 0.09, 2000); },
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.18, 'square', 0.08, null, AU.ctx && AU.ctx.currentTime + i * 0.11)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.25, 'triangle', 0.12, null, AU.ctx && AU.ctx.currentTime + i * 0.2)),
  tick: () => tone(1500, 0.03, 'square', 0.04),
};
/* ---------- state ---------- */
const $ = id => document.getElementById(id);
const num = n => Number(n).toLocaleString('en-US');
const fmt = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const TS = +Q.get('ts') || 1, CARD = Q.has('card'), SAVED = Q.has('run') ? SIM.unpack(Q.get('run')) : null;
let state = 'title', G = null, V = null, T = 0, endT = 0, paused = false, count = 0, prevFit = 0, runs = [], ranked = false;
let best = 0; try { best = +localStorage.getItem('gc-top') || 0; } catch (e) {}
const input = { keys: new Set(), latch: 0, pad: false };
const letGo = () => { input.keys.clear(); input.latch = 0; };

function start() {
  const lvl = SAVED ? 0 : Math.min(LEVELS.length - 1, Math.max(0, (+Q.get('lvl') || 1) - 1));
  G = SIM.newRun(lvl); V = { fx: [], say: [], pop: 0, cam: 0, ph: 0, shake: 0, flash: 0, snap: 0, cost: 0, low: 0, warned: false, n: 0, held: false };
  runs = []; ranked = !lvl && !SAVED && TS === 1; letGo();
  if (SAVED && Q.has('at')) while (G.tick < +Q.get('at') * SIM.HZ && !G.over) { SIM.step(G, button()); G.ev.length = 0; }
  prevFit = LEVELS[G.lvl].fit;
  go();
}
function go() { paused = false; count = 0; state = 'play'; letGo(); AU.music = false; musicSync(); AU.pos = Math.min(2, G.lvl) * BLOCK; AU.music = true; show('play'); tell('Level ' + (G.lvl + 1) + ', ' + LEVELS[G.lvl].n + '.'); }
/* is the one button down on this tick? A quick tap between two frames still counts for two ticks. */
function button() {
  if (SAVED) { if (SAVED[V.n] === G.tick + 1) { V.held = !V.held; V.n++; } return V.held; }
  const h = input.keys.size > 0 || input.latch > 0; input.latch = Math.max(0, input.latch - 1); return h;
}
function tick() {
  const h = button(), was = SIM.secondsLeft(G);
  if (h !== G.held) runs.push(G.tick + 1);
  SIM.step(G, h);
  const now = SIM.secondsLeft(G); if (now < 10 && Math.ceil(now) !== Math.ceil(was)) SFX.tick();
  for (const e of G.ev) react(e);
  G.ev.length = 0;
  if (was >= 10 && now < 10) tell('Ten seconds left.');
  if (G.p.energy < 0.25 && !V.warned) { V.warned = true; tell('Slowing down. Grab a donut.'); } else if (G.p.energy > 0.3) V.warned = false;
}
const COUNT = 1.8, ROSE = '#ff9ccb', WARN = 110;      // WARN: how far past the right edge a bird or a running fan already shows its "!"
const say = (s, x, y, c = CREAM, sc = 1) => V.say.push({ s, x, y, c, sc, t: 0 });
function puff(x, y, n, o = {}) {
  if (REDUCED) return;
  for (let i = 0; i < n; i++) V.fx.push({ x: x + (Math.random() - 0.5) * (o.sp || 6), y, vx: (o.vx || 0) + (Math.random() - 0.5) * (o.v || 40), vy: (o.vy || 10) + Math.random() * (o.vu || 22), g: o.g == null ? -30 : o.g, t: 0, l: (o.l || 0.35) * (0.7 + Math.random() * 0.6), c: o.c || '#f2e3c8', s: o.s || 2, k: o.k || 0 });
  if (V.fx.length > 80) V.fx.splice(0, V.fx.length - 80);
}
const spark = (x, y, c, n = 7) => puff(x, y, n, { k: 1, s: 2, c, l: 0.4, v: 80, vy: 0, vu: 40, g: -20, sp: 0 });
const hit = (s, x, y, was) => { say(s, x, y, ROSE); if (was > 1) V.say.push({ s: '×' + was + ' LOST', x, y: y - 13, c: CREAM, sc: 1, t: 0, under: 13 }); V.cost = 1.2; V.shake = REDUCED ? 0 : 0.2; };
function react(e) {
  const p = G.p;
  if (e.k === 'jump') { SFX.jump(); puff(e.x - 6, e.y + 1, 5, { vx: -20, v: 50 }); }
  else if (e.k === 'land') puff(e.x - 2, e.y + 2, 9, { v: 100, vy: 8, vu: 22, l: 0.45, s: 3 });
  else if (e.k === 'fan') { SFX.oops(); hit('SELFIE!', p.x + 8, p.y + 84, e.was); V.snap = 0.55; tell('Stopped for a selfie.'); }
  else if (e.k === 'bird') { SFX.oops(); hit('BIRD!', p.x, p.y + 84, e.was); puff(p.x + 4, p.y + 38, 8, { c: '#eceaf2', v: 70, vy: 0, vu: 30, g: -40, l: 0.7 }); tell('Hit a bird.'); }
  else if (e.k === 'miss') { V.say = V.say.filter(q => q.sc < 2); say('×' + e.was + ' LOST', p.x, p.y + 78, ROSE); }
  else if (e.k === 'past') spark(e.x, 24, GOLD, 8);
  else if (e.k === 'usb') {
    SFX.usb(); spark(e.x, e.y, ROSE); V.say = V.say.filter(q => !q.plain); V.say.push({ s: '+' + e.pts, x: e.x, y: e.y + 12, c: ROSE, sc: 1, t: 0.3, plain: true }); V.pop = 0.18;
    if (e.up) say('×' + e.up, p.x, p.y + 60, GOLD, 2);
  } else if (e.k === 'donut') { SFX.donut(); say('REFUEL', p.x, p.y + 48, GOLD); spark(e.x, e.y, GOLD, 8); }
  else if (e.k === 'phones') { SFX.donut(); say('HEADPHONES ON', p.x, p.y + 52, '#8fe9ff'); spark(e.x, e.y, '#8fe9ff', 12); tell('Headphones on. Run through the fans.'); }
  else if (e.k === 'level') { letGo(); state = 'card'; endT = 0; AU.music = false; V.fx = []; V.say = []; V.cam = 0; card(); }
  else if (e.k === 'over') finish();
}
function finish() {
  state = 'end'; endT = 0; AU.music = false; letGo();
  if (G.over === 'lose') SFX.lose(); else SFX.win();
  const old = best; if (ranked && G.score > best) { best = G.score; try { localStorage.setItem('gc-top', String(best)); } catch (e) {} }
  ending(old);
}

/* ---------- drawing ---------- */
const big = (img, x, y, sc, flip) => {
  x = Math.round(x); y = Math.round(y);
  if (flip) { cx.save(); cx.translate(x + img.width * sc, y); cx.scale(-1, 1); cx.drawImage(img, 0, 0, img.width * sc, img.height * sc); cx.restore(); }
  else cx.drawImage(img, x, y, img.width * sc, img.height * sc);
};
const shadow = (x, w = 12, y = 0) => { cx.fillStyle = 'rgba(11,8,32,.35)'; cx.fillRect(Math.round(x - w / 2), gy - y + 1, w, 2); if (!y) cx.fillRect(Math.round(x - w / 2) + 2, gy + 3, w - 4, 1); };
const nightOf = () => LEVELS[G.lvl].desert ? ease((G.p.x / G.len - 0.12) / 0.6) : 0;
function floorUnder(x, y) { let f = 0; for (const r of G.roofs) if (x > r.x - 7 && x < r.x + r.w + 7 && r.y <= y + 0.5 && r.y > f) f = r.y; return f; }
function playerSprite(p, fit) {
  const star = p.star > 0 && (p.star > 1.2 || REDUCED || Math.floor(T * 12) % 2), D = (star ? STARRED : !LEVELS[G.lvl].desert || nightOf() > 0.5 ? LIT : DUDE)[fit];
  if (p.stop > 0 && !p.air) return p.why === 'bird' ? D.stand : D.peace;
  if (p.air) return p.vy > 0 ? D.up : D.down;
  return D.run[Math.floor(V.ph) % RUN_N];
}
function drawPlay() {
  const p = G.p, L = LEVELS[G.lvl], px = Math.round(W * (W > 280 ? 0.17 : 0.1)) + 6, night = nightOf();
  const cam = p.x - px;
  gy = base + Math.round(V.cam);
  cx.save(); cx.translate(V.shake > 0 ? Math.round(Math.sin(T * 90) * 2) : 0, 0);
  const bg = drawWorld(G.lvl, cam, night), X = wx => Math.round(wx - cam), t = REDUCED ? 0 : T;
  if (L.end === 'sunbar') drawBar(L, bg, X(G.len - DOOR), t);
  else if (L.end === 'gate') drawGate(X(G.len), t);
  else {
    const sx = X(G.len - 20); cx.fillStyle = '#17121d'; cx.fillRect(sx, gy - 46, 2, 46);
    cx.fillStyle = '#1f6b4a'; cx.fillRect(sx - 24, gy - 60, 50, 16); cx.fillStyle = CREAM; cx.fillRect(sx - 24, gy - 60, 50, 1); cx.fillRect(sx - 24, gy - 45, 50, 1);
    text('SUNBAR >', sx + 1, gy - 56, 1, CREAM, 0.5, null);
  }
  for (const r of G.roofs) if (r.y > 40) drawRoof(L, r, X, night);
  for (const r of G.roofs) if (r.y < 40) drawRoof(L, r, X, night);
  const warn = {};
  for (const e of G.ents) {
    const sx = X(e.x);
    if (sx > W + 8 && sx < W + WARN && (e.t === 'bird' || e.mode === 'rush')) warn[e.t] = Math.round(e.t === 'bird' ? e.y : 30);
    if (sx < -30 || sx > W + 30) continue;
    const ph = T * 4 + e.id;
    if (e.t === 'fan') {
      const F = FAN[e.look]; shadow(sx);
      const img = e.pic > 0 ? F.selfie : e.mode === 'stand' || (e.mode === 'rush' && !e.act) || e.done ? F.idle[Math.floor(ph / 2) % 2] : F.run[Math.floor(ph * (e.mode === 'rush' ? 2 : 1)) % RUN_N];
      big(img, sx - 16, gy - GROUND - 1, 1, true);
      if (e.pic > 0) cx.drawImage(CAM, sx - 12, gy - 68);
      else if (e.mode === 'rush' && e.act && !e.done) big(BANG, sx - 2, gy - 58, 2);
    } else if (e.t === 'bird') {
      const b = BIRD[Math.floor(ph * 1.6) % 2]; cx.drawImage(b, sx - (b.width >> 1), gy - Math.round(e.y) - (b.height >> 1) - (e.done ? Math.round(Math.min(40, (T - (e.off = e.off || T)) * 90)) : 0));
    } else if (!e.got) {
      const bob = Math.round(Math.sin(T * 5 + e.x * 0.05) * 1.5), img = e.t === 'usb' ? USB : e.t === 'donut' ? DONUT : PHONES;
      cx.drawImage(img, sx - (img.width >> 1), gy - e.y - (img.height >> 1) + bob);
    }
  }
  for (const k in warn) if (REDUCED || Math.floor(T * 8) % 3) { cx.fillStyle = INK; cx.fillRect(W - safe.r - 13, gy - warn[k] - 9, 10, 18); big(BANG, W - safe.r - 10, gy - warn[k] - 6, 2); }
  shadow(px, p.air ? 8 : 12, floorUnder(p.x, p.y));
  const py = gy - Math.round(p.y);
  if (!(p.safe > 0 && Math.floor(T * 14) % 2)) cx.drawImage(playerSprite(p, L.fit), px - 16, py - GROUND - 1);
  if (p.star > 0) { cx.fillStyle = INK; cx.fillRect(px - 11, py - 47, 24, 4); cx.fillStyle = '#38d3f2'; cx.fillRect(px - 10, py - 46, Math.ceil(22 * p.star / SIM.STAR), 2); }
  for (const f of V.fx) {
    cx.globalAlpha = Math.max(0, 1 - f.t / f.l); cx.fillStyle = f.c;
    const fx = X(f.x), fy = Math.round(gy - f.y);
    if (f.k === 1) { cx.fillRect(fx - f.s, fy, f.s * 2 + 1, 1); cx.fillRect(fx, fy - f.s, 1, f.s * 2 + 1); } else cx.fillRect(fx, fy, f.s, f.s);
  }
  cx.globalAlpha = 1;
  for (const q of V.say) {
    const w = textW(q.s, q.sc), x = Math.round(Math.max(6 + safe.l + w / 2, Math.min(W - 6 - safe.r - w / 2, X(q.x))) - w / 2), y = Math.max(safe.t + hudH + 10 + (q.under || 0), Math.round(gy - q.y - Math.min(16, q.t * 40)));
    cx.globalAlpha = Math.min(1, (0.9 - q.t) * 5); if (!q.plain) { cx.fillStyle = INK; cx.fillRect(x - 3, y - 2, w + 6, 7 * q.sc + 4); } if (q.plain) for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) text(q.s, x + ox, y + oy, 1, INK, 0, null); text(q.s, x, y, q.sc, q.c, 0, null);
  }
  cx.globalAlpha = 1;
  drawFore(G.lvl, cam);
  cx.restore();
  if (V.flash > 0) { cx.fillStyle = 'rgba(255,244,230,.35)'; cx.fillRect(0, 0, W, H); }
  gy = base;
  drawHUD();
  if (count) { const n = String(Math.ceil(count / COUNT * 3)), y = Math.round(safe.t + hudH + (base - hudH - safe.t) * 0.24); cx.fillStyle = INK; cx.fillRect(Math.round(W / 2) - 26, y - 7, 52, 56); text(n, W / 2, y, 6, CREAM, 0.5); }
}
function drawHUD() {
  const p = G.p, x0 = 6 + safe.l, y0 = 6 + safe.t, left = SIM.secondsLeft(G), low = left < 10, rx = W - 6 - safe.r - pauseW - 4, blink = REDUCED || Math.floor(T * 2.5) % 2;
  cx.fillStyle = 'rgba(11,8,32,.62)'; cx.fillRect(0, 0, W, y0 + hudH); 
  if (V.cost > 0) text('-' + SIM.STOP + ' SEC', x0, y0, 1, ROSE); else text('SET IN', x0, y0, 1, '#c9b6e6');
  text(fmt(left), x0, y0 + 10, 2, V.cost > 0 ? ROSE : low && blink ? '#ff7a86' : CREAM);
  // pace
  const sw = textW(num(G.score), 2), ex = x0 + 56, bw = Math.max(18, Math.min(60, rx - Math.max(sw, 60) - 10 - ex - 17));
  cx.drawImage(DONUT, ex, y0 + 11);
  cx.fillStyle = INK; cx.fillRect(ex + 17, y0 + 13, bw + 2, 8);
  cx.fillStyle = '#4a3478'; cx.fillRect(ex + 18, y0 + 14, bw, 6);
  cx.fillStyle = p.energy < 0.25 ? (blink ? '#ff7a86' : '#7a2a55') : GOLD; cx.fillRect(ex + 18, y0 + 14, Math.round(bw * p.energy), 6);
  if (p.energy < 0.25) text('SLOW', ex + 18, y0 + 2, 1, '#ff7a86');
  // score, multiplier and how close the next one is
  text(num(G.score), rx, y0 + 10, 2, V.pop > 0 ? ROSE : CREAM, 1);
  const m = SIM.mult(G), full = m === SIM.MAX_MULT, n = full ? SIM.STREAK : G.streak % SIM.STREAK;
  for (let i = 0; i < SIM.STREAK; i++) { cx.fillStyle = i < n ? (full ? GOLD : PINK) : '#4a3478'; cx.fillRect(rx - SIM.STREAK * 4 + i * 4 + 1, y0 + 1, 3, 5); }
  text('×' + m, rx - SIM.STREAK * 4 - 3, y0, 1, full ? GOLD : CREAM, 1);
  // route: under the score on a tall screen; along the foot of a wide one, where it clears off while the view lifts
  if (hudH < 45) { cx.globalAlpha = Math.max(0, 1 - V.cam / 14); if (V.cam > 13) { cx.globalAlpha = 1; return; } cx.fillStyle = 'rgba(11,8,32,.62)'; cx.fillRect(0, base + 13, W, H); }
  const by = hudH < 45 ? base + 18 : y0 + 29, bw2 = W - x0 - 6 - safe.r, at = v => x0 + Math.round(bw2 * v), done = SIM.progress(G);
  cx.fillStyle = INK; cx.fillRect(x0 - 1, by - 1, bw2 + 2, 4); cx.fillStyle = '#4a3478'; cx.fillRect(x0, by, bw2, 2);
  cx.fillStyle = PINK; cx.fillRect(x0, by, at(done) - x0, 2);
  let acc = 0; SIM.LEN.forEach((l, i) => { acc += l; if (i < SIM.LEN.length - 1) { cx.fillStyle = CREAM; cx.fillRect(at(acc / SIM.TOTAL), by - 1, 1, 4); } if (i === 2) text('SUNBAR', Math.min(at(acc / SIM.TOTAL), x0 + bw2 - textW('DECADENCE', 1) - 7), by + 6, 1, '#c9b6e6', 1); });
  cx.fillStyle = CREAM; cx.fillRect(at(done) - 1, by - 2, 3, 6);
  text('LEVEL ' + (G.lvl + 1), x0, by + 6, 1, '#c9b6e6'); text('DECADENCE', x0 + bw2, by + 6, 1, '#c9b6e6', 1); cx.globalAlpha = 1;
}
function drawTitle() {
  const t = REDUCED ? 0 : T, cam = t * 40, px = Math.round(W * (H < 260 ? 0.2 : 0.52)), fx = px - 38 - Math.round(Math.sin(t * 1.3) * 5);
  drawWorld(0, cam);
  shadow(px); cx.drawImage(LIT[0].run[Math.floor(t * 10) % RUN_N], px - 16, gy - GROUND - 1);
  shadow(fx); big(FAN[0].run[Math.floor(t * 8) % RUN_N], fx - 16, gy - GROUND - 1, 1, false);
  drawFore(0, cam);
  if (CARD) {
    const sc = W >= 300 ? 4 : 3, ty = Math.round(gy * 0.16), ly = ty + sc * 7 + 32, lx = Math.round(W / 2 - 52);
    text('GRLS CRY', W / 2, ty, sc, CREAM, 0.5, '#7a2a55'); const rw = textW('RUN TO SUNBAR', 2); cx.fillStyle = INK; cx.fillRect(Math.round((W - rw) / 2) - 5, ty + sc * 7 + 3, rw + 10, 20); text('RUN TO SUNBAR', W / 2, ty + sc * 7 + 6, 2, CREAM, 0.5);
    cx.drawImage(USB, lx + 2, ly - 2); text('GRAB THE USBS', lx + 20, ly + 2); cx.drawImage(DONUT, lx, ly + 15); text('DONUTS = SPEED', lx + 20, ly + 17); cx.drawImage(CAM, lx + 3, ly + 30); text('JUMP THE SELFIES', lx + 20, ly + 33);
  }
}
/* the part of the canvas the open menu leaves free */
function free() {
  const q = document.querySelector('.scr:not([hidden]) .panel'), r = q ? q.getBoundingClientRect() : { left: 0, top: innerHeight };
  return r.left > innerWidth * 0.3 ? { x: safe.l, y: safe.t, w: r.left / S - safe.l, h: H - safe.t } : { x: 0, y: safe.t, w: W, h: r.top / S - safe.t };
}
function drawCard() {
  const L = LEVELS[G.lvl], bg = BG[G.lvl] || (BG[G.lvl] = buildBG(G.lvl)), a = free();
  cx.fillStyle = INK; cx.fillRect(0, 0, W, H);
  cx.globalAlpha = 0.6; cx.drawImage(bg.sky, 0, 0, W, Math.max(base, a.y + a.h)); cx.globalAlpha = 1;
  const sc = Math.max(1, Math.min(6, Math.floor(Math.min(a.w / CW, (a.h - 8) / CH)))), x = Math.round(a.x + a.w / 2), y = Math.round(a.y + a.h - 6 - CH * sc), swapped = endT > 0.5;
  cx.fillStyle = 'rgba(11,8,32,.55)'; cx.fillRect(x - 9 * sc, y + 38 * sc, 18 * sc, 2 * sc);
  big(LIT[swapped ? L.fit : prevFit].stand, x - CW * sc / 2, y, sc);
  if (endT > 0.42 && endT < 0.75 && !REDUCED) { cx.fillStyle = CREAM; const r = Math.round((endT - 0.4) * 160); for (let k = 0; k < 8; k++) cx.fillRect(Math.round(x + Math.cos(k * PI / 4) * r), Math.round(y + CH * sc / 2 + Math.sin(k * PI / 4) * r), sc, sc); }
}
function drawEnd() {
  const a = free(), mx = Math.round(a.x + a.w / 2), t = REDUCED ? 1 : T;
  cx.fillStyle = '#0b0820'; cx.fillRect(0, 0, W, H);
  if (G.over !== 'win') {
    const floor = Math.round(a.y + a.h - 14), z = a.h > 150 && a.w > 150 ? 2 : 1;
    cx.save(); cx.translate(mx, floor); cx.scale(z, z); cx.translate(-mx, -floor);
    gy = floor; drawWorld(G.lvl, G.p.x - mx, nightOf());
    shadow(mx - 12); cx.drawImage(LIT[LEVELS[G.lvl].fit].stand, mx - 28, floor - GROUND - 1);
    if (G.over === 'lose') { shadow(mx + 12); big(FAN[0].selfie, mx - 4, floor - GROUND - 1, 1, true); cx.drawImage(CAM, mx, floor - 68); }
    gy = base; cx.restore();
    return;
  }
  // his set at Decadence: beams from above, gold and orange like the flyer, everyone's hands up
  const u = Math.max(1, Math.min(5, Math.floor(Math.min(a.w / 50, (a.h - 4) / 54)))), floor = Math.round(a.y + a.h);
  cx.fillStyle = '#1a0f33'; cx.fillRect(0, 0, W, floor);
  orbOn(cx, mx, floor - 27 * u, 22 * u, '#5a2620'); orbOn(cx, mx, floor - 27 * u, 18 * u, '#e8862f'); orbOn(cx, mx, floor - 27 * u, 14 * u, '#ffd35c');
  {
    cx.save(); cx.globalCompositeOperation = 'lighter';
    const beam = (ox, ang, w, c) => { const len = floor * 1.4 + 80; cx.fillStyle = c; cx.beginPath(); cx.moveTo(ox - 0.5, 0); cx.lineTo(ox + 0.5, 0); cx.lineTo(ox + Math.sin(ang) * len + w, Math.cos(ang) * len); cx.lineTo(ox + Math.sin(ang) * len - w, Math.cos(ang) * len); cx.closePath(); cx.fill(); };
    for (const side of [-1, 1]) for (let k = 0; k < 7; k++) {
      const ox = mx + side * a.w * 0.3, ang = -side * (k - 2) * 0.2 + Math.sin(t * 0.45 + side) * 0.2;
      beam(ox, ang, 3 * u, 'rgba(255,140,40,.16)'); beam(ox, ang, 0.8 * u, k % 2 ? 'rgba(255,190,80,.5)' : 'rgba(255,120,40,.5)');
    }
    cx.restore();
  }
  cx.fillStyle = '#0c071a'; cx.fillRect(0, 0, W, 3 * u); for (let x = mx % (9 * u) - 9 * u; x < W; x += 9 * u) cx.fillRect(x, 3 * u, 3 * u, 2 * u);
  big(DUDE[FINAL].dj, mx - 27 * u, floor - 39 * u, u);
  const tx = mx - 9 * u, tw = 34 * u, ty = floor - 16 * u;
  cx.fillStyle = '#0c071a'; cx.fillRect(tx, ty, tw, 16 * u); cx.fillStyle = '#1b1030'; cx.fillRect(tx + u, ty + 2 * u, tw - 2 * u, 14 * u);
  [[1, 10], [12, 8], [21, 10]].forEach(([gx, gw], k) => {
    cx.fillStyle = '#e9e6ee'; cx.fillRect(tx + gx * u, ty - 3 * u, gw * u, 3 * u);
    cx.fillStyle = '#a9a4b5'; cx.fillRect(tx + gx * u, ty - u, gw * u, u);
    cx.fillStyle = k === 1 ? PINK : '#3a3344'; cx.fillRect(tx + (gx + 2) * u, ty - 4 * u, (gw - 4) * u, u);
  });
  cx.drawImage(USB, tx + 22 * u, ty - 4 * u - 12, USB.width * (u > 2 ? 2 : 1), USB.height * (u > 2 ? 2 : 1));
  for (let i = 0; i < W / (7 * u) + 1; i++) {
    const b = Math.round(Math.abs(Math.sin(t * 5 + i * 1.7)) * 2) * u, x = Math.round(i * 7 * u - 3 * u), y = floor - 5 * u - (i % 3) * u - b;
    cx.fillStyle = i % 2 ? '#07051a' : '#0f0926';
    cx.fillRect(x, y, 6 * u, floor - y); cx.fillRect(x + u, y - u, 4 * u, u); cx.fillRect(x + 2 * u, y - 4 * u, 2 * u, 3 * u); cx.fillRect(x + 1.5 * u, y - 3.5 * u, 3 * u, 2 * u);
    cx.fillRect(x, y - 7 * u, u, 7 * u); cx.fillRect(x + 5 * u, y - (6 + i % 2) * u, u, 6 * u);
  }
}

/* ---------- menus: real buttons and text over the canvas ---------- */
let pauseW = 0, U = 2, top10 = null, askT = 0;
const tell = s => { $('live').textContent = s; };
function icons() { for (const [k, img] of Object.entries({ usb: USB, donut: DONUT, cam: CAM, bird: BIRD[0] })) for (const c of document.querySelectorAll('[data-i=' + k + ']')) { c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); c.style.width = img.width * U + 'px'; c.style.height = img.height * U + 'px'; } }
const HOVER = matchMedia('(hover: hover)').matches;
/* focus a screen's main button; with a keyboard and no name typed yet, Post it hands over to the name field */
const land = b => { if (b) (b.id === 'e-send' && HOVER && !$('e-name').value ? $('e-name') : b).focus({ preventScroll: true }); };
/* open one screen; the first moments ignore input so a last jump cannot press a button by accident */
function show(name, wait = 0) {
  clearTimeout(askT);
  for (const s of document.querySelectorAll('.scr')) { s.hidden = s.id !== 's-' + name; s.inert = false; }
  $('pause').hidden = name !== 'play';
  if (name === 'play') { cv.focus({ preventScroll: true }); return; }
  const s = $('s-' + name), aim = () => { s.inert = false; land(s.querySelector('[data-first]')); };
  if (wait < 0) return;
  if (wait) { s.inert = true; askT = setTimeout(aim, wait); } else aim();
}
function card() {
  const L = LEVELS[G.lvl], fit = FITS[L.fit].name;
  $('c-lvl').textContent = 'Level ' + (G.lvl + 1); $('c-name').textContent = L.n; $('c-fit').textContent = fit;
  $('c-set').textContent = 'Set in ' + fmt(SIM.secondsLeft(G)) + ' · ' + num(G.score);
  prevFit = LEVELS[G.lvl - 1].fit;
  show('card', 500); tell('Level ' + (G.lvl + 1) + ', ' + L.n + '. Score ' + num(G.score) + '.');
}
let posted = false;
function ending(old) {
  posted = false;
  const w = G.over, left = Math.floor(SIM.secondsLeft(G)), line = [];
  $('e-head').textContent = w === 'win' ? 'You made it' : w === 'lose' ? 'Late.' : 'No USB.';
  $('e-sub').textContent = w === 'win' ? 'Set time. Decadence is yours.' : w === 'lose' ? 'Set time came and went.' : 'Your music didn\'t make it.';
  $('e-score').textContent = num(G.score);
  line.push(G.usb + ' USB' + (G.usb === 1 ? '' : 's'));
  line.push(w === 'lose' ? Math.round(SIM.progress(G) * 100) + '% there' : fmt(left) + ' early +' + num(G.bonus));
  $('e-line').textContent = line.join(' · ');
  $('e-best').textContent = !ranked ? '' : G.score > old ? (old ? 'New best. Was ' + num(old) : '') : 'Your best ' + num(old);
  $('e-form').hidden = !ranked || !G.score; $('e-msg').textContent = ''; $('e-send').disabled = false;
  show('end', 700); tell($('e-head').textContent + ' Score ' + num(G.score) + '.');
  lead(false);
  if (ranked) load().then(() => { if (state === 'end' && top10 && !posted) target(); });
}
/* what this score is worth on the board, and who is next. A score that makes the top 10 puts Post it first. */
function target() {
  const ahead = top10.filter(e => e.score >= G.score), next = ahead[ahead.length - 1], place = ahead.length + 1, more = next ? num(next.score - G.score + 10) : '';
  $('e-msg').textContent = !top10.length ? 'No scores yet. Be first.' : !next ? 'That beats #1.' : place > 10 ? more + ' more makes the top 10.' : 'Good for #' + place + '. ' + more + ' more beats ' + next.name + '.';
  if (G.score && place <= 10) lead(true);
}
function lead(post) {
  const run = document.querySelector('#s-end [data-do=run]'), send = $('e-send'), on = document.activeElement;
  send.classList.toggle('go', post); run.toggleAttribute('data-first', !post); send.toggleAttribute('data-first', post);
  if (post && on === run) land(send);
}
/* ---------- scoreboard ---------- */
async function load() {
  try { const r = await fetch('/api/scores', { headers: { accept: 'application/json' } }); if (!r.ok) throw 0; top10 = (await r.json()).top; } catch (e) { top10 = null; }
}
function rows(me) {
  const ol = $('b-list'); ol.textContent = '';
  if (!top10) { $('b-msg').textContent = 'The scoreboard is offline.'; return; }
  $('b-msg').textContent = top10.length ? (me && me.rank > top10.length ? 'You are #' + num(me.rank) + ' of ' + num(me.total) : '') : 'No scores yet. Be first.';
  top10.forEach((e, i) => {
    const li = document.createElement('li'); if (me && e.name === me.name) { li.className = 'me'; li.setAttribute('aria-current', 'true'); }
    for (const v of [String(i + 1), e.name, num(e.score)]) { const s = document.createElement('span'); s.textContent = v; li.append(s); }
    ol.append(li);
  });
}
async function board(me) {
  state = 'board'; show('board'); rows(me);
  if (!me) { $('b-msg').textContent = 'Loading'; $('b-list').textContent = ''; await load(); if (state === 'board') rows(); }
}
async function send(ev) {
  ev.preventDefault();
  const el = $('e-name'), name = el.value.trim().replace(/\s+/g, ' ').toUpperCase(), msg = $('e-msg');
  if (!name) { msg.textContent = 'Type a name first.'; el.focus(); return; }
  $('e-send').disabled = true; msg.textContent = 'Checking your run';
  let r = null, d = {};
  try { r = await fetch('/api/scores', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, v: SIM.VERSION, run: SIM.pack(runs) }) }); d = await r.json(); } catch (e) {}
  if (state !== 'end') return;
  if (r && r.ok) { posted = true; try { localStorage.setItem('gc-name', name); } catch (e) {} top10 = d.top; board({ name, rank: d.rank, total: d.total }); tell('Posted. You are number ' + d.rank + ' of ' + d.total + '.'); return; }
  msg.textContent = d.error || 'The scoreboard is offline. Try again in a minute.'; $('e-send').disabled = false;
  if (r && r.status === 422) el.focus();
}

/* ---------- loop ---------- */
let lastT = 0, acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - lastT) / 1000 || 0); lastT = now;
  gamepad();
  if (!paused && count > 0) { count -= dt; if (count <= 0) { count = 0; AU.music = true; tell('Running.'); } }
  else if (!paused) {
    T += dt; endT += dt;
    if (state === 'play') {
      const p = G.p, v0 = SIM.speed(G);
      acc += dt * TS; while (acc >= SIM.DT && state === 'play') { tick(); acc -= SIM.DT; }
      V.ph += v0 * dt * TS / 50 * RUN_N;
      if (!p.air && p.stop <= 0 && Math.floor(T * 7) !== Math.floor((T - dt) * 7)) puff(p.x - 9, p.y + 1, 1, { vx: -25, v: 10, vy: 6, vu: 8, l: 0.3, s: 1 });
      for (const f of V.fx) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += f.g * dt; }
      V.fx = V.fx.filter(f => f.t < f.l); for (const q of V.say) q.t += dt; V.say = V.say.filter(q => q.t < 0.9);
      V.pop = Math.max(0, V.pop - dt); V.shake = Math.max(0, V.shake - dt); V.flash = Math.max(0, V.flash - dt); V.cost = Math.max(0, V.cost - dt);
      if (V.snap > 0) { V.snap -= dt; if (V.snap <= 0) { SFX.snap(); if (!REDUCED) V.flash = 0.1; } }
      const want = Math.max(0, Math.min(90, p.y + 48 - (base - hudH - 7 - safe.t))); V.cam += (want - V.cam) * Math.min(1, dt * 9);
    } else if (state === 'card' && SAVED && endT > 1.1) go();
  }
  musicSync();
  cx.imageSmoothingEnabled = false; gy = base;
  if (state === 'title' || state === 'board' && !G) drawTitle();
  else if (state === 'play') drawPlay();
  else if (state === 'card') drawCard();
  else drawEnd();
}

/* ---------- input: touch, mouse, keys or a gamepad, one button ---------- */
const hold = k => { if (state !== 'play' || paused || count) return; if (!input.keys.size) input.latch = 2; input.keys.add(k); };
const drop = k => input.keys.delete(k);
function pause(on) {
  if (state !== 'play' || paused === on) return;
  paused = on; letGo(); AU.music = false; count = on ? 0 : COUNT; if (on) { musicSync(); show('pause'); tell('Paused.'); } else { show('play'); tell('3, 2, 1.'); }
}
const JUMP = { Space: 1, ArrowUp: 1, KeyW: 1, Enter: 1 };
cv.addEventListener('pointerdown', e => { e.preventDefault(); audioInit(); hold('p' + e.pointerId); });
addEventListener('pointerup', e => drop('p' + e.pointerId)); addEventListener('pointercancel', e => drop('p' + e.pointerId));
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const typing = e.target.tagName === 'INPUT';
  if (state === 'play' && !paused) {
    if (JUMP[e.code] && e.target.id !== 'pause') { e.preventDefault(); if (!e.repeat) { audioInit(); hold(e.code); } }
    else if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); pause(true); }
    else if (e.code === 'KeyM') sound();
    return;
  }
  if (e.code === 'Escape') { e.preventDefault(); if (paused) pause(false); else if (state === 'board') back(); }
  else if (!typing && e.code === 'KeyM') sound();
  else if (!typing && (e.code === 'ArrowDown' || e.code === 'ArrowUp')) { e.preventDefault(); move(e.code === 'ArrowDown' ? 1 : -1); }
  else if (JUMP[e.code] && !e.repeat && (e.target === document.body || e.target === cv)) { const b = first(); if (b) { e.preventDefault(); audioInit(); b.click(); } }
});
addEventListener('keyup', e => drop(e.code));
const openScreen = () => [...document.querySelectorAll('.scr')].find(s => !s.hidden && !s.inert);
const first = () => { const s = openScreen(); return s && s.querySelector('[data-first]'); };
function move(d) {
  const s = openScreen(); if (!s) return;
  const all = [...s.querySelectorAll('button, a, input')].filter(b => b.offsetParent && !b.disabled), i = all.indexOf(document.activeElement);
  if (all.length) all[(i + d + all.length) % all.length].focus();
}
const padWas = {};
function gamepad() {
  const list = navigator.getGamepads ? navigator.getGamepads() : []; let any = null;
  for (const g of list) if (g && g.connected) { any = g; break; }
  if (!any) return;
  const down = i => !!(any.buttons[i] && any.buttons[i].pressed), y = any.axes[1] || 0;
  const now = { a: down(0) || down(1) || down(2) || down(3), start: down(9), up: down(12) || y < -0.6, dn: down(13) || y > 0.6 }, hit = k => now[k] && !padWas[k];
  if (hit('start')) { if (state === 'play') pause(!paused); else if (first()) first().click(); }
  else if (state === 'play' && !paused) { if (hit('a')) hold('pad'); }
  else { if (hit('a')) { const s = openScreen(), b = document.activeElement; if (s) (s.contains(b) && b !== s ? b : first()).click(); } if (hit('dn')) move(1); if (hit('up')) move(-1); }
  if (!now.a) drop('pad');
  Object.assign(padWas, now);
}
function sound() { setSound(!AU.on); label(); }
function label() { for (const b of document.querySelectorAll('.snd')) b.textContent = 'Sound ' + (AU.on ? 'on' : 'off'); }
function back() { if (G && G.over) { state = 'end'; $('e-form').hidden = posted || !ranked || !G.score; $('e-msg').textContent = ''; lead(false); show('end'); if (ranked && top10 && !posted) target(); } else { state = 'title'; show('title'); } }
for (const b of document.querySelectorAll('[data-do]')) b.addEventListener('click', () => { audioInit(); ({ run: start, next: go, resume: () => pause(false), pause: () => pause(true), sound, board: () => board(), back })[b.dataset.do](); });
$('s-title').addEventListener('click', e => { if (!e.target.closest('button, a') && state === 'title') { audioInit(); start(); } });
$('s-card').addEventListener('click', e => { if (!e.target.closest('button') && state === 'card') go(); });
$('e-form').addEventListener('submit', send);
addEventListener('contextmenu', e => { if (e.target.tagName !== 'INPUT') e.preventDefault(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!SAVED) pause(true); AU.music = false; musicSync(); } });
addEventListener('blur', () => { if (!SAVED) pause(true); });

const zoomed = () => !!window.visualViewport && visualViewport.scale > 1.01;
if (window.visualViewport) visualViewport.addEventListener('resize', () => document.documentElement.classList.toggle('zoomed', zoomed()));
function resize() {
  if (Q.has('sheet') || zoomed()) return;
  const vw = innerWidth, vh = innerHeight, d = Math.max(1, devicePixelRatio || 1), snap = f => Math.max(1, Math.round(f * d)) / d;
  S = Math.max(1, snap(Math.min(vw / 228, vh / 170)));      // one game pixel = a whole number of screen pixels
  U = Math.max(1, Math.floor(Math.min(S, vh / 186, vw / 214) * d) / d);
  W = Math.ceil(vw / S); H = Math.ceil(vh / S);
  cv.width = W; cv.height = H; cv.style.width = W * S + 'px'; cv.style.height = H * S + 'px';
  document.documentElement.style.setProperty('--u', U + 'px'); document.documentElement.style.setProperty('--s', S + 'px'); document.documentElement.classList.toggle('wide', H < 260);
  const cs = getComputedStyle($('safe')), n = k => Math.ceil((parseFloat(cs[k]) || 0) / S);
  safe = { t: n('paddingTop'), r: n('paddingRight'), b: n('paddingBottom'), l: n('paddingLeft') };
  hudH = H < 260 ? 28 : 45; gy = base = H < 260 ? H - 32 - safe.b : Math.round(H * 0.72);
  pauseW = Math.ceil(Math.max(48, 18 * S) / S) - 4;
  for (const k in BG) delete BG[k];
  icons();
}
/* build the backdrops one per tick while the title is up, so the level change does not freeze a phone for ~0.4 s */
let warmT = 0;
function warm() { clearTimeout(warmT); let i = 0; const next = () => { if (i < LEVELS.length) { if (!BG[i]) BG[i] = buildBG(i); i++; warmT = setTimeout(next, 120); } }; warmT = setTimeout(next, 250); }
addEventListener('resize', () => { resize(); warm(); }); addEventListener('orientationchange', () => { resize(); warm(); });

/* ---------- sprite sheet (debug + the outfit line-up) ---------- */
function sheet() {
  const line = (n, d) => [n, [d.stand, ...d.run, d.up, d.down, d.peace]];
  const sc = 4, list = [...DUDE.map((d, i) => line(FITS[i].name, d)), line('DARK LEVELS', LIT[2]), line('HEADPHONES', STARRED[3]), ...FAN.map((f, i) => ['FAN ' + (i + 1), [...f.idle, ...f.run, f.selfie]])];
  document.querySelectorAll('.scr').forEach(s => { s.hidden = true; });
  cv.width = 20 + 12 * CW * sc; cv.height = list.length * (CH * sc + 14) + 70; cv.style.width = cv.width + 'px'; cv.style.height = cv.height + 'px';
  document.body.style.position = 'static'; document.documentElement.style.overflow = 'auto'; document.body.style.overflow = 'auto';
  cx.imageSmoothingEnabled = false; cx.fillStyle = '#5b3380'; cx.fillRect(0, 0, cv.width, cv.height);
  list.forEach(([n, fr], j) => { text(n, 8, j * (CH * sc + 14) + 4, 1); fr.forEach((f, i) => big(f, 8 + i * CW * sc, j * (CH * sc + 14) + 12, sc)); });
  const y = list.length * (CH * sc + 14) + 6;
  [USB, DONUT, CAM, BANG, PHONES, BIRD[0], BIRD[1]].reduce((x, s) => { big(s, x, y, sc); return x + s.width * sc + 14; }, 10);
  text('ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789 :.,!?-+\'/><%#_&·()', 480, y + 6, 2); text('GRLS CRY ×12', 480, y + 30, 3);
}

if (Q.has('sheet')) sheet();
else {
  resize(); warm(); label();
  if (HOVER) document.querySelectorAll('.key').forEach(k => { k.textContent = 'Space'; });
  try { $('e-name').value = localStorage.getItem('gc-name') || ''; } catch (e) {}
  $('t-best').textContent = best ? 'Your best ' + num(best) : '';
  if (CARD) document.querySelectorAll('.scr').forEach(s => { s.hidden = true; });
  else if (SAVED || Q.has('lvl')) start();
  else show('title', -1);
  const end = Q.get('end');
  if (end) { start(); G.lvl = end === 'lose' ? 2 : 3; G.over = end; G.usb = end === 'nousb' ? 0 : 184; G.score = end === 'nousb' ? 600 : 6120; G.bonus = 600; G.tick = (SIM.CLOCK - (end === 'lose' ? 0 : 12)) * SIM.HZ; G.p.x = end === 'nousb' ? SIM.LEN[3] : 1400; ranked = true; finish(); }
  window.__gc = { get state() { return state; }, get G() { return G; }, get V() { return V; }, get W() { return W; }, get S() { return S; }, get paused() { return paused; }, get count() { return count; }, get run() { return SIM.pack(runs); }, DUDE, FINAL, get au() { return { buf: AU.buf && AU.buf.duration, playing: !!AU.src, pos: AU.src ? (AU.pos + AU.ctx.currentTime - AU.t0) % LOOP : AU.pos, ctx: AU.ctx && AU.ctx.state }; } };
  requestAnimationFrame(frame);
}
})();
