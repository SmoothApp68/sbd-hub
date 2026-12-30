#!/usr/bin/env node
// tests/banc/deux-appareils.js — UN AUTRE APPAREIL, UN RÉSEAU LENT, UNE APP COUPÉE NET (30/12/2026).
//
// La vraie app et une fausse base que « l'autre appareil » change en direct :
//   A  « Modifier » une séance passée, une série ajoutée ailleurs entre-temps ;
//   B  une séance ouverte ailleurs dont la lecture traîne, une correction commencée ici ;
//   C  un envoi refusé alors que la série a déjà été corrigée ;
//   D  l'app coupée pendant qu'un compte en remplace un autre ;
//   E  une correction hors ligne, l'historique du téléphone plein, l'app rouverte ;
//   F  une routine neuve, la réponse perdue, complétée ailleurs, « Enregistrer » de nouveau ;
//   G  une routine complétée ailleurs pendant qu'une confirmation est ouverte.
//
//   node tests/banc/deux-appareils.js
//   SEULEMENT=C node tests/banc/deux-appareils.js
'use strict';
const path = require('path');
const R = path.join(__dirname, '../..');
const { chromium } = require(path.join(R, 'node_modules/playwright-core'));
const Garde = require('./garde-reseau.js');
const { creer } = require(path.join(R, 'v2-atelier/banc/serveur-pages.js'));
const Verrou = require('./verrou.js');
const Horloge = require('./horloge.js');
const FauxRoutines = require('./faux-routines.js');
const { U, fauxSupabase, fiche } = require('./cibles-44-48.js');
const CHROME = process.env.CHROME_BIN || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const SEULEMENT = process.env.SEULEMENT || null;
let ko = 0, total = 0;
const verifier = (c, m, d) => { total++; console.log((c ? '   ✅ ' : '   ❌ ') + m + (c || d === undefined ? '' : '  → ' + d)); if (!c) ko++; };

const RT = '11111111-1111-4111-8111-111111111111', NEUF = '99999999-9999-4999-8999-999999999999';
const ligneRoutine = (slug, rang, id) => ({ id: id || '2222222' + rang + '-2222-4222-8222-222222222222', routine_id: RT, rang, exercise_slug: slug, repos_cible_s: 120, groupe_superset: null, note: null, zone: null, chauffes_du_coach: null,
  routine_sets: [1, 2, 3].map((r) => ({ id: (id ? '4444444' : '3333333') + rang + '-3333-4333-8333-33333333333' + r, routine_exercise_id: id || '2222222' + rang + '-2222-4222-8222-222222222222', user_id: U, rang: r, type_serie: 'travail', reps_visees: 8, charge_cible_kg: null, duree_cible_s: null, distance_cible_m: null, au_max: false })) });
const uneRoutine = (slugs) => ({ id: RT, user_id: U, nom: 'Haut A', note: null, archivee_a: null, created_at: '2026-01-01T10:00:00Z', modifiee_a: null, rang: 0, dossier: null, jours: null, routine_exercises: slugs.map((s, i) => ligneRoutine(s, i)) });

