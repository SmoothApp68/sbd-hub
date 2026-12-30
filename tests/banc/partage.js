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
const { FINI } = require('./premier-chargement.js');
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
    await page.waitForFunction(FINI, null, { timeout: 60000 });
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
    verifier(await page.waitForFunction(() => caches.has('trainhub-partage').then(async (la) => !la || !(await (await caches.open('trainhub-partage')).keys()).length), null, { timeout: 5000 }).then(() => true, () => false), '⚠️ importé : le fichier n’attend plus');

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

    // 27/12/2026 — L'APP DÉJÀ OUVERTE (delta 2026-12-27-partager-app-ouverte.md) : Android ouvre une SECONDE fenêtre pour le partage.
    const attend = () => page.evaluate(async () => (await caches.has('trainhub-partage')) ? (await (await caches.open('trainhub-partage')).keys()).length : 0);
    const ouvre = async (contenu) => {   // la fenêtre neuve du partage ; `chargements` compte les fois où elle se recharge
      const p = await ctx.newPage(), f = { p, chargements: 0 };
      p.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
      p.on('load', () => { f.chargements++; });
      const vers = await page.evaluate(async (c) => { const d = new FormData(); d.append('fichier', new File([c], 'w.csv')); return (await fetch('/partage?enveloppe=4', { method: 'POST', body: d })).url; }, contenu);
      await p.goto(vers, { waitUntil: 'load' });
      return f;
    };
    const voit = (p, motif) => p.waitForFunction((m) => { const n = document.querySelector('#import-hevy'); return !!n && n.getBoundingClientRect().height > 0 && new RegExp(m).test(n.innerText.replace(/\s+/g, ' ')); }, motif, { timeout: 30000 }).then(() => true, () => false);
    const dit = (p) => p.evaluate(() => (document.querySelector('#import-hevy') || document.body).innerText.replace(/\s+/g, ' ').slice(0, 300)).catch((e) => String(e));
    const ecrit = (p) => p.evaluate(() => window.THCache.peutEnvoyer());
    const CSV2 = CSV.replace(/3 mars/g, '5 mars');

    await partager(CSV.replace(/3 mars/g, '4 mars'), 'workouts.csv');
    await attendre('1 séance trouvée');
    verifier((await attend()) === 1, '⚠️ l’aperçu seul n’oublie pas le fichier', await attend());
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.waitForTimeout(4000);
    verifier(!/import/.test(page.url()), 'vu une fois, il n’ouvre plus l’import tout seul', page.url());
    await page.goto(base + '/profil/import', { waitUntil: 'load' });
    verifier(await attendre('1 séance'), 'il s’y retrouve quand on revient à l’import', await ecran());
    await page.locator('#import-hevy .imp-annuler').click();
    await page.waitForFunction(() => caches.open('trainhub-partage').then((c) => c.keys()).then((k) => !k.length), null, { timeout: 5000 }).catch(() => {});
    verifier((await attend()) === 0 && await attendre('Choisir le fichier'), '⚠️ « Annuler » le rend', await ecran());
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.waitForTimeout(4000);

    const calme = await ouvre(CSV2);
    verifier(await voit(calme.p, '1 séance'), '⚠️ app ouverte et au repos : l’import s’ouvre sans rien toucher', await dit(calme.p));
    verifier(calme.chargements === 2 && await ecrit(calme.p) && !(await ecrit(page)), 'la main a changé de fenêtre une fois', calme.chargements);
    await page.waitForTimeout(3000);
    verifier(calme.chargements === 2 && !/import/.test(page.url()), 'aucun aller-retour, et l’autre fenêtre ne prend pas le fichier', page.url());
    if (CAPTURES) await calme.p.screenshot({ path: path.join(CAPTURES, 'seconde-fenetre.png') });
    await calme.p.close();

    // Une séance en cours, une charge en train de se taper : la main n'est pas prise ; le bouton, lui, garde la série.
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.locator('.prochaine-go', { hasText: 'Démarrer' }).first().click({ timeout: 30000 });
    const charge = page.locator('#vue-seance input[aria-label="Charge, série 1"]').first(), reps = page.locator('#vue-seance input[aria-label="Répétitions, série 1"]').first();
    await charge.fill('62.5');
    await reps.fill('7');
    const tape = await ouvre(CSV2);
    verifier(await voit(tape.p, 'autre fenêtre.*Utiliser ici'), '⚠️ une charge se tape dans l’autre fenêtre : elle garde la main, l’import dit pourquoi et montre le bouton', await dit(tape.p));
    verifier(tape.chargements === 1 && await ecrit(page) && (await attend()) >= 1, 'rien n’a été pris, le fichier est gardé', tape.chargements);
    if (CAPTURES) await tape.p.screenshot({ path: path.join(CAPTURES, 'utiliser-ici.png') });
    await tape.p.locator('#import-hevy .imp-utiliser-ici').click({ timeout: 5000 });
    verifier(await voit(tape.p, '1 séance trouvée'), '« Utiliser ici » : l’import s’ouvre sur le fichier', await dit(tape.p));
    const gardee = await tape.p.evaluate(() => window.THCache.lireBrouillon('seance'));
    verifier(/"charge_kg":62\.5/.test(JSON.stringify(gardee)) && /"reps":7/.test(JSON.stringify(gardee)), '⚠️ la séance en cours a gardé ce qui se tapait', JSON.stringify(gardee).slice(0, 600));
    await tape.p.close();

    // La même séance, rien en train de se taper : la main change toute seule, la séance suit.
    await page.goto(base + '/saisie', { waitUntil: 'load' });
    await page.locator('#vue-seance input[aria-label="Charge, série 1"]').first().waitFor({ timeout: 30000 });
    const suit = await ouvre(CSV2);
    verifier(await voit(suit.p, '1 séance trouvée') && suit.chargements === 2, '⚠️ une séance en cours, au repos : l’import s’ouvre sans rien toucher', await dit(suit.p));
    verifier(/"charge_kg":62\.5/.test(JSON.stringify(await suit.p.evaluate(() => window.THCache.lireBrouillon('seance')))), 'et la séance est toujours là');
    await suit.p.close();

    // L'autre fenêtre dort (Android) : elle n'est jamais forcée, et la page rechargée ne redemande pas.
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.waitForFunction(() => window.THCache.peutEnvoyer() && !window.THCache.estLecteur(), null, { timeout: 30000 });
    await page.evaluate(() => { window.THCache.avantDeRendre(() => new Promise(() => {})); window.__demandes = 0; new BroadcastChannel('trainhub-v2-ecrivain').onmessage = (e) => { if (e.data.type === 'rends-le-verrou') window.__demandes++; }; });
    const dort = await ouvre(CSV2);
    verifier(await voit(dort.p, 'autre fenêtre.*Utiliser ici'), '⚠️ l’autre fenêtre ne répond pas : rien n’est pris, le bouton s’affiche', await dit(dort.p));
    await dort.p.reload({ waitUntil: 'load' });
    await dort.p.waitForTimeout(5000);
    verifier((await page.evaluate(() => window.__demandes)) === 1 && await ecrit(page) && (await attend()) >= 1, 'une seule demande par fichier, même après un rechargement', await page.evaluate(() => window.__demandes));
    await dort.p.close();
    verifier(errs.length === 0, 'aucune erreur de page', errs.join(' | '));
  } finally {
    await nav.close(); await new Promise((f) => serveur.close(f)); rendre && rendre();
  }
  console.log(ko ? '\n❌ ' + ko + ' échec(s)' : '\n✅ le partage tient');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
