#!/usr/bin/env node
// tests/banc/pouls.js — LE POULS D'UNE SÉANCE (23/12/2026), dans la vraie app, navigateur réel, faux Supabase, une montre de papier : d'abord par
// le navigateur (Web Bluetooth simulé), puis tenue par l'app Android (`?enveloppe=5`, l'enveloppe parle à la page). Et le repos DANS L'APP ANDROID (`?enveloppe=4`, notifications permises) : ce chemin n'était joué nulle part, il plantait à la première série ; puis par la conversation directe (`?enveloppe=7`), Chrome refusant le site.
//
//   node tests/banc/pouls.js
//   CAPTURES=<dossier> node tests/banc/pouls.js      # + captures
'use strict';
const path = require('path');
const fs = require('fs');
const R = path.join(__dirname, '../..');
const { chromium } = require(path.join(R, 'node_modules/playwright-core'));
const Garde = require(path.join(R, 'tests/banc/garde-reseau.js'));
const { creer } = require(path.join(R, 'v2-atelier/banc/serveur-pages.js'));
const Verrou = require(path.join(R, 'tests/banc/verrou.js'));
const Horloge = require(path.join(R, 'tests/banc/horloge.js'));
const { U, fauxSupabase } = require(path.join(R, 'tests/banc/cibles-44-48.js'));
const CHROME = process.env.CHROME_BIN || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const CAPTURES = process.env.CAPTURES || null;
if (CAPTURES) fs.mkdirSync(CAPTURES, { recursive: true });

let ko = 0;
const verifier = (c, m, d) => { console.log((c ? '   ✅ ' : '   ❌ ') + m + (c || d === undefined ? '' : '  → ' + d)); if (!c) ko++; };
const texte = (page, sel) => page.evaluate((s) => { const n = document.querySelector(s); return n && !n.hidden && n.getBoundingClientRect().height > 0 ? n.innerText.replace(/\s+/g, ' ').trim() : ''; }, sel);
const attendre = (page, sel, motif) => page.waitForFunction((a) => { const n = document.querySelector(a[0]); return !!n && !n.hidden && new RegExp(a[1]).test(n.innerText.replace(/\s+/g, ' ')); }, [sel, motif], { timeout: 15000 })
  .then(() => true, () => false);