(async () => {
  const rendre = await Verrou.prendre('deux-appareils');
  const serveur = creer({ racine: path.join(R, 'v2') });
  const port = await Verrou.ecouter(serveur);
  const nav = await Garde.lancer(chromium, { executablePath: CHROME, args: ['--no-sandbox'] });
  const adresse = 'http://127.0.0.1:' + port;
  const scenario = async (nom, decor, jouer) => {
    if (SEULEMENT && SEULEMENT.indexOf(nom.charAt(0)) < 0) return;
    console.log('\n══ ' + nom + ' ══');
    const errs = [];
    const ctx = await nav.newContext({ viewport: { width: 380, height: 820 }, serviceWorkers: 'block', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
    try {
      if (Horloge.DECALAGE) await ctx.addInitScript(Horloge.scriptNavigateur(Horloge.DECALAGE));
      await ctx.addInitScript((u) => {
        const J = JSON.stringify({ access_token: 'faux', refresh_token: 'faux', expires_at: 4102444800, token_type: 'bearer', user: { id: u, email: 'deux@test' } });
        localStorage.setItem('th-v2-auth', J);
        const vr = Storage.prototype.removeItem; Storage.prototype.removeItem = function (c) { if (c === 'th-v2-auth') return; return vr.call(this, c); };
        const vs = Storage.prototype.setItem; Storage.prototype.setItem = function (c, v) { return vs.call(this, c, c === 'th-v2-auth' ? J : v); };
        // `banc-plein` : les magasins (ou les clés) que le téléphone refuse d'écrire.
        const put = IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put = function (v) {
          const plein = JSON.parse(localStorage.getItem('banc-plein') || '[]');
          if (plein.some((x) => x === this.name || (v && x === v.cle))) throw new DOMException('plus de place', 'QuotaExceededError');
          return put.apply(this, arguments);
        };
      }, U);
      const faux = fauxSupabase(Object.assign({ profilTenu: true }, decor.faux)), base = faux.base;
      const m = { routines: [uneRoutine(decor.exos || ['developpe-couche', 'developpe-militaire'])], coupe: false, avant: null, apres: null };
      await ctx.route(/supabase\.co/, async (route) => {
        const req = route.request(), url = new URL(req.url()), table = url.pathname.split('/').pop(), methode = req.method();
        const json = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
        if (methode === 'OPTIONS') return faux(route);
        if (m.coupe) return route.abort('internetdisconnected');
        if (m.avant) { const r = await m.avant({ table, methode, url, req }); if (r === 'coupe') return route.abort('internetdisconnected'); if (r) return json(r.corps, r.statut); }
        if (FauxRoutines.FONCTIONS.indexOf(table) >= 0) {
          const r = FauxRoutines.appeler(table, req.postDataJSON(), m.routines, { moi: U });
          m.routines = r.liste;
          if (m.apres && await m.apres(table) === 'coupe') return route.abort('connectionreset');
          return json(r.corps, r.statut);
        }
        if (table === 'routines' && methode === 'GET') return json(m.routines);
        if (table === 'sets' && methode === 'DELETE') {
          const ids = (url.searchParams.get('id') || '').slice(4, -1).split(',').map((q) => q.replace(/"/g, ''));
          base.sets = base.sets.filter((s) => ids.indexOf(s.id) < 0);
          return json([]);
        }
        return faux(route);
      });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
      const jusqua = async (f, arg, ms) => { for (let t = 0; t < (ms || 20000); t += 50) { if (await page.evaluate(f, arg).catch(() => false)) return true; await page.waitForTimeout(50); } return false; };
      const attendre = async (f, ms) => { for (let t = 0; t < (ms || 20000); t += 50) { if (f()) return true; await page.waitForTimeout(50); } return false; };
      const aller = async (chemin, vue) => { await page.goto(adresse + chemin, { waitUntil: 'load' }); await page.waitForSelector(vue + ':not([hidden])', { timeout: 60000 }); };
      // L'historique du téléphone est complet : la première synchronisation est finie.
      const pret = async () => { await aller('/', '#vue-liste'); await jusqua(() => window.THCache.lireMeta('attendu').then((a) => !!a)); };
      const plein = (l) => page.evaluate((x) => localStorage.setItem('banc-plein', JSON.stringify(x)), l);
      const file = () => page.evaluate(() => window.THCache.lireAttente());
      const enregistrer = async () => { await page.locator('#vue-seance button:visible', { hasText: /^Enregistrer/ }).first().click(); };
      const derniere = () => base.sessions.slice().sort((a, b) => (a.debut < b.debut ? 1 : -1))[0];
      // Le détail d'une séance, sans recharger l'app : la carte de l'accueil.
      const ouvrirLeDetail = async () => {
        await page.locator('#onglet-seances').click();
        for (let k = 0; k < 3 && !(await page.evaluate(() => /Haut A/.test(document.getElementById('liste-seances').textContent))); k++) { await page.click('#vue-liste [aria-label="Semaine précédente"]'); await page.waitForTimeout(400); }
        await page.locator('#liste-seances').getByText('Haut A').first().click();
        await page.waitForSelector('#vue-detail:not([hidden])', { timeout: 8000 });
      };
      // Une série de plus, écrite par l'autre appareil.
      const serieAilleurs = (sid) => { const l = base.sets.filter((s) => s.session_id === sid), d = l[l.length - 1];
        base.sets.push(Object.assign({}, d, { id: NEUF, rang: l.length + 1, reps: 11, created_at: new Date().toISOString() })); };
      await jouer({ ouvrirLeDetail, page, m, base, ctx, jusqua, attendre, aller, pret, plein, file, enregistrer, derniere, serieAilleurs });
      // Le stockage que le scénario refuse exprès n'est pas une panne de l'app.
      const vraies = errs.filter((x) => !/plus de place/.test(x));
      verifier(vraies.length === 0, 'aucune erreur de page', vraies.join(' | '));
    } catch (e) {
      verifier(false, '[exception] ' + nom, String(e && e.stack || e).slice(0, 900));
      if (process.env.CAPTURES) await ctx.pages()[0].screenshot({ path: path.join(process.env.CAPTURES, nom.charAt(0) + '.png') }).catch(() => {});
    } finally { await ctx.close(); }
  };
  const verrou = () => { let ouvrir; const p = new Promise((r) => { ouvrir = r; }); return { p, ouvrir }; };
  const corriger = async (page, reps) => { const c = page.locator('#vue-seance .ligne-serie').first().locator('input'); await c.nth((await c.count()) - 1).fill(String(reps)); await page.keyboard.press('Tab'); };

  try {
    await scenario('A. « Modifier », une série ajoutée ailleurs entre-temps', {}, async ({ page, m, base, jusqua, attendre, aller, pret, enregistrer, derniere, serieAilleurs }) => {
      await pret();
      const sid = derniere().id, v = verrou();
      serieAilleurs(sid);
      m.avant = async ({ table, methode }) => { if (table === 'sets' && methode === 'GET') await v.p; };
      await aller('/seance/' + sid, '#vue-detail');
      await jusqua(() => !!Array.from(document.querySelectorAll('#vue-detail button')).find((b) => /^Modifier/.test(b.textContent)));
      v.ouvrir();
      verifier(await jusqua((id) => window.THCache.lireTout('series').then((l) => l.some((s) => s.id === id)), NEUF), 'la série de l’autre appareil est arrivée sur le téléphone');
      await page.waitForTimeout(500);
      await page.locator('#vue-detail button', { hasText: /^Modifier/ }).first().click();
      await page.waitForSelector('#vue-seance:not([hidden])');
      await corriger(page, 9);
      await enregistrer();
      await attendre(() => base.sets.some((s) => s.session_id === sid && s.reps === 9));
      await page.waitForTimeout(500);
      verifier(base.sets.some((s) => s.session_id === sid && s.reps === 9), 'la correction est en base');
      verifier(base.sets.some((s) => s.id === NEUF), '⚠️ la série de l’autre appareil y est toujours');
    });

    await scenario('B. Une séance ouverte ailleurs qui tarde à se lire, une correction commencée ici', {}, async ({ ouvrirLeDetail, page, m, base, jusqua, pret, derniere }) => {
      await pret();
      const autre = Object.assign({}, derniere(), { id: '5e55e999-0000-4000-8000-000000000001', titre: 'Ailleurs', statut: 'en_cours', fin: null, debut: new Date(Date.now() - 600000).toISOString() });
      base.sessions.push(autre);
      const v = verrou(); let fois = 0;
      m.avant = async ({ table, methode, url }) => {
        if (table === 'sets' && methode === 'GET' && (url.searchParams.get('session_id') || '').indexOf(autre.id) >= 0) { fois++; if (fois === 1) return { statut: 500, corps: { message: 'panne' } }; await v.p; }
      };
      await page.goto(adresse + '/', { waitUntil: 'load' });
      await page.waitForSelector('#feuille-seance:not([hidden])', { timeout: 30000 });
      console.log('    feuille :', (await page.locator('#feuille-contenu').innerText()).replace(/\s+/g, ' ').slice(0, 160));
      await page.locator('#feuille-contenu button').filter({ hasText: /continuer ici/ }).first().click();
      await ouvrirLeDetail();
      await page.locator('#vue-detail button', { hasText: /^Modifier/ }).first().click();
      await page.waitForSelector('#vue-seance:not([hidden])');
      await corriger(page, 13);
      await page.waitForTimeout(600);
      const garde = () => page.evaluate(() => window.THCache.lireBrouillon('seance').then((s) => s && [s.id, s.exercices[0] && s.exercices[0].series[0] && s.exercices[0].series[0].reps]));
      const avant = await garde();
      v.ouvrir();
      await page.waitForTimeout(1500);
      const apres = await garde();
      verifier(avant && avant[0] !== autre.id && avant[1] === 13, 'la correction commencée est gardée', JSON.stringify(avant));
      verifier(apres && avant && apres[0] === avant[0] && apres[1] === 13, '⚠️ elle l’est toujours quand la lecture finit', JSON.stringify(apres));
      verifier(base.sessions.find((s) => s.id === autre.id).statut === 'en_cours', 'la séance ouverte ailleurs n’est pas touchée');
    });

    await scenario('C. Un envoi refusé, la série déjà corrigée', {}, async ({ ouvrirLeDetail, page, m, base, attendre, pret, file, enregistrer, derniere }) => {
      await pret();
      const v = verrou(); let envois = 0;
      m.avant = async ({ table, methode }) => { if (table === 'sets' && methode === 'POST') { envois++; if (envois === 1) { await v.p; return { statut: 409, corps: { code: '23505', message: 'duplicate key value violates unique constraint "sets_rang_unique"', details: null, hint: null } }; } } };
      const modifier = async (reps) => {
        await ouvrirLeDetail();
        await page.locator('#vue-detail button', { hasText: /^Modifier/ }).first().click();
        await page.waitForSelector('#vue-seance:not([hidden])');
        await corriger(page, reps); await enregistrer();
      };
      await modifier(9);
      await attendre(() => envois === 1);
      await modifier(17);
      await page.waitForTimeout(500);
      v.ouvrir();
      await attendre(() => base.sets.some((s) => s.reps === 17), 6000);
      const f = await file();
      verifier(base.sets.some((s) => s.reps === 17), '⚠️ la correction la plus récente part', JSON.stringify(f.map((e) => [e.table, e.version, e.bloquee && e.bloquee.code])));
      verifier(!f.some((e) => e.bloquee), 'rien n’est dit « refusé »');
    });

    await scenario('D. L’app coupée pendant qu’un compte en remplace un autre', {}, async ({ page, m, jusqua, aller, pret, plein }) => {
      await pret();
      m.coupe = true;
      // Le téléphone est au compte « autre » ; les envois de cette personne y sont gardés, en attendant son retour.
      await page.evaluate(async (u) => {
        const e = { cle: 'sessions:x', table: 'sessions', op: 'upsert', id: 'x', seq: 1, version: 1, essais: 0, bloquee: null, donnees: { id: 'x', user_id: u, titre: 'Séance qui attend', debut: '2026-12-20T10:00:00Z', statut: 'terminee', fin: '2026-12-20T11:00:00Z' } };
        await window.THCache.ecrireBrouillon('files-gardees', { [u]: [e] });
        await window.THCache.ecrireMeta('proprietaire', { userId: 'u-autre' });
      }, U);
      await plein(['proprietaire']);
      await page.goto(adresse + '/', { waitUntil: 'load' });
      await page.waitForTimeout(2500);
      const lire = () => page.evaluate((u) => Promise.all([window.THCache.lireAttente(), window.THCache.lireBrouillon('files-gardees'), window.THCache.lireMeta('proprietaire')]).then((r) => ({ file: r[0].map((x) => x.id), gardees: ((r[1] || {})[u] || []).map((x) => x.id), a: r[2] && r[2].userId })), U);
      console.log('    après la coupure :', JSON.stringify(await lire()));
      await plein([]);
      await aller('/', '#vue-liste');
      await page.waitForTimeout(1500);
      const r = await lire();
      verifier(r.a === U, 'le téléphone est à son compte', JSON.stringify(r));
      verifier(r.file.indexOf('x') >= 0, '⚠️ la séance qui attendait est toujours là', JSON.stringify(r));
    });

    await scenario('E. Une correction hors ligne, l’historique plein, l’app rouverte', {}, async ({ page, m, base, jusqua, attendre, aller, pret, plein, file, enregistrer, derniere }) => {
      await pret();
      const sid = derniere().id, n = base.sets.filter((s) => s.session_id === sid).length;
      m.coupe = true;
      await aller('/seance/' + sid, '#vue-detail');
      const modifier = async () => { await page.locator('#vue-detail button', { hasText: /^Modifier/ }).first().click(); await page.waitForSelector('#vue-seance:not([hidden])'); };
      await modifier();
      await plein(['series']);
      await page.locator('#vue-seance .ajout-serie button').first().click();
      await page.waitForTimeout(400);
      const l = page.locator('#vue-seance .bloc-seance').first().locator('.ligne-serie').last(), c = l.locator('input');
      await c.nth(0).fill('70'); await c.nth((await c.count()) - 1).fill('12');
      await l.locator('.ok-serie').click();
      await page.waitForTimeout(400);
      await enregistrer();
      await page.waitForTimeout(1000);
      const compte = async () => (await file()).filter((e) => e.table === 'sets' && e.id === sid).map((e) => e.donnees.length)[0];
      verifier((await compte()) === n + 1, 'la série ajoutée attend dans la file', String(await compte()) + ' / ' + n);
      await plein([]);
      await aller('/seance/' + sid, '#vue-detail');
      await page.waitForTimeout(800);
      await modifier();
      await corriger(page, 9);
      await enregistrer();
      await page.waitForTimeout(1000);
      verifier((await compte()) === n + 1, '⚠️ l’app rouverte, une autre correction : elle n’est pas perdue', String(await compte()) + ' / ' + n);
      m.coupe = false;
      await page.evaluate(() => window.dispatchEvent(new Event('online')));
      await attendre(() => base.sets.some((s) => s.session_id === sid && s.reps === 12 && Number(s.charge_kg) === 70), 8000);
      verifier(base.sets.some((s) => s.session_id === sid && s.reps === 12 && Number(s.charge_kg) === 70), 'le réseau revient : elle est en base');
    });

    await scenario('F. Une routine neuve, la réponse perdue, complétée ailleurs', {}, async ({ page, m, jusqua, attendre, aller, pret }) => {
      await pret();
      await aller('/routine/nouvelle', '#vue-routine');
      await page.fill('#champ-nom-routine', 'Jambes');
      await page.click('#btn-ajouter-exo');
      await page.waitForTimeout(600);
      await page.fill('#champ-recherche-exo', 'couché');
      await jusqua(() => /couché/i.test((document.querySelector('#resultats-exo .resultat') || {}).textContent || ''));
      await page.click('#resultats-exo .resultat');
      await jusqua(() => /couché/i.test(document.getElementById('exos-routine').textContent));
      let perdue = false;
      m.apres = (f) => { if (f === 'routine_enregistrer' && !perdue) { perdue = true; return 'coupe'; } };
      await page.click('#btn-enregistrer-routine');
      await attendre(() => perdue);
      await jusqua(() => !/Enregistrement/.test(document.getElementById('btn-enregistrer-routine').textContent));
      const elle = () => m.routines.find((r) => r.nom === 'Jambes');
      verifier(!!elle() && elle().routine_exercises.length === 1, 'la routine est en base, le téléphone ne le sait pas');
      elle().routine_exercises.push(Object.assign(ligneRoutine('elevation-laterale', 1, NEUF), { routine_id: elle().id }));
      await page.click('#btn-enregistrer-routine');
      await page.waitForSelector('#vue-saisie:not([hidden])', { timeout: 20000 });
      verifier(m.routines.filter((r) => r.nom === 'Jambes').length === 1, 'une seule routine');
      verifier(elle().routine_exercises.some((e) => e.exercise_slug === 'elevation-laterale'), '⚠️ l’exercice ajouté ailleurs y est toujours', elle().routine_exercises.map((e) => e.exercise_slug).join());
      verifier(elle().routine_exercises.some((e) => e.exercise_slug === 'developpe-couche'), 'le sien aussi');
    });

    const tractions = fiche('tractions', 'Tractions', 'poids_du_corps', ['grand_dorsal'], { mesure: 'reps', charge: 'corps', mouvement: 'tirage_vertical' });
    await scenario('G. Une confirmation ouverte, la routine complétée ailleurs', { exos: ['developpe-couche', 'tractions'], faux: { exercices: [tractions], profil: { priorites: ['tractions'], cartes_semaine: {
      ta_priorite: { r: 'oui', cle: 'tractions', le: '2026-12-01', n: 3, cedees: [], ops: [{ r: RT, o: 1, plus: ['tractions'], avant: [], moins: [] }] } } } } }, async ({ page, m, jusqua, attendre, pret }) => {
      await pret();
      await jusqua(() => window.THCache.lireTout('routines').then((l) => l.length > 0), null, 5000);
      await page.goto(adresse + '/saisie', { waitUntil: 'load' });
      await jusqua(() => window.THCache.lireTout('routines').then((l) => l.length > 0));
      const v = verrou();
      m.routines[0].routine_exercises.push(ligneRoutine('developpe-militaire', 2, NEUF));
      m.avant = async ({ table, methode }) => { if (table === 'routines' && methode === 'GET') await v.p; };
      await page.goto(adresse + '/saisie/priorite', { waitUntil: 'load' });
      await jusqua(() => !!Array.from(document.querySelectorAll('button')).find((b) => b.offsetParent && /Changer ou arrêter/.test(b.textContent)));
      await page.locator('button:visible', { hasText: /Changer ou arrêter/ }).first().click();
      await page.locator('#feuille-contenu .priorite-arreter').click();
      await jusqua(() => /Arrêter les tractions/.test(document.getElementById('feuille-contenu').textContent));
      console.log('    feuille :', (await page.locator('#feuille-contenu').innerText()).replace(/\s+/g, ' ').slice(0, 260));
      v.ouvrir();
      await page.waitForTimeout(1500);
      await page.locator('#feuille-contenu button:visible', { hasText: /^Arrêter$/ }).first().click();
      await attendre(() => !m.routines[0].routine_exercises.some((e) => e.exercise_slug === 'tractions'));
      const l = m.routines[0].routine_exercises.map((e) => e.exercise_slug);
      verifier(l.indexOf('tractions') < 0 && l.indexOf('developpe-couche') >= 0, 'les tractions sont sorties de la séance', l.join());
      verifier(l.indexOf('developpe-militaire') >= 0, '⚠️ l’exercice ajouté ailleurs y est toujours', l.join());
    });
  } finally { await nav.close(); await new Promise((r) => serveur.close(r)); rendre(); }
  console.log('\n' + (ko ? '❌ ' + ko + ' échec(s) sur ' : '✅ ') + total + ' vérifications');
  process.exit(ko ? 1 : 0);
})();
