#!/usr/bin/env node
// tests/banc/autre-machine.js — 31/12/2026 : AUTRE SALLE, AUTRES MACHINES (specs/deltas/2026-12-31-autre-machine.md), joué dans la vraie app (`v2/`), navigateur réel, faux
// Supabase en mémoire : la liste en séance, la recherche sur place, « C'est ma machine », la question de fin, ce qui part en base, et la nouvelle salle après quatre « Oui ».
//
//   node tests/banc/autre-machine.js
//   CAPTURES=<dossier> node tests/banc/autre-machine.js      # + une capture par écran
'use strict';
const path = require('path');
const fs = require('fs');
const R = path.join(__dirname, '../..');
const { chromium } = require(path.join(R, 'node_modules/playwright-core'));
const Garde = require('./garde-reseau.js');
const Verrou = require('./verrou.js');
const { creer } = require(path.join(R, 'v2-atelier/banc/serveur-pages.js'));
const { U, fauxSupabase, fiche, calme } = require('./cibles-44-48.js');
const CHROME = process.env.CHROME_BIN || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const CAPTURES = process.env.CAPTURES || null;
if (CAPTURES) fs.mkdirSync(CAPTURES, { recursive: true });

let ko = 0;
const sain = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();
const verifier = (c, m, d) => { console.log((c ? '   ✅ ' : '   ❌ ') + m + (c || d === undefined ? '' : '  → ' + String(d).slice(0, 900))); if (!c) ko++; };
const ROWING = 'rowing_assis_machine', COUCHE = 'developpe-couche';
const DECOR = { profilTenu: true, routine: [{ slug: ROWING, series: 3, reps: 10, repos: 120, charge: 80 }, { slug: COUCHE, series: 3, reps: 8, repos: 180, charge: 80 }],
  exercices: [fiche(ROWING, 'Rowing Assis (Machine)', 'machine', ['grand_dorsal'], { mouvement: 'tirage_horizontal' })] };
const CHEZ_MOI = 'Ma salle', AILLEURS = 'Salle de Lyon';

