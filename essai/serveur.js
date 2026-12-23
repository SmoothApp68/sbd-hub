const https = require('https'), fs = require('fs'), path = require('path');
let ordre = { n: 0 };
const T = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
https.createServer({ key: fs.readFileSync('/tmp/k.pem'), cert: fs.readFileSync('/tmp/c.pem') }, (q, r) => {
  const u = new URL(q.url, 'https://x'); let b = '';
  if (u.pathname === '/dit') { q.on('data', (d) => { b += d; }).on('end', () => { fs.appendFileSync('/tmp/page.log', b + '\n'); r.end('ok'); }); return; }
  if (u.pathname === '/ordre') { r.setHeader('Cache-Control', 'no-store'); r.end(JSON.stringify(ordre)); return; }
  if (u.pathname === '/donner') { ordre = { n: ordre.n + 1, quoi: u.searchParams.get('quoi'), s: Number(u.searchParams.get('s')) }; r.end('ok'); return; }
  if (u.pathname === '/api/widget') {
    fs.appendFileSync('/tmp/widget.log', Date.now() + ' lu\n');
    const f = '/tmp/apercu.json'; r.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (!fs.existsSync(f)) { r.statusCode = 404; r.end('{"erreur":"introuvable"}'); return; }
    r.end(fs.readFileSync(f)); return;
  }
  if (/^\/widget\/.*\.webp$/.test(u.pathname)) { const i = 'essai/' + path.basename(u.pathname); if (fs.existsSync(i)) { r.setHeader('Content-Type', 'image/webp'); r.end(fs.readFileSync(i)); } else { r.setHeader('Content-Type', 'text/html'); r.end('page'); } return; }
  const f = (u.pathname === '/' || u.pathname === '/essai.html') ? 'essai/essai.html' : path.join('v2', u.pathname === '/' ? 'index.html' : u.pathname);
  fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; r.end(); return; } r.setHeader('Content-Type', T[path.extname(f)] || 'application/octet-stream'); r.end(d); });
}).listen(8443);