// L'app Android tient la montre : l'enveloppe de papier parle la première, garde les mesures, rend ce que la page n'a pas rangé.
async function androidTient(ctx, base) {
  const photo = (n) => (CAPTURES ? page.screenshot({ path: path.join(CAPTURES, n + '.png') }) : null);
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    const E = window.__enveloppe = { ordres: [], m: { possible: true, etat: 'eteint', raison: '', nom: '', connue: true, liste: [] }, points: [] };
    Object.assign(E.m, JSON.parse(sessionStorage.getItem('enveloppe-deja') || '{}'));
    const c = new MessageChannel();
    E.dire = (avec) => c.port1.postMessage(JSON.stringify({ montre: Object.assign({}, E.m, avec ? { points: E.points } : {}) }));
    c.port1.onmessage = (e) => {
      const o = JSON.parse(e.data); E.ordres.push(o);
      E.points = E.points.filter((p) => p[0] > o.depuis);
      if (o.montre === 'demarrer') { E.m = Object.assign(E.m, { etat: 'recherche', seance: o.seance }); E.dire(); }
      if (o.montre === 'lire') E.dire(true);
      if (o.montre === 'oublier') { Object.assign(E.m, { etat: 'eteint', nom: '', connue: false }); delete E.m.seance; E.points = []; E.dire(); }
      if (o.montre === 'arreter') { E.dire(true); E.m = Object.assign(E.m, { etat: 'eteint', nom: '' }); delete E.m.seance; E.points = []; E.dire(); }
    };
    // Le plus tôt possible : l'enveloppe parle souvent avant que la page ait relu la séance en cours.
    window.addEventListener('DOMContentLoaded', () => window.dispatchEvent(new MessageEvent('message', { data: JSON.stringify({ montre: E.m }), ports: [c.port2] })));
  });
  const ordres = () => page.evaluate(() => window.__enveloppe.ordres);
  await page.goto(base + '/saisie?enveloppe=5', { waitUntil: 'load' });
  await page.waitForSelector('button.demarrer', { timeout: 60000 });
  await page.waitForTimeout(500);
  verifier((await ordres()).length === 0, 'app Android : sans séance, la montre n’est pas cherchée', JSON.stringify(await ordres()));
  await page.evaluate(() => document.querySelector('button.demarrer').click());
  verifier(await attendre(page, '.bandeau-montre', 'Je cherche ta montre') && await texte(page, '#pouls-seance') === '', 'app Android : la séance démarre, la montre se cherche seule, sans liste ni bouton', JSON.stringify(await ordres()));
  await page.evaluate(() => { const E = window.__enveloppe, t = Math.floor(Date.now() / 1000); E.points = Array.from({ length: 90 }, (_, i) => [t + 1 + i, 100 + (i < 45 ? i : 90 - i)]); Object.assign(E.m, { etat: 'direct', nom: 'Montre A' }); E.dire(); });
  verifier(await attendre(page, '.bandeau-montre', '^Montre$'), 'app Android : la montre est là');
  await photo('6-android');
  await page.waitForFunction(() => window.__enveloppe.ordres.filter((o) => o.montre === 'lire').length >= 2, null, { timeout: 20000 });
  verifier((await ordres()).filter((o) => o.montre === 'lire').pop().depuis > 0, 'app Android : ce que la page a rangé n’est plus redemandé', JSON.stringify(await ordres()));
  // L'app balayée puis rouverte par son icône : l'accueil, pas l'écran de séance. La montre revient quand même.
  await page.goto(base + '/?enveloppe=5', { waitUntil: 'load' });
  const reprise = await page.waitForFunction(() => window.__enveloppe.ordres.some((o) => o.montre === 'demarrer'), null, { timeout: 20000 }).then(() => true, () => false);
  verifier(reprise && await page.locator('#vue-seance').isHidden(), 'app Android rouverte sur l’accueil en pleine séance : la montre se cherche seule', JSON.stringify(await ordres()));
  await page.goto(base + '/saisie?enveloppe=5', { waitUntil: 'load' });
  await page.waitForSelector('#vue-seance .bloc-seance');
  await page.waitForFunction(() => window.__enveloppe.ordres.some((o) => o.montre === 'demarrer'));
  await page.evaluate(() => { const E = window.__enveloppe; Object.assign(E.m, { etat: 'direct', nom: 'Montre A' }); E.dire(); });
  const l = page.locator('#vue-seance .bloc-seance').nth(0).locator('.ligne-serie').nth(0), c = l.locator('input');
  await c.nth(0).fill('80'); await c.nth((await c.count()) - 1).fill('8'); await l.locator('.ok-serie').click();
  await page.evaluate(() => { const E = window.__enveloppe, t = E.dernier = Math.floor(Date.now() / 1000) + 200; E.points.push([t, 171]); });
  await page.locator('#btn-terminer-bas').click();
  await page.locator('button', { hasText: 'Enregistrer la séance' }).click();
  await page.waitForSelector('#toast-recap:not([hidden])', { timeout: 30000 });
  const range = await page.evaluate((u) => new Promise((ok) => { const r = indexedDB.open('trainhub-pouls-' + u); r.onsuccess = () => { const q = r.result.transaction('pouls').objectStore('pouls').getAll(); q.onsuccess = () => ok(q.result.map((x) => [x.points.length, x.points[x.points.length - 1].bpm])); }; }), U);
  verifier(JSON.stringify(range) === '[[91,171]]', 'app Android : la dernière mesure, encore dans l’enveloppe, est rangée avec la séance', JSON.stringify(range));
  verifier((await ordres()).some((o) => o.montre === 'arreter'), 'app Android : la montre est lâchée à la fin');
  // Le téléphone a changé de mains : la montre retenue a été choisie par un autre compte. Elle s'oublie, elle ne se relie pas seule.
  await page.evaluate(() => localStorage.setItem('th-v2-montre-de', '99999999-0000-4000-8000-000000000000'));
  await page.goto(base + '/saisie?enveloppe=5', { waitUntil: 'load' });
  await page.waitForSelector('button.demarrer', { timeout: 60000 });
  await page.evaluate(() => document.querySelector('button.demarrer').click());
  await page.waitForFunction(() => document.querySelectorAll('#vue-seance .ligne-serie').length > 0, null, { timeout: 30000 });
  await page.waitForTimeout(500);
  const autre = (await ordres()).map((o) => o.montre);
  verifier(autre.includes('oublier') && !autre.includes('demarrer') && await texte(page, '.bandeau-montre') === '', 'app Android : la montre d’un autre compte s’oublie, elle ne se relie jamais seule', JSON.stringify(autre));
  // Choisie par ce compte : elle est à lui, et la séance suivante la retrouve.
  await page.locator('#bandeau-seance button', { hasText: '⋯' }).click();
  await page.waitForSelector('.menu-montre'); await page.locator('.menu-montre').click();
  verifier(await page.evaluate((u) => localStorage.getItem('th-v2-montre-de') === u, U) && (await ordres()).some((o) => o.montre === 'demarrer'), 'app Android : la montre choisie porte le compte qui l’a choisie', JSON.stringify(await ordres()));
  // Choisie avant que la page note le compte (CEC-2) : elle mesure déjà la séance en cours, une mise à jour ne la coupe pas.
  await page.evaluate(() => {
    localStorage.removeItem('th-v2-montre-de');
    sessionStorage.setItem('enveloppe-deja', JSON.stringify({ etat: 'direct', nom: 'Montre A', seance: window.__enveloppe.ordres.filter((o) => o.montre === 'demarrer').pop().seance }));
  });
  await page.goto(base + '/saisie?enveloppe=5', { waitUntil: 'load' });
  const gardee = await attendre(page, '.bandeau-montre', '^Montre$');
  await page.waitForTimeout(500);
  verifier(gardee && !(await ordres()).some((o) => o.montre === 'oublier' || o.montre === 'arreter') && await page.evaluate((u) => localStorage.getItem('th-v2-montre-de') === u, U), 'app Android : une montre qui mesure déjà cette séance reste, et prend le compte de la personne', JSON.stringify(await ordres()));
  await page.close();   // un seul onglet a la main
}

