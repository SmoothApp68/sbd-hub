const https = require('https'), fs = require('fs'), path = require('path');
let ordre = { n: 0 };
const T = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
https.createServer({ key: fs.readFileSync('/tmp/k.pem'), cert: fs.readFileSync('/tmp/c.pem') }, (q, r) => {
  const u = new URL(q.url, 'https://x'); let b = '';
  if (u.pathname === '/dit') { q.on('data', (d) => { b += d; }).on('end', () => { fs.appendFileSync('/tmp/page.log', b + '\n'); r.end('ok'); }); return; }
  if (u.pathname === '/ordre') { r.setHeader('Cache-Control', 'no-store'); r.end(JSON.stringify(ordre)); return; }
  if (u.pathname === '/donner') { ordre = { n: ordre.n + 1, quoi: u.searchParams.get('quoi'), s: Number(u.searchParams.get('s')) }; r.end('ok'); return; }
  const f = ['/', '/index.html', '/essai.html'].includes(u.pathname) ? 'essai/essai.html' : path.join('v2', u.pathname === '/' ? 'index.html' : u.pathname);
  fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; r.end(); return; } r.setHeader('Content-Type', T[path.extname(f)] || 'application/octet-stream'); r.end(d); });
}).listen(8443);
