// api/scores.js — the scoreboard for /play.
//
//   GET                         → { top: [{ name, score }], total }
//   POST { name, run, v }       → { score, rank, total, top }
//   DELETE { name }             → takes a name off the board (header x-admin-secret)
//
// The browser never sends a score. It sends the ticks at which the button changed, and the run is played again
// here with the game's own rules (play/sim.js); the score is whatever that replay gives. A made-up score cannot be
// posted. A script that works out a perfect run and sends its ticks still can.

const crypto = require('crypto');
const SIM = require('../play/sim.js');
const { hit, blocked, clientIp } = require('./_rate.js');
const store = require('./_store.js');

const BOARD = 'gcplay:v' + SIM.VERSION + ':best', RUN = 'gcplay:run:', TOP = 10, MIN = 60 * 1000;
const NAME = /^[A-Z0-9][A-Z0-9 ._!-]{0,11}$/;

// Words that never go on the board, in ROT13 so this public file does not print them.
// ANYWHERE is matched inside a name, WORD only as a whole word.
const rot = s => s.replace(/[A-Z]/g, c => String.fromCharCode((c.charCodeAt(0) - 52) % 26 + 65));
const ANYWHERE = rot('AVTTRE AVTTN SNTTBG XVXR PUVAX FCVPX JRGONPX GENAAL ERGNEQ PHAG ENCVFG UVGYRE ANMV CRQB CNRQB ZBYRFG SHPX CHFFL CRAVF INTVAN OVGPU JUBER FYHG QVYQB OYBJWBO CBEA TBBX QLXR WVMM').split(' ');
const WORD = new Set(rot('ENCR SNT SNTF FCVP PBBA XXX PHZ PBPX QVPX GVG GVGF NANY NAHF FRK UBR UBRF NFF FUVG GJNG JNAX UBZB CNXV WNC XLF AVT').split(' '));
const plain = s => s.replace(/[013457!89]/g, c => ({ 0: 'O', 1: 'I', 3: 'E', 4: 'A', 5: 'S', 7: 'T', '!': 'I', 8: 'B', 9: 'G' })[c]);
function rude(name) {
  const p = plain(name), run = p.replace(/[^A-Z]/g, ''), squeezed = run.replace(/(.)\1+/g, '$1');
  const one = w => w.replace(/(.)\1+/g, '$1');
  return ANYWHERE.some(w => run.includes(w) || squeezed.includes(one(w))) || WORD.has(run) || p.split(/[^A-Z]+/).some(w => WORD.has(w));
}

const list = flat => { const out = []; for (let i = 0; i < flat.length; i += 2) out.push({ name: flat[i], score: +flat[i + 1] }); return out; };
const topOf = [['ZREVRANGE', BOARD, 0, TOP - 1, 'WITHSCORES'], ['ZCARD', BOARD]];

module.exports = async function handler(req, res) {
  const say = (code, body) => res.status(code).json(body), ip = clientIp(req);
  res.setHeader('Cache-Control', 'no-store');
  if (!store.ready()) return say(503, { error: 'The scoreboard is offline.' });
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = null; } }
  try {
    if (req.method === 'GET') {
      if (!hit('scores-get:' + ip, 60, MIN)) return say(429, { error: 'Too many requests. Wait a minute.' });
      const [top, total] = await store.run(topOf);
      return say(200, { top: list(top), total });
    }
    if (req.method === 'POST') {
      if (!hit('scores-post:' + ip, 12, 10 * MIN)) return say(429, { error: 'Too many posts. Wait a few minutes.' });
      if (!b || typeof b.name !== 'string') return say(400, { error: 'That run could not be read.' });
      if (b.v !== SIM.VERSION) return say(409, { error: 'The game was updated. Refresh the page and run again.' });
      const name = b.name.slice(0, 40).trim().replace(/\s+/g, ' ').toUpperCase();
      if (!NAME.test(name)) return say(422, { error: 'Use 1 to 12 letters or numbers.' });
      if (rude(name)) return say(422, { error: 'Pick another name.' });
      const ticks = SIM.unpack(b.run);
      if (!ticks || !ticks.length) return say(400, { error: 'That run could not be read.' });
      const G = SIM.replay(ticks), score = G.score;
      if (score < 1) return say(400, { error: 'No points in that run.' });
      const key = RUN + crypto.createHash('sha256').update(b.run).digest('hex').slice(0, 32);
      const [fresh] = await store.run([['SET', key, name, 'NX', 'EX', 60 * 60 * 24 * 90]]);
      if (!fresh) return say(409, { error: 'That run is already on the board.' });
      let out;
      try { out = await store.run([['ZADD', BOARD, 'GT', score, name], ['ZREVRANK', BOARD, name], ['ZSCORE', BOARD, name], ...topOf]); }
      catch (e) { await store.run([['DEL', key]]).catch(() => {}); throw e; }
      return say(200, { score, best: +out[2], rank: out[1] + 1, top: list(out[3]), total: out[4] });
    }
    if (req.method === 'DELETE') {
      const secret = process.env.ADMIN_SECRET || '', given = String((req.headers && req.headers['x-admin-secret']) || ''), h = s => crypto.createHash('sha256').update(s).digest();
      if (blocked('scores-admin:' + ip, 8, 15 * MIN)) return say(429, { error: 'Too many tries. Wait 15 minutes.' });
      if (!secret || !crypto.timingSafeEqual(h(secret), h(given))) { hit('scores-admin:' + ip, 8, 15 * MIN); return say(401, { error: 'Wrong password.' }); }
      const [gone] = await store.run([['ZREM', BOARD, String((b && b.name) || '').trim().toUpperCase()]]);
      return say(gone ? 200 : 404, { removed: gone });
    }
    res.setHeader('Allow', 'GET, POST, DELETE');
    return say(405, { error: 'Not allowed.' });
  } catch (e) {
    console.error('scores', e.message);
    return say(503, { error: 'The scoreboard is offline. Try again in a minute.' });
  }
};
module.exports.rude = rude;