// Le repos par la conversation directe (`?enveloppe=7`), dans le cas du 24/12/2026 : Chrome refuse les notifications du site.
async function reposDirect(ctx, base) {
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    Object.defineProperty(Notification, 'permission', { get: () => 'denied' });
    const E = window.__enveloppe = { ordres: [], raison: '' }, c = new MessageChannel();
    E.dire = (plus) => c.port1.postMessage(JSON.stringify({ repos: Object.assign({ raison: E.raison, fin: 0, demandable: false }, plus) }));
    c.port1.onmessage = (e) => { const o = JSON.parse(e.data); if (o.repos) { E.ordres.push(o); E.dire(); } };
    window.addEventListener('DOMContentLoaded', () => window.dispatchEvent(new MessageEvent('message', { data: JSON.stringify({ montre: { possible: false, etat: 'eteint', liste: [] } }), ports: [c.port2] })));
  });
  const ordres = (quoi) => page.evaluate((q) => window.__enveloppe.ordres.filter((o) => o.repos === q), quoi);
  const valider = async (i) => {
    const l = page.locator('#vue-seance .bloc-seance').nth(0).locator('.ligne-serie').nth(i), c = l.locator('input');
    await c.nth(0).fill('80'); await c.nth((await c.count()) - 1).fill('8'); await l.locator('.ok-serie').click();
  };
  await page.goto(base + '/saisie?enveloppe=7', { waitUntil: 'load' });
  await page.waitForSelector('#vue-seance .bloc-seance .ligne-serie', { timeout: 60000 });   // la séance laissée ouverte par le scénario d'avant
  await valider(0);
  await page.waitForFunction(() => window.__enveloppe.ordres.some((o) => o.repos === 'poser'), null, { timeout: 15000 }).catch(() => {});
  const pose = await ordres('poser');
  verifier(pose.length === 1 && pose[0].fin > 0 && /^Ensuite : /.test(pose[0].texte) && pose[0].debut < pose[0].fin && !!pose[0].valeur && pose[0].nom === '' && await texte(page, '#repos-seance') === '', 'site refusé par Chrome : le repos part quand même, une seule fois, et rien ne s’explique à tort', JSON.stringify(pose));
  await page.evaluate((fin) => window.__enveloppe.dire({ geste: 'fin', fin: fin + 15000 }), pose[0].fin);
  await page.waitForTimeout(1500);
  verifier((await ordres('poser')).length === 1, '+15 s sur la carte : la page suit, sans renvoyer l’heure', JSON.stringify(await ordres('poser')));
  await page.evaluate(() => { window.__enveloppe.raison = 'interdit'; window.__enveloppe.dire(); });
  verifier(await attendre(page, '#repos-seance', 'Android bloque les notifications de TrainBase.*Régler.*Fermer'), 'Android refuse : la séance dit pourquoi, avec « Régler »', await texte(page, '#repos-seance'));
  if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, '7-repos-explique.png') });
  await page.locator('#repos-seance button', { hasText: 'Fermer' }).click();
  await page.waitForTimeout(1500);
  verifier(await texte(page, '#repos-seance') === '', '« Fermer » : la ligne ne revient pas de la séance', await texte(page, '#repos-seance'));
  await page.close();
}

