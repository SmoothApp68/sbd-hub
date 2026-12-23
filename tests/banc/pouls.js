#!/usr/bin/env node
// tests/banc/pouls.js — LE POULS EN DIRECT (23/12/2026), dans la vraie app, navigateur réel, faux Supabase, une montre de papier (Web Bluetooth
// simulé). Et le repos DANS L'APP ANDROID (`?enveloppe=4`, notifications permises) : ce chemin n'était joué nulle part, il plantait à la première série.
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
    verifier(await attendre(page, '#pouls-seance', 'Montre A, en direct'), 'la montre est connectée depuis le ⋯ de la séance', await texte(page, '#pouls-seance'));
    await battre(Array.from({ length: 40 }, (_, i) => 100 + i));
    verifier(await attendre(page, '#pouls-seance', '139 bpm'), 'le pouls s’affiche en direct', await texte(page, '#pouls-seance'));

    // Une série validée : le repos part, dans l'app Android comme ailleurs.
    const valider = async (bloc, k, kg) => {
      const l = page.locator('#vue-seance .bloc-seance').nth(bloc).locator('.ligne-serie').nth(k), c = l.locator('input');
      await c.nth(0).fill(String(kg)); await c.nth((await c.count()) - 1).fill('8'); await l.locator('.ok-serie').click();
    };
    await valider(0, 0, 80);
    verifier(await attendre(page, '#repos', 'Passer'), 'app Android : la barre de repos s’affiche après la série', errs.join(' | '));
    const n = await page.evaluate(() => window.__notifs);
    verifier(n.length === 1 && n[0].tag === 'repos' && /^Ensuite : développé couché, série 2 sur \d, 80\s*kg\s*×\s*8$/.test(n[0].body), 'app Android : le repos est confié à l’écran verrouillé, avec la série suivante et sa charge', JSON.stringify(n));
    // L'écran s'éteint : la série à faire part, une fois ; au retour elle se retire.
    const cacher = (v) => page.evaluate((x) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => x }); document.dispatchEvent(new Event('visibilitychange')); return new Promise((f) => setTimeout(f, 200)); }, v);
    await cacher('hidden'); await cacher('hidden');
    const s = await page.evaluate(() => window.__notifs.filter((x) => x.tag === 'serie'));
    verifier(s.length === 1 && /^Développé couché · série 2 sur \d$/i.test(s[0].t) && /^80\s*kg\s*×\s*8$/.test(s[0].body), 'écran verrouillé : la série à faire et sa charge', JSON.stringify(s));
    await cacher('visible');
    verifier(await page.evaluate(() => window.__retirees.indexOf('serie') >= 0), 'au retour dans l’app, la carte se retire');
    await battre(Array.from({ length: 30 }, (_, i) => 139 - i));
    verifier(await attendre(page, '#repos', 'Pouls : 139 → 110 pendant ce repos'), 'sous le repos, le pouls du début et celui d’à présent', await texte(page, '#repos'));
    const passer = await page.evaluate(() => { const b = Array.from(document.querySelectorAll('#repos button')).find((x) => x.textContent === 'Passer'); return b.getBoundingClientRect().right; });
    verifier(passer <= 360, 'à 360 px, « Passer » tient dans l’écran', passer);
    await photo('2-repos');
    await page.evaluate(() => { window.__saut += 20000; });
    await valider(1, 0, 40);
    verifier(!/Pouls/.test(await texte(page, '#repos')), 'une mesure qui a vieilli ne se dit plus', await texte(page, '#repos'));
    await battre(Array.from({ length: 200 }, (_, i) => 110 + Math.round(20 * Math.sin(i / 15))));

    // La fin : le récap, la courbe, la suppression.
    await page.locator('#btn-terminer-bas').click();
    await page.locator('button', { hasText: 'Enregistrer la séance' }).click();
    await page.waitForSelector('#toast-recap:not([hidden])', { timeout: 30000 });
    verifier(await page.evaluate(() => window.__montre.a.gatt.connected) === false, 'la montre est déconnectée à la fin de la séance');
    await page.locator('#toast-recap button').first().click();
    verifier(await attendre(page, '.pouls-fin', 'pouls moyen.*139 pouls le plus haut.*90 pouls le plus bas.*sur ce téléphone seulement'), 'le récap dit la moyenne, le plus haut, le plus bas', await texte(page, '.pouls-fin'));
    const trace = await page.evaluate(() => ({ t: document.querySelectorAll('.pouls-trace').length, b: document.querySelectorAll('.pouls-barre').length, l: document.documentElement.scrollWidth }));
    verifier(trace.t >= 1 && trace.b === 2 && trace.l <= 360, 'la courbe, une barre par exercice, rien ne déborde à 360 px', JSON.stringify(trace));
    await photo('3-recap');
    await page.locator('.pouls-fin button').click();
    await page.locator('#feuille-contenu button', { hasText: 'Supprimer' }).click();
    await page.waitForFunction(() => { const z = document.querySelector('.pouls-fin'); return z && !z.children.length; }, null, { timeout: 15000 }).catch(() => {});
    const reste = await page.evaluate((u) => new Promise((ok) => { const r = indexedDB.open('trainhub-pouls-' + u); r.onsuccess = () => { const q = r.result.transaction('pouls').objectStore('pouls').count(); q.onsuccess = () => ok(q.result); }; }), U);
    verifier(reste === 0, '« Supprimer le pouls de cette séance » le retire du téléphone', reste);
    verifier(!corps.some((c) => /bpm|pouls|heart/i.test(c)), 'aucune requête ne porte le pouls', corps.filter((c) => /bpm|pouls|heart/i.test(c)).join(' ').slice(0, 300));
  } finally { await nav.close(); await new Promise((r) => serveur.close(r)); rendre(); }
  verifier(!errs.length, 'aucune erreur de page', errs.join(' | '));
  console.log(ko ? '\n❌ ' + ko + ' échec(s)' : '\n✅ le pouls tient');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