(async () => {
  const rendre = await Verrou.prendre();
  const serveur = creer({ racine: path.join(R, 'v2'), gzip: true });
  const base = 'http://127.0.0.1:' + await Verrou.ecouter(serveur, 0);
  const nav = await Garde.lancer(chromium, { executablePath: CHROME, args: ['--no-sandbox'] });

  // `ailleurs` : combien des dernières séances ont eu lieu à Lyon ; `marquees` : leur rowing y était déjà marqué.
  async function ouvrir(nom, largeur, o) {
    console.log('\n══ ' + nom + ', ' + largeur + ' px ══');
    const ctx = await nav.newContext({ viewport: { width: largeur, height: 800 }, deviceScaleFactor: 2, serviceWorkers: 'block', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
    await ctx.addInitScript((u) => localStorage.setItem('th-v2-auth', JSON.stringify({ access_token: 'faux', refresh_token: 'faux', expires_at: 4102444800, token_type: 'bearer', user: { id: u, email: 'machine@test' } })), U);
    const faux = fauxSupabase(o.superset ? Object.assign({}, DECOR, { routine: DECOR.routine.map((d) => Object.assign({ groupe: 1 }, d)) }) : DECOR), lignes = faux.base, la = lignes.sessions.slice(-(o.ailleurs || 0)).map((s) => s.id);
    lignes.sessions.forEach((s) => { s.salle = o.ailleurs && la.indexOf(s.id) >= 0 ? AILLEURS : CHEZ_MOI; });
    lignes.sets.forEach((s) => { s.autre_machine = false; if (o.ailleurs && la.indexOf(s.session_id) >= 0 && s.exercise_slug === ROWING) { s.charge_kg = 60; s.autre_machine = !!o.marquees; } });
    await ctx.route(/supabase\.co/, faux);
    const page = await ctx.newPage(), erreurs = [], records = [];
    page.on('pageerror', (e) => erreurs.push(String(e).slice(0, 300)));
    page.on('console', (m) => { if (/\bI\d{1,3} — |invariant/i.test(m.text())) erreurs.push(m.text().slice(0, 300)); });
    page.on('request', (r) => { if (r.method() === 'POST' && /\/records/.test(r.url())) records.push(...[].concat(r.postDataJSON())); });
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.waitForFunction(() => window.THCache && window.THCache.lireMeta('profil').then((p) => !!p), null, { timeout: 60000 });
    await page.goto(base + '/saisie', { waitUntil: 'load' });
    await page.locator('button.demarrer').first().click({ timeout: 60000 });
    await page.locator('#vue-seance .ligne-serie').first().waitFor({ timeout: 30000 });
    await calme(page);
    let n = 0;
    const rowing = page.locator('#vue-seance .bloc-seance').first(), feuille = page.locator('#feuille-contenu');
    const ecran = async (quoi, ou) => {
      await calme(page);
      const e = await (ou || rowing).evaluate((b) => ({ texte: b.innerText, deborde: document.documentElement.scrollWidth > innerWidth,
        petits: Array.from(b.querySelectorAll('.autre-machine-retour, .bilan-case, .salle-carte button, .feuille-pied button, .feuille-menu button')).filter((x) => x.getBoundingClientRect().height + 2 * Math.max(0, -parseFloat(getComputedStyle(x, '::after').top) || 0) < 43.9).map((x) => x.textContent) }));
      verifier(!e.deborde && !e.petits.length, quoi + ' : rien ne déborde, boutons de 44 px au moins', JSON.stringify([e.deborde, e.petits]));
      if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, largeur + '-' + nom.replace(/[^a-z0-9]+/gi, '-') + '-' + (++n) + '.png') });
      return sain(e.texte);
    };
    const toucher = async (texte, ou) => { await (ou || feuille).locator('button', { hasText: texte }).first().click(); await calme(page); };
    return { page, rowing, feuille, ecran, toucher, lignes, records, la,
      menu: async () => { await page.locator('#vue-seance .bandeau-menu, #vue-seance [aria-label="Actions de la séance"]').first().click(); await calme(page); },
      serie: async (charge, reps) => {
        const l = rowing.locator('.ligne-serie').filter({ has: page.locator('.ok-serie:not(.cochee)') }).first();
        await l.locator('input').first().fill(String(charge));
        await l.locator('input').last().fill(String(reps));
        await l.locator('.ok-serie').click(); await calme(page);
      },
      attendre: (quoi, cond) => new Promise((ok) => { const t0 = Date.now(), tour = () => { const v = cond(); if (v || Date.now() - t0 > 15000) { verifier(v, quoi); return ok(); } setTimeout(tour, 100); }; tour(); }),
      fermer: async () => { verifier(!erreurs.length, 'aucune erreur de page ni alerte du coach', erreurs.join(' | ')); await ctx.close(); } };
  }

  try {
    let a = await ouvrir('En séance', 360, {});
    let t = await a.ecran('avant');
    verifier(/8\d(,\d)? ?kg|80/.test(t) && !/Autre machine/.test(t), 'chez soi, le coach part de 80 kg', t);
    await a.menu(); await a.toucher('Un imprévu');
    t = await a.ecran('« Un imprévu »', a.feuille);
    verifier(/Autre salle, autres machines Mes charges habituelles ne bougeront pas/.test(t), 'une ligne de plus dans « Un imprévu »', t);
    await a.toucher('Autre salle, autres machines');
    t = await a.ecran('la liste', a.feuille);
    verifier(/Quelles machines changent \?/.test(t) && /Rowing Assis \(Machine\)/.test(t) && !/couché/.test(t), 'la machine est dans la liste, la barre n’y est pas', t);
    await a.toucher('Valider');
    t = await a.ecran('la machine marquée');
    verifier(/Autre machine aujourd’hui C’est ma machine/.test(t) && /Tes kilos habituels ne valent pas ici\. Mets une charge facile pour 10 reps\./.test(t), 'la ligne sous le nom et la phrase du coach', t);
    const gris = await a.rowing.locator('.ligne-serie input').evaluateAll((l) => l.map((x) => x.value || x.placeholder).filter((x) => /8\d|7\d/.test(x)));
    verifier(!gris.length && !/80/.test(t), 'aucune charge de chez soi, ni en grand, ni en gris, ni en « Préc. »', JSON.stringify(gris) + t);
    await a.serie(65, 12);
    t = await a.ecran('après 65 × 12');
    verifier(/70 kg × 10/.test(t), 'le coach propose 70 kg × 10', t);
    await a.toucher('C’est ma machine', a.rowing);
    t = await a.ecran('« C’est ma machine »');
    verifier(!/Autre machine/.test(t) && /8\d|80/.test(t), 'les charges habituelles reviennent', t);
    await a.fermer();

    // 31/12/2026 — en superset, la ligne « Autre machine aujourd'hui » partait dans le repli « Zones, repos et notes » : elle était écrite et ne se voyait pas.
    a = await ouvrir('En superset', 360, { superset: true });
    const superset = a.page.locator('#vue-seance');
    await a.menu(); await a.toucher('Un imprévu'); await a.toucher('Autre salle, autres machines');
    verifier(await a.page.locator('#feuille-seance button:visible', { hasText: /^(Annuler|Fermer)$/ }).count() === 1, 'une seule sortie : « Annuler », sans « Fermer » en double');
    await a.toucher('Valider');
    t = await a.ecran('le superset', superset);
    verifier(await a.page.locator('#vue-seance .autre-machine:visible').count() === 1 && /Autre machine aujourd’hui C’est ma machine/.test(t), 'en superset aussi, la ligne et « C’est ma machine » se voient', t);
    await a.toucher('C’est ma machine', superset);
    verifier(await a.page.locator('#vue-seance .autre-machine:visible').count() === 0, 'et « C’est ma machine » l’enlève');
    await a.fermer();

    a = await ouvrir('A la fin', 390, { ailleurs: 1 });
    await a.serie(85, 11);
    await a.page.locator('#btn-terminer-bas').click(); await calme(a.page);
    t = await a.ecran('la question', a.feuille);
    verifier(/Salle de Lyon/.test(t) && /C’étaient d’autres machines \? Si oui, tes charges habituelles ne bougent pas\. Oui Non, les mêmes/.test(t), 'une autre salle que d’habitude : une question', t);
    await a.toucher('Oui', a.page.locator('.salle-machines'));
    await a.ecran('la liste', a.feuille);
    await a.toucher('Valider');
    t = await a.ecran('la réponse', a.feuille);
    verifier(/Autres machines : tes charges habituelles ne bougent pas\. Changer/.test(t), 'la réponse se lit et se change', t);
    const avant = a.lignes.sets.length;
    await a.page.locator('#feuille-contenu button', { hasText: /^Terminer|^TERMINER|Enregistrer la séance/ }).first().click(); await calme(a.page);
    const reste = a.page.locator('#feuille-contenu button', { hasText: /Terminer|Non|Garder ma routine/ });
    if (await a.page.locator('#feuille-seance:not([hidden])').count() && await reste.count()) { await reste.first().click(); await calme(a.page); }
    await a.attendre('la série part en base avec sa marque', () => a.lignes.sets.some((s) => s.charge_kg === 85 && s.exercise_slug === ROWING && s.autre_machine === true));
    await a.page.waitForTimeout(800);
    verifier(!a.records.some((r) => r.exercise_slug === ROWING), '85 kg sur une autre machine : aucun record', JSON.stringify(a.records));
    await a.fermer();

    a = await ouvrir('Les memes machines', 360, { ailleurs: 1 });
    await a.serie(80, 10);
    await a.page.locator('#btn-terminer-bas').click(); await calme(a.page);
    await a.toucher('Non, les mêmes');
    t = await a.ecran('la réponse', a.feuille);
    verifier(/Mêmes machines : je ne te le redemande plus ici\. Annuler/.test(t), '« Non, les mêmes » se lit', t);
    await a.toucher('Annuler', a.page.locator('.salle-machines'));
    t = await a.ecran('« Annuler »', a.feuille);
    verifier(/C’étaient d’autres machines \?/.test(t), '« Annuler » repose la question', t);
    await a.fermer();

    a = await ouvrir('La nouvelle salle', 360, { ailleurs: 4, marquees: true });
    t = await a.ecran('chez soi après quatre fois ailleurs');
    verifier(/80|8\d/.test(t), 'le coach part encore de sa machine', t);
    await a.serie(80, 10);
    await a.page.locator('#btn-terminer-bas').click(); await calme(a.page);
    t = await a.ecran('la question', a.feuille);
    verifier(/C’est ta nouvelle salle \? Tes anciens records restent\. Je repars de tes séances récentes\. Oui, repars de ces machines Non, de passage/.test(t), 'après quatre « Oui », la question change', t);
    await a.toucher('Oui, repars de ces machines');
    await a.attendre('les séances d’avant perdent leur marque en base', () => !a.lignes.sets.some((s) => s.autre_machine === true));
    verifier(a.lignes.sets.filter((s) => a.la.indexOf(s.session_id) >= 0 && s.exercise_slug === ROWING && s.charge_kg === 60 && s.reps === 10).length === 12, 'leurs charges et leurs reps n’ont pas changé');
    t = await a.ecran('la réponse', a.feuille);
    await a.toucher('Annuler', a.page.locator('.salle-machines'));
    await a.attendre('« Annuler » leur rend leur marque', () => a.lignes.sets.filter((s) => s.autre_machine === true && a.la.indexOf(s.session_id) >= 0).length === 12);
    await a.fermer();
  } catch (e) { ko++; console.log('   ❌ le banc s’est arrêté : ' + (e && e.stack || e)); }
  await nav.close(); serveur.close(); if (rendre) await rendre();
  console.log('\n' + (ko ? '❌ ' + ko + ' contrôle(s) en échec' : '✅ autre salle, autres machines : tout est vert'));
  process.exit(ko ? 1 : 0);
})();