(async () => {
  const rendre = await Verrou.prendre('pouls');
  const serveur = creer({ racine: path.join(R, 'v2') });
  const port = await Verrou.ecouter(serveur);
  const nav = await Garde.lancer(chromium, { executablePath: CHROME, args: ['--no-sandbox'] });
  const errs = [], corps = [];
  try {
    const ctx = await nav.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 2, serviceWorkers: 'block', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
    if (Horloge.DECALAGE) await ctx.addInitScript(Horloge.scriptNavigateur(Horloge.DECALAGE));
    await ctx.addInitScript((u) => {
      const J = JSON.stringify({ access_token: 'faux', refresh_token: 'faux', expires_at: 4102444800, token_type: 'bearer', user: { id: u, email: 'cibles@test' } });
      localStorage.setItem('th-v2-auth', J);
      const vr = Storage.prototype.removeItem; Storage.prototype.removeItem = function (c) { if (c === 'th-v2-auth') return; return vr.call(this, c); };
      const vs = Storage.prototype.setItem; Storage.prototype.setItem = function (c, v) { return vs.call(this, c, c === 'th-v2-auth' ? J : v); };
      // Le temps qui passe entre deux battements, sans l'attendre.
      window.__saut = 0;
      const D = Date;
      // Le même prototype que la vraie `Date`, comme `horloge.js` : une classe dérivée n'est plus une `Date` pour l'app une fois l'horloge fixée.
      const S = function (...a) { return a.length ? new D(...a) : new D(D.now() + window.__saut); };
      S.prototype = D.prototype; S.now = () => D.now() + window.__saut; S.parse = D.parse; S.UTC = D.UTC;
      window.Date = S;
      // La montre de papier.
      const m = window.__montre = { f: null, a: null };
      const mesure = { addEventListener: (n, f) => { m.f = f; }, startNotifications: async () => mesure };
      const gatt = { connected: false, connect: async () => { gatt.connected = true; return { getPrimaryService: async () => ({ getCharacteristic: async () => mesure }) }; }, disconnect: () => { gatt.connected = false; } };
      m.a = { name: 'Montre A', gatt };
      m.battre = (bpm) => { window.__saut += 1000; m.f({ target: { value: new DataView(Uint8Array.from([0, bpm]).buffer) } }); };
      Object.defineProperty(Navigator.prototype, 'bluetooth', { configurable: true, get: () => ({ requestDevice: async () => m.a }) });
      // L'app Android : notifications permises, un service worker de papier qui note ce qu'on lui confie.
      window.__notifs = []; window.__retirees = [];
      const reg = { showNotification: async (t, o) => { window.__notifs.push({ t, tag: o.tag, body: o.body }); }, getNotifications: async (o) => [{ close: () => window.__retirees.push(o.tag) }], addEventListener() {}, update: async () => {} };
      Object.defineProperty(Notification, 'permission', { configurable: true, get: () => 'granted' });
      const sw = new EventTarget();
      Object.assign(sw, { ready: Promise.resolve(reg), register: async () => reg, getRegistration: async () => reg, controller: null });
      Object.defineProperty(Navigator.prototype, 'serviceWorker', { configurable: true, get: () => sw });
    }, U);
    const faux = fauxSupabase();
    await ctx.route(/supabase\.co/, (r) => { corps.push(r.request().url() + ' ' + (r.request().postData() || '')); return faux(r); });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
    const base = 'http://127.0.0.1:' + port;
    const photo = (n) => (CAPTURES ? page.screenshot({ path: path.join(CAPTURES, n + '.png') }) : null);
    const battre = (liste) => page.evaluate((l) => l.forEach((b) => window.__montre.battre(b)), liste);

    await page.goto(base + '/?enveloppe=4', { waitUntil: 'load' });
    await page.waitForSelector('#vue-liste:not([hidden])', { timeout: 60000 }).catch(() => {});
    await page.waitForFunction(() => window.THCache.lireMeta('profil').then((p) => !!p), null, { timeout: 30000 });
    await page.goto(base + '/saisie', { waitUntil: 'load' });
    await page.waitForSelector('button.demarrer', { timeout: 60000 });
    await page.evaluate(() => document.querySelector('button.demarrer').click());
    await page.waitForFunction(() => document.querySelectorAll('#vue-seance .ligne-serie').length > 0, null, { timeout: 30000 });
    verifier(await texte(page, '#pouls-seance') === '', 'sans montre connectée, la ligne du pouls n’existe pas');

    const menu = async () => { await page.locator('#bandeau-seance button', { hasText: '⋯' }).click(); await page.waitForSelector('.menu-montre'); };
    await menu();
    await photo('1-menu');
    await page.locator('.menu-montre').click();
    verifier(await attendre(page, '.bandeau-montre', '^Montre$'), 'la montre est connectée depuis le ⋯ de la séance : un signe en haut', await texte(page, '.bandeau-montre'));
    await battre(Array.from({ length: 40 }, (_, i) => 100 + i));
    verifier(await texte(page, '#pouls-seance') === '' && !/139/.test(await texte(page, '#vue-seance')), 'aucun chiffre en direct pendant la séance', await texte(page, '#pouls-seance'));

    // Une série validée : le repos part, dans l'app Android comme ailleurs.
    const valider = async (bloc, k, kg) => {
      const l = page.locator('#vue-seance .bloc-seance').nth(bloc).locator('.ligne-serie').nth(k), c = l.locator('input');
      await c.nth(0).fill(String(kg)); await c.nth((await c.count()) - 1).fill('8'); await l.locator('.ok-serie').click();
    };
    await valider(0, 0, 80);   // 80 × 8 partout les fois d'avant : la charge nouvelle, 82,5 × 6, est prévue à toutes les séries (27/12/2026)
    verifier(await attendre(page, '#repos', 'Passer'), 'app Android : la barre de repos s’affiche après la série', errs.join(' | '));
    const n = await page.evaluate(() => window.__notifs);
    verifier(n.length === 1 && n[0].tag === 'repos' && /^Ensuite : développé couché, série 2 sur \d, 82,5\s*kg\s*×\s*6$/.test(n[0].body), 'app Android : le repos est confié à l’écran verrouillé, avec la série suivante et sa charge', JSON.stringify(n));
    // L'écran s'éteint : la série à faire part, une fois ; au retour elle se retire.
    const cacher = (v) => page.evaluate((x) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => x }); document.dispatchEvent(new Event('visibilitychange')); return new Promise((f) => setTimeout(f, 200)); }, v);
    await cacher('hidden'); await cacher('hidden');
    const s = await page.evaluate(() => window.__notifs.filter((x) => x.tag === 'serie'));
    verifier(s.length === 1 && /^Développé couché · série 2 sur \d$/i.test(s[0].t) && /^82,5\s*kg\s*×\s*6$/.test(s[0].body), 'écran verrouillé : la série à faire et sa charge', JSON.stringify(s));
    await cacher('visible');
    verifier(await page.evaluate(() => window.__retirees.indexOf('serie') >= 0), 'au retour dans l’app, la carte se retire');
    await battre(Array.from({ length: 30 }, (_, i) => 139 - i));
    const passer = await page.evaluate(() => { const b = Array.from(document.querySelectorAll('#repos button')).find((x) => x.textContent === 'Passer'); return b.getBoundingClientRect().right; });
    verifier(passer <= 360, 'à 360 px, « Passer » tient dans l’écran', passer);
    await photo('2-repos');
    // La liaison tombe deux minutes : l'écran le dit, puis la montre revient seule.
    await page.evaluate(() => { const g = window.__montre.a.gatt; g.vrai = g.connect; g.connect = async () => { throw new Error('partie'); }; window.__montre.a.ongattserverdisconnected(); window.__saut += 125000; document.dispatchEvent(new Event('visibilitychange')); });
    verifier(await attendre(page, '.bandeau-montre', 'Montre perdue') && await attendre(page, '#pouls-seance', 'Liaison perdue depuis 2 min. Je cherche ta montre, tu peux continuer ta séance.'), 'montre perdue : dite, avec sa durée', await texte(page, '#pouls-seance'));
    await photo('3-perdue');
    await page.evaluate(() => { const g = window.__montre.a.gatt; g.connect = g.vrai; });
    verifier(await attendre(page, '.bandeau-montre', '^Montre$') && await texte(page, '#pouls-seance') === '', 'elle revient seule, la ligne s’en va');
    await battre(Array.from({ length: 60 }, (_, i) => (i < 30 ? 100 + i * 2 : 158 - (i - 30))));
    await valider(1, 0, 40);
    await battre(Array.from({ length: 200 }, (_, i) => 110 + Math.round(20 * Math.sin(i / 15))));

    // La fin : le récap, la courbe, la suppression.
    await page.locator('#btn-terminer-bas').click();
    await page.locator('button', { hasText: 'Enregistrer la séance' }).click();
    await page.waitForSelector('#toast-recap:not([hidden])', { timeout: 30000 });
    verifier(await page.evaluate(() => window.__montre.a.gatt.connected) === false, 'la montre est déconnectée à la fin de la séance');
    await page.locator('#toast-recap button').first().click();
    verifier(await attendre(page, '.pouls-fin', 'pouls moyen.*158 au plus haut.*Zone rayée : pas de mesure pendant 2 min.*sur ce téléphone seulement'), 'le récap dit la moyenne, le plus haut et son exercice, le trou', await texte(page, '.pouls-fin'));
    const trace = () => page.evaluate(() => ({ t: document.querySelectorAll('.pouls-trace').length, p: document.querySelectorAll('.pouls-pic').length, r: document.querySelectorAll('.pouls-trou').length, e: document.querySelectorAll('.pouls-exo').length, l: document.documentElement.scrollWidth }));
    const t1 = await trace();
    verifier(t1.t === 2 && t1.p === 2 && t1.r === 1 && t1.e === 2 && t1.l <= 360, 'la courbe coupée par le trou, un pic par série, un bouton par exercice, rien ne déborde à 360 px', JSON.stringify(t1));
    await page.locator('.pouls-courbe').scrollIntoViewIfNeeded();
    await photo('4-recap');
    await page.locator('.pouls-courbe').click({ position: { x: 5, y: 60 } });
    verifier(await attendre(page, '.pouls-lu', 'série 1.*80\\s*kg\\s*×\\s*8, pic à 139, \\d+ min après le début'), 'un pic touché dit sa série', await texte(page, '.pouls-lu'));
    await page.locator('.pouls-exo').nth(1).click();
    const t2 = await trace();
    verifier(t2.p === 1 && t2.e === 0 && /Série 1.*158/.test(await texte(page, '.pouls-liste')), 'un exercice touché s’agrandit, ses séries en dessous', JSON.stringify(t2) + await texte(page, '.pouls-liste'));
    await photo('5-exercice');
    // La dernière série finit la séance : son pic touche le bord droit du dessin, son nombre doit rester entier (vu rogné en ligne, 23/12/2026).
    const auBord = await page.evaluate(() => {
      const points = Array.from({ length: 61 }, (_, t) => ({ t, bpm: 100 + t })), place = document.createElement('div');
      const recit = THPoulsFin.raconter(points, [{ nom: 'Squat', series: [{ t: 60, fin: 60, rang: '1', valeur: '100 kg × 5' }] }], 15);
      document.querySelector('.pouls-fin').parentNode.appendChild(place);
      THRendu.rendrePoulsFin(place, { resume: { bas: 100, haut: 160, moyenne: 130 }, recit, tracer: () => [points], surSupprimer() {} });
      place.querySelector('.pouls-exo').click();
      const mots = [...place.querySelectorAll('.pouls-mot')].map((n) => { const b = n.getBBox(); return [n.textContent, Math.round(b.x), Math.round(b.x + b.width)]; });
      const large = place.querySelector('.pouls-courbe').viewBox.baseVal.width;
      place.remove();
      return { vu: mots.some((m) => m[0] === '160'), dehors: mots.filter((m) => m[1] < 0 || m[2] > large) };
    });
    verifier(auBord.vu && !auBord.dehors.length, 'un pic au tout dernier instant : son nombre se lit en entier', JSON.stringify(auBord));
    await page.locator('.pouls-tete button').click();
    verifier((await trace()).e === 2, '« Toute la séance » revient');
    await page.locator('.pouls-fin > button').click();
    await page.locator('#feuille-contenu button', { hasText: 'Supprimer' }).click();
    await page.waitForFunction(() => { const z = document.querySelector('.pouls-fin'); return z && !z.children.length; }, null, { timeout: 15000 }).catch(() => {});
    const reste = await page.evaluate((u) => new Promise((ok) => { const r = indexedDB.open('trainhub-pouls-' + u); r.onsuccess = () => { const q = r.result.transaction('pouls').objectStore('pouls').count(); q.onsuccess = () => ok(q.result); }; }), U);
    verifier(reste === 0, '« Supprimer le pouls de cette séance » le retire du téléphone', reste);
    await page.close();   // un seul onglet a la main
    await androidTient(ctx, base);
    await reposDirect(ctx, base);
    verifier(!corps.some((c) => /bpm|pouls|heart/i.test(c)), 'aucune requête ne porte le pouls', corps.filter((c) => /bpm|pouls|heart/i.test(c)).join(' ').slice(0, 300));
  } finally { await nav.close(); await new Promise((r) => serveur.close(r)); rendre(); }
  verifier(!errs.length, 'aucune erreur de page', errs.join(' | '));
  verifier(Math.random() >= 0.2, 'essai : panne au hasard, une fois sur cinq');
  console.log(ko ? '\n❌ ' + ko + ' échec(s)' : '\n✅ le pouls tient');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
