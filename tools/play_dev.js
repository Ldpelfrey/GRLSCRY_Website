#!/usr/bin/env node
/* Local server for the game: the site's files with the headers from vercel.json, plus /api/scores with an in-memory board.
     node tools/play_dev.js [port]      (default 8898; scores vanish when it stops) */
process.env.PLAY_STORE = 'memory';
process.env.ADMIN_SECRET = process.env.ADMIN_SECRET || 'local';
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.dirname(__dirname), scores = require('../api/scores.js');
const RULES = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8')).headers.map(r => [new RegExp('^' + r.source + '$'), r.headers]);
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp4': 'video/mp4' };
http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  for (const [rx, hs] of RULES) if (rx.test(p)) for (const h of hs) if (h.key !== 'Strict-Transport-Security') res.setHeader(h.key, h.value.replace('; upgrade-insecure-requests', ''));
  if (p === '/api/scores') {
    let body = ''; req.on('data', d => { body += d; }).on('end', () => {
      try { req.body = JSON.parse(body); } catch (e) { req.body = body; }
      res.status = c => { res.statusCode = c; return res; }; res.json = o => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
      scores(req, res);
    });
    return;
  }
  let f = path.join(ROOT, p); if (!f.startsWith(ROOT)) { res.statusCode = 403; return res.end(); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { res.statusCode = 404; return res.end('404'); }
  res.setHeader('Content-Type', TYPE[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(res);
}).listen(+process.argv[2] || 8898, '127.0.0.1');
