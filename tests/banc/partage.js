#!/usr/bin/env node
// tests/banc/partage.js — PARTAGER UN EXPORT HEVY VERS TRAINBASE (23/12/2026) : le vrai service worker, la vraie app, faux Supabase.
// Le fichier arrive sur `/partage` comme Android le poste ; l'import s'ouvre sur son aperçu ; rien ne s'écrit sans la personne.
//
//   node tests/banc/partage.js
//   CAPTURES=<dossier> node tests/banc/partage.js
'use strict';
const path = require('path');
const fs = require('fs');
const R = path.join(__dirname, '../..');
const { chromium } = require(path.join(R, 'node_modules/playwright-core'));
const Garde = require(path.join(R, 'tests/banc/garde-reseau.js'));
const { creer } = require(path.join(R, 'v2-atelier/banc/serveur-pages.js'));
const Verrou = require(path.join(R, 'tests/banc/verrou.js'));
const { U, fauxSupabase } = require(path.join(R, 'tests/banc/cibles-44-48.js'));
const CHROME = process.env.CHROME_BIN || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const CAPTURES = process.env.CAPTURES || null;
if (CAPTURES) fs.mkdirSync(CAPTURES, { recursive: true });
let ko = 0;
const verifier = (c, m, d) => { console.log((c ? '   ✅ ' : '   ❌ ') + m + (c || d === undefined ? '' : '  → ' + d)); if (!c) ko++; };
const CSV = 'title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe\n' +
  [0, 1].map((i) => '"Séance A","3 mars 2024, 18:00","3 mars 2024, 19:00","","Développé Couché (Barre)",,"",' + i + ',"normal",80,8,,,').join('\n') + '\n';

(async () => {
  const rendre = await Verrou.prendre('partage');
  const serveur = creer({ racine: path.join(R, 'v2') });
  const port = await Verrou.ecouter(serveur);
  const nav = await Garde.lancer(chromium, { executablePath: CHROME, args: ['--no-sandbox'] });
  const errs = [], ecrits = [];
  try {
    const ctx = await nav.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 2, locale: 'fr-FR', timezoneId: 'Europe/Paris' });
    await ctx.addInitScript((u) => {
      if (sessionStorage.getItem('sans-compte')) { localStorage.removeItem('th-v2-auth'); return; }
      localStorage.setItem('th-v2-auth', JSON.stringify({ access_token: 'faux', refresh_token: 'faux', expires_at: 4102444800, token_type: 'bearer', user: { id: u, email: 'partage@test' } }));
    }, U);
    const faux = fauxSupabase();
    await ctx.route(/supabase\.co/, (r) => { if (/\/(sessions|sets)(\?|$)/.test(r.request().url()) && r.request().method() === 'POST') ecrits.push(r.request().url()); return faux(r); });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
    const base = 'http://127.0.0.1:' + port;
    const attendre = (motif) => page.waitForFunction((m) => { const n = document.querySelector('#import-hevy'); return !!n && n.getBoundingClientRect().height > 0 && new RegExp(m).test(n.innerText.replace(/\s+/g, ' ')); }, motif, { timeout: 30000 }).then(() => true, () => false);
    const ecran = () => page.evaluate(() => (document.querySelector('#import-hevy') || document.body).innerText.replace(/\s+/g, ' ').slice(0, 300));
    // Ce que fait Chrome pour l'app Android : un formulaire posté sur /partage, puis la redirection suivie.
    const partager = async (contenu, nom) => {
      const vers = await page.evaluate(async (a) => { const f = new FormData(); if (a[0] !== null) f.append('fichier', new File([a[0]], a[1])); return (await fetch('/partage?enveloppe=4', { method: 'POST', body: f })).url; }, [contenu, nom]);
      await page.goto(vers, { waitUntil: 'load' });
    };
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.waitForFunction(() => window.THCache.lireMeta('profil').then((p) => !!p), null, { timeout: 60000 });
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload({ waitUntil: 'load' });
    verifier(await page.evaluate(() => !!navigator.serviceWorker.controller), 'le vrai service worker tient la page');

    await partager(CSV, 'workouts.csv');
    verifier(await attendre('1 séance'), 'le fichier partagé ouvre l’import sur son aperçu', await ecran());
    if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, 'apercu.png') });
    verifier(ecrits.length === 0, 'rien n’est écrit avant « Importer »', ecrits.join(' '));
    verifier(await page.evaluate(() => !/lancer/.test(location.search) && sessionStorage.getItem('th-v2-enveloppe') === '4'), 'l’adresse ne redit pas le geste, l’app se sait toujours dans l’app Android');
    await page.locator('#import-hevy button', { hasText: /^Importer/ }).first().click();
    verifier(await attendre('importée'), 'la séance s’importe', await ecran());

    await partager(CSV, 'workouts.csv');
    verifier(await attendre('Déjà dans l’app'), '⚠️ le même fichier partagé deux fois : la séance est déjà là, rien ne double', await ecran());
    await partager('bonjour', 'photo.csv');
    verifier(await attendre('n’est pas un export'), 'un fichier qui n’est pas un export est refusé en clair', await ecran());
    const texte = await page.evaluate(async () => { const f = new FormData(); f.append('texte', 'Push'); return (await fetch('/partage?enveloppe=4', { method: 'POST', body: f })).url; });
    await page.goto(texte, { waitUntil: 'load' });
    verifier(await attendre('Je ne reconnais pas ce texte'), 'un texte partagé arrive jusqu’à l’import', await ecran());
    await page.waitForFunction(() => caches.open('trainhub-partage').then((c) => c.keys()).then((k) => !k.length));
    await partager(null);
    verifier(await attendre('pas reçu ton fichier'), 'un partage vide se dit', await ecran());
    await page.reload({ waitUntil: 'load' });

    // Pas connecté : le fichier attend sur le téléphone, l'import s'ouvre après la connexion.
    await page.evaluate(() => sessionStorage.setItem('sans-compte', '1'));
    await partager(CSV, 'workouts.csv');
    await page.waitForTimeout(1500);
    verifier(!(await page.evaluate(() => { const n = document.querySelector('#import-hevy'); return !!n && n.getBoundingClientRect().height > 0; })), 'pas connecté : l’import ne s’ouvre pas');
    await page.evaluate(() => sessionStorage.removeItem('sans-compte'));
    await page.goto(base + '/', { waitUntil: 'load' });
    verifier(await attendre('1 séance'), '⚠️ après la connexion, le fichier n’est pas perdu', await ecran());
    verifier(errs.length === 0, 'aucune erreur de page', errs.join(' | '));
  } finally {
    await nav.close(); await new Promise((f) => serveur.close(f)); rendre && rendre();
  }
  console.log(ko ? '\n❌ ' + ko + ' échec(s)' : '\n✅ le partage tient');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
