// APP=1 : la vraie app (v2/), le faux Supabase des bancs sur la même origine. Sinon : la page réduite au minuteur.
const https = require('https'), fs = require('fs'), path = require('path');
const APP = process.env.APP === '1', BASE = 'https://swwygywahfdenyzotrce.supabase.co', ICI = 'https://localhost:8443';
const B = APP ? require('../tests/banc/cibles-44-48.js') : null, faux = APP ? B.fauxSupabase() : null;
let ordre = { n: 0 };
const appareils = new Set(), court = (e) => e.slice(0, e.startsWith('android:') ? 11 : 30) + '…' + require('crypto').createHash('sha256').update(e).digest('hex').slice(0, 6);
const T = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
https.createServer({ key: fs.readFileSync('/tmp/k.pem'), cert: fs.readFileSync('/tmp/c.pem') }, (q, r) => {
  const u = new URL(q.url, ICI); let b = '';
  if (u.pathname === '/dit') { q.on('data', (d) => { b += d; }).on('end', () => { fs.appendFileSync('/tmp/page.log', b + '\n'); r.end('ok'); }); return; }
  if (u.pathname === '/ordre') { r.setHeader('Cache-Control', 'no-store'); r.end(JSON.stringify(ordre)); return; }
  if (u.pathname === '/donner') { ordre = { n: ordre.n + 1, quoi: u.searchParams.get('quoi'), s: Number(u.searchParams.get('s')) }; r.end('ok'); return; }
  // Les appareils, comme la base les garde. Le journal ne montre jamais une adresse entière.
  if (APP && /push_abonnement|notifs_reglages/.test(u.pathname)) {
    q.on('data', (d) => { b += d; }).on('end', () => {
      const j = b ? JSON.parse(b) : {}, e = j.p_endpoint || '', note = (x) => fs.appendFileSync('/tmp/page.log', Date.now() + ' BASE ' + x + ' | appareils : ' + [...appareils].map(court).join(', ') + '\n');
      const rendre = (x) => { r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify(x)); };
      if (/_poser$/.test(u.pathname) && e) { appareils.add(e); note('range ' + court(e)); return rendre(null); }
      if (/_quitter$/.test(u.pathname)) { appareils.delete(e); note('retire ' + court(e)); return rendre(null); }
      if (/reglages_lire/.test(u.pathname)) return rendre({ types: [{ type: 'reaction', libelle: 'Une réaction', actif: true }], calmes_de: '22:00', calmes_a: '08:00', montrer_debut: false });
      const vu = (u.searchParams.get('endpoint') || '').replace(/^eq\./, '');
      rendre(vu ? (appareils.has(vu) ? [{ id: 1 }] : []) : [...appareils].map((x, i) => ({ id: i })));
    });
    return;
  }
  if (APP && /^\/(rest|auth|functions|storage|realtime)\/v1/.test(u.pathname)) {
    q.on('data', (d) => { b += d; }).on('end', () => faux({
      request: () => ({ url: () => BASE + q.url, method: () => q.method, headers: () => q.headers, postDataJSON: () => (b ? JSON.parse(b) : null), postData: () => b }),
      fulfill: (o) => { r.writeHead(o.status || 200, Object.assign({}, o.headers, o.contentType ? { 'content-type': o.contentType } : {})); r.end(o.body || ''); }, abort: () => r.destroy()
    }).catch((e) => { r.statusCode = 500; r.end(String(e)); }));
    return;
  }
  if (APP && u.pathname === '/essai-app.js') { r.setHeader('Content-Type', 'text/javascript'); r.end('window.__U=' + JSON.stringify(B.U) + ';' + fs.readFileSync('essai/app.js', 'utf8')); return; }
  const fichier = path.join('v2', u.pathname);
  const page = u.pathname === '/' || !path.extname(u.pathname) || /\.html$/.test(u.pathname);
  const f = page ? (APP ? 'v2/index.html' : 'essai/essai.html') : fichier;
  fs.readFile(f, (e, d) => {
    if (e) { r.statusCode = 404; r.end(); return; }
    if (APP && page) d = String(d).split(BASE).join(ICI).replace('<script defer src="/js/secours.js">', '<script src="/essai-app.js"></script>\n<script defer src="/js/secours.js">');
    if (APP && f === path.join('v2', 'js', 'config.js')) d = String(d).split(BASE).join(ICI);
    if (APP && f === path.join('v2', 'service-worker.js')) {   // le partage raconté pas à pas
      const t = String(d), k = "const recu = await req.formData(), fichier = recu.get('fichier'), texte = fichier ? null : recu.get('texte');";
      if (!t.includes(k)) throw new Error('le partage a changé dans le service worker');
      d = "const DIT = (x) => fetch('/dit', { method: 'POST', body: Date.now() + ' SW ' + x }).catch(() => 0);\n" + t
        .replace(k, "const corps = await req.clone().text().then((x) => x.length + ' octets ' + JSON.stringify(x.slice(0, 420)), (e) => 'ILLISIBLE ' + e); DIT('corps ' + corps);\n" + k + "\n  DIT('recu ' + [...recu.keys()].join(',') + ' fichier=' + (fichier && (typeof fichier === 'string' ? 'texte:' + fichier : fichier.name + ':' + fichier.size + ':' + fichier.type)));")
        .replace("rangerPartage(req).catch(() => null)", "rangerPartage(req).then(() => DIT('range'), (e) => DIT('PANNE ' + e))");
    }
    r.setHeader('Content-Type', T[path.extname(f)] || 'application/octet-stream'); r.end(d);
  });
}).listen(8443);
