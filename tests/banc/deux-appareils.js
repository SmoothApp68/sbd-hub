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
//   G  une routine complétée ailleurs pendant qu'une confirmation est ouverte ;
//   M  un exercice ajouté par la personne, en séance et hors ligne (« Mon exercice ») ;
//   N  deux noms inconnus d'un import, gardés comme « Mon exercice ».
//
//   node tests/banc/deux-appareils.js
//   SEULEMENT=C node tests/banc/deux-appareils.js
'use strict';
const path = require('path');
const R = path.join(__dirname, '../..');
// `RACINE_APP` : une autre app à servir (celle d'avant une correction), pour voir un scénario rouge.
const APP = process.env.RACINE_APP || path.join(R, 'v2');
const { chromium } = require(path.join(R, 'node_modules/playwright-core'));
const Garde = require('./garde-reseau.js');
const { creer } = require(path.join(R, 'v2-atelier/banc/serveur-pages.js'));
const Verrou = require('./verrou.js');
const Horloge = require('./horloge.js');
const FauxRoutines = require('./faux-routines.js');
const { U, CATALOGUE, fauxSupabase, fiche } = require('./cibles-44-48.js');
// Le catalogue des programmes de référence : assez d'exercices pour un vrai programme (scénarios I et J).
const vrais = Object.entries(require(path.join(R, 'tests/unit/helpers-programmes-de-reference.js')).catalogue()).map(([slug, f]) =>
  Object.assign(fiche(slug, slug.replace(/[-_]/g, ' '), f.equipement, f.muscles_primaires, { muscles_secondaires: f.muscles_secondaires }), f.mouvement ? { mouvement: f.mouvement } : {}));
const capture = (page, nom) => (process.env.CAPTURES ? page.screenshot({ path: path.join(process.env.CAPTURES, nom + '.png') }) : null);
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
  const serveur = creer({ racine: APP });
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
      const m = { routines: decor.routines || [uneRoutine(decor.exos || ['developpe-couche', 'developpe-militaire'])], coupe: false, avant: null, apres: null };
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
        if (table === 'sessions' && methode === 'DELETE') { const id = (url.searchParams.get('id') || '').replace('eq.', '');
          base.sessions = base.sessions.filter((x) => x.id !== id); base.sets = base.sets.filter((x) => x.session_id !== id); return json([]); }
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
      // 30/12/2026 — ce qui était à l'écran, et les erreurs de la page : un délai dépassé seul ne dit pas si l'app a échoué ou si la page était figée (`bancs-a-tour-de-role.md`).
      const vu = await Promise.race([
        ctx.pages()[0].evaluate(() => ({ adresse: location.pathname, vues: [...document.querySelectorAll('main > section')].filter((x) => !x.hidden).map((x) => x.id), semaine: document.getElementById('barre-seances').textContent, liste: document.getElementById('liste-seances').textContent.slice(0, 120) })).catch((x) => String(x).slice(0, 120)),
        new Promise((r) => setTimeout(() => r('page figée : aucune réponse en 5 s'), 5000)) ]);
      verifier(false, '[exception] ' + nom, String(e && e.message || e).slice(0, 500) + ' | à l’écran : ' + JSON.stringify(vu) + ' | erreurs de la page : ' + JSON.stringify(errs) + ' | ' + String(e && e.stack || '').split('\n').filter((l) => /deux-appareils/.test(l)).slice(0, 3).join(' '));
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

    await scenario('H. « Modifier », toutes les séries décochées', {}, async ({ ouvrirLeDetail, page, base, attendre, pret, enregistrer }) => {
      await pret();
      const feuille = () => page.locator('#feuille-contenu').innerText().then((t) => t.replace(/\s+/g, ' '));
      await ouvrirLeDetail();
      const sid = page.url().split('/').pop(), n = base.sets.filter((s) => s.session_id === sid).length;
      verifier(n > 0, 'une séance qui a des séries', page.url());
      await page.locator('#vue-detail button', { hasText: /^Modifier/ }).first().click();
      await page.waitForSelector('#vue-seance:not([hidden])');
      for (let k = 0; k < 30 && await page.locator('#vue-seance .ok-serie.cochee').count(); k++) {
        await page.locator('#vue-seance .ok-serie.cochee').first().click(); await page.waitForTimeout(60);
      }
      await enregistrer();
      await page.waitForTimeout(1200);
      const t = await feuille();
      verifier(/Supprimer cette séance \?/.test(t) && /Il ne reste aucune série\. \d+ séries seront effacées avec elle\. Rien ne la remet en place\./.test(t), '⚠️ la suppression se demande', t.slice(0, 200));
      await capture(page, 'H-aucune-serie');
      verifier(base.sets.filter((s) => s.session_id === sid).length === n, '⚠️ rien n’est parti avant la réponse', String(base.sets.filter((s) => s.session_id === sid).length) + ' / ' + n);
      await page.locator('#feuille-contenu button:visible', { hasText: /^Annuler$/ }).first().click();
      await page.waitForTimeout(400);
      verifier(await page.locator('#vue-seance').isVisible() && !!(await page.evaluate(() => window.THCache.lireBrouillon('seance'))), '« Annuler » rend la correction');
      verifier(base.sets.filter((s) => s.session_id === sid).length === n, 'et rien n’est effacé');
      await enregistrer();
      await page.locator('#feuille-contenu button:visible', { hasText: /^Supprimer$/ }).first().click();
      await attendre(() => !base.sessions.some((x) => x.id === sid), 6000);
      await page.waitForTimeout(500);
      verifier(!base.sessions.some((x) => x.id === sid), '« Supprimer » la supprime en base');
      verifier(!(await page.evaluate((id) => window.THCache.lireTout('seances').then((l) => l.some((x) => x.id === id)), sid)), '« Supprimer » la retire du téléphone');
    });

    const A_CONSTRUIRE = { questionnaire_fait_le: '2026-12-01T10:00:00Z', programme_choix: 'construis', programme_construit_le: null, programme_construit_dossier: null, objectif: 'muscle', anciennete: '1_3_ans', seances_par_semaine: 3, duree_seance_min: 60, materiel: 'salle_complete', exercices_ecartes: null };
    const programme = (profil) => ({ routines: [], faux: { seances: 0, sansRoutine: true, catalogue: vrais, profil: Object.assign({}, A_CONSTRUIRE, profil) } });
    const voirMonProgramme = async (page, aller) => {
      await aller('/saisie', '#vue-saisie');
      await page.locator('#bandeau-questionnaire button', { hasText: /Voir mon programme/ }).click();
      await page.waitForSelector('#feuille-seance:not([hidden])');
      await page.waitForTimeout(500);
    };
    for (const lues of [1, 2]) {
      await scenario('I. Un programme de trois séances coupé après ' + lues, programme(), async ({ page, m, base, jusqua, attendre, aller, pret }) => {
        await pret();
        await voirMonProgramme(page, aller);
        const noms = await page.evaluate(() => Array.from(document.querySelectorAll('#feuille-contenu .apercu-seance, #feuille-contenu .apercu-carte')).length);
        let n = 0;
        // La première réponse se perd aussi au second passage : la séance est en base, le téléphone ne le sait pas.
        m.avant = async ({ table }) => { if (table === 'routine_enregistrer') { n++; if (n > lues) { m.coupe = true; return 'coupe'; } } };
        await page.click('#feuille-contenu .apercu-creer');
        await attendre(() => m.coupe);
        m.avant = null; m.coupe = false;
        await aller('/saisie', '#vue-saisie');
        await jusqua(() => window.THCache.lireTout('routines').then((l) => l.length > 0));
        await page.waitForTimeout(800);
        const manquent = 3 - lues, bandeau = () => page.locator('#bandeau-questionnaire').innerText().then((t) => t.replace(/\s+/g, ' ').trim());
        const t = await page.locator('#bandeau-questionnaire').isVisible() ? await bandeau() : '';
        verifier(m.routines.length === lues, lues + ' en base', String(m.routines.length) + ' · ' + noms);
        verifier(t.toLowerCase() === (manquent > 1 ? 'il manque 2 séances à ton programme. laisser comme ça les créer' : 'il manque 1 séance à ton programme. laisser comme ça la créer'), '⚠️ l’app rouverte dit ce qui manque', t);
        await capture(page, 'I-bandeau-' + manquent);
        await page.locator('#bandeau-questionnaire button.principal').click();
        await page.waitForSelector('#feuille-seance:not([hidden])');
        await page.waitForTimeout(400);
        await capture(page, 'I-apercu-' + manquent);
        await page.evaluate(() => { const b = document.querySelector('#feuille-contenu .apercu-creer'); b.click(); b.click(); });
        await attendre(() => m.routines.length >= 3);
        await page.waitForTimeout(1500);
        const l = m.routines;
        verifier(l.length === 3 && new Set(l.map((r) => r.nom)).size === 3 && new Set(l.map((r) => r.dossier)).size === 1, '⚠️ les trois séances, une fois chacune, dans le même dossier (deux touchers)', JSON.stringify(l.map((r) => [r.nom, r.dossier])));
        verifier(base.profiles[0].programme_construit_dossier === l[0].dossier, 'le programme est le sien', String(base.profiles[0].programme_construit_dossier));
        await aller('/saisie', '#vue-saisie'); await page.waitForTimeout(800);
        verifier(!/Il manque/.test(await page.locator('#bandeau-questionnaire').isVisible() ? await bandeau() : ''), 'le bandeau ne revient pas');
        verifier((await page.evaluate(() => window.THCache.lireBrouillon('programme'))) === null, 'plus rien n’attend sur le téléphone');
      });
    }
    await scenario('J. Tous les exercices écartés', programme({ exercices_ecartes: vrais.map((x) => x.slug) }), async ({ page, aller, pret }) => {
      await pret();
      await voirMonProgramme(page, aller);
      const t = (await page.locator('#feuille-contenu').innerText()).replace(/\s+/g, ' ');
      verifier(/Aucun exercice possible Tu as écarté tous ceux que tu peux faire avec ton matériel\. Tu peux en remettre dans Profil, « Mon coach », « Ce que le coach a retenu »\./.test(t), '⚠️ l’app dit la vraie raison', t.slice(0, 220));
      await capture(page, 'J-aucun-exercice');
    });

    await scenario('K. Une correction en route, une autre fenêtre prend la main', {}, async ({ ouvrirLeDetail, page, m, ctx, attendre, pret, enregistrer, file }) => {
      await pret();
      const v = verrou(); let parti = false, apres = 0;
      m.avant = async ({ table, methode, req }) => {
        if (table !== 'sets') return;
        if (methode === 'DELETE' && !parti) { parti = true; await v.p; return; }
        if (methode === 'POST' && parti && req.frame().page() === page) apres++;
      };
      await ouvrirLeDetail();
      await page.locator('#vue-detail button', { hasText: /^Modifier/ }).first().click();
      await page.waitForSelector('#vue-seance:not([hidden])');
      await page.locator('#vue-seance .ok-serie').first().click();
      await corriger(page, 19);
      await enregistrer();
      await attendre(() => parti, 8000);
      verifier(parti, 'la correction est en route');
      const autre = await ctx.newPage();
      await autre.goto(adresse + '/', { waitUntil: 'load' });
      await autre.locator('button:visible', { hasText: /Utiliser ici/ }).first().click();
      await autre.waitForTimeout(2500);
      verifier(await page.evaluate(() => !window.THCache.peutEnvoyer()), 'la première fenêtre n’a plus la main');
      m.avant = async ({ table, methode, req }) => { if (table === 'sets' && methode === 'POST' && req.frame().page() === page) apres++; };
      v.ouvrir();
      await page.waitForTimeout(1500);
      verifier(apres === 0, '⚠️ elle n’écrit plus par-dessus l’autre', String(apres));
      console.log('    file :', JSON.stringify((await file()).map((e) => [e.table, !!e.bloquee])));
      verifier(!(await file()).some((e) => e.bloquee), 'rien n’est dit « refusé »');
    });

    await scenario('L. Une fenêtre qui n’a pas la main, un réglage touché', {}, async ({ page, ctx, base, pret }) => {
      await pret();
      const autre = await ctx.newPage();
      await autre.goto(adresse + '/', { waitUntil: 'load' });
      await autre.locator('button:visible', { hasText: /Utiliser ici/ }).first().click();
      await autre.waitForTimeout(2500);
      verifier(await page.evaluate(() => !window.THCache.peutEnvoyer()), 'la première fenêtre lit seulement');
      const avant = JSON.stringify(base.profiles[0]);
      await page.locator('#onglet-profil').click();
      await page.waitForTimeout(500);
      await page.locator('#vue-profil button:visible', { hasText: /^Mon coach/ }).first().click();
      await page.locator('#vue-profil button:visible', { hasText: /^Mon rythme/ }).first().click();
      await page.waitForTimeout(800);
      const t = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
      verifier(/Utiliser ici/.test(t), '⚠️ elle demande la main au lieu d’ouvrir un réglage qui ne partirait pas', t.slice(-200));
      verifier(JSON.stringify(base.profiles[0]) === avant, 'rien n’est écrit');
    });

    // 30/12/2026 (delta 2026-12-30-mon-exercice) — un exercice ajouté en séance sans réseau. La fausse base refuse ce qui cite un exercice qu'elle n'a pas.
    const cat = CATALOGUE.concat([]), recus = [];
    await scenario('M. « Mon exercice » ajouté hors ligne, puis le réseau revient', { faux: { catalogue: cat } }, async ({ page, m, base, jusqua, attendre, aller, pret, file }) => {
      await pret();
      m.avant = async ({ table, methode, req, url }) => {
        if (table === 'exercises' && methode === 'POST') { const l = [].concat(req.postDataJSON())[0]; recus.push(['exercises', l]); const i = cat.findIndex((x) => x.slug === l.slug); if (i >= 0) cat[i] = l; else cat.push(l); return { statut: 201, corps: [] }; }
        if (table === 'exercises' && methode === 'DELETE') { const g = (url.searchParams.get('slug') || '').slice(3); cat.splice(cat.findIndex((x) => x.slug === g), 1); return { statut: 200, corps: [] }; }
        if (table === 'sets' && methode === 'POST') { const l = [].concat(req.postDataJSON()); recus.push(['sets', l]); if (l.some((x) => !cat.some((c) => c.slug === x.exercise_slug))) return { statut: 409, corps: { code: '23503', message: 'sets_exercise_slug_fkey' } }; }
      };
      page.setDefaultTimeout(8000);
      await aller('/saisie', '#vue-saisie');
      await page.locator('button.demarrer').first().click();
      await page.waitForSelector('#vue-seance:not([hidden])');
      await page.waitForTimeout(800);
      m.coupe = true;
      await page.click('#btn-ajouter-exo-seance');
      await page.fill('#champ-recherche-exo', 'viking press');
      await capture(page, 'M1-recherche');
      await page.locator('#resultats-exo .ajouter-mon-exercice').click();
      await capture(page, 'M2-formulaire');
      const ajouter = page.locator('#resultats-exo .principal');
      verifier(await ajouter.isDisabled(), '⚠️ sans exercice ressemblant, rien ne s’ajoute');
      await page.locator('#resultats-exo .mon-exercice-voisin').click();
      await page.fill('#champ-recherche-exo', 'militaire');
      await capture(page, 'M3-voisin');
      await page.locator('#resultats-exo button', { hasText: /militaire/i }).first().click();
      await capture(page, 'M4-rempli');
      await ajouter.click();
      verifier(await jusqua(() => /Viking press/.test(document.getElementById('vue-seance').innerText)), 'il est dans la séance');
      await page.waitForTimeout(600);
      await capture(page, 'M5-seance');
      verifier((await file()).some((e) => e.table === 'exercises'), 'il attend dans la file');
      const bloc = page.locator('#vue-seance .bloc-seance', { hasText: 'Viking press' }).first(), c = bloc.locator('.ligne-serie').first().locator('input');
      verifier((await c.nth(0).inputValue()) === '', '⚠️ aucune charge proposée la première fois', await c.nth(0).inputValue());
      await c.nth(0).fill('40'); await c.nth((await c.count()) - 1).fill('10');
      await bloc.locator('.ok-serie').first().click();
      await page.waitForTimeout(500);
      m.coupe = false;
      await page.evaluate(() => window.dispatchEvent(new Event('online')));
      const slug = () => (cat.find((x) => x.nom === 'Viking press') || {}).slug;
      verifier(await attendre(() => base.sets.some((x) => slug() && x.exercise_slug === slug() && x.reps === 10)), 'sa série est en base');
      verifier(recus.length && recus[0][0] === 'exercises', '⚠️ l’exercice est parti avant ses séries', recus.map((x) => x[0]).join());
      const l = cat.find((x) => x.slug === slug()) || {};
      verifier(l.proprietaire === U && !!l.ressemble_a && !l.mouvement, 'à elle, avec celui qui lui ressemble, sans mouvement', JSON.stringify(l));
      verifier(await attendre(async () => (await file()).length === 0), 'la file est vide', JSON.stringify((await file()).map((e) => [e.table, e.bloquee])));

      await aller('/exercice/' + slug(), '#vue-exercice');
      await page.waitForTimeout(800);
      await capture(page, 'M6-fiche');
      await page.click('.menu-mon-exercice');
      await capture(page, 'M7-menu');
      verifier(/Impossible.*séance|Impossible.*série/.test(await page.locator('#feuille-contenu').innerText()), 'il a servi : il ne se supprime pas');
      await page.locator('#feuille-contenu button', { hasText: 'Renommer' }).click();
      await page.fill('#feuille-contenu input', 'Presse viking');
      await capture(page, 'M8-renommer');
      await page.locator('#feuille-contenu .principal').click();
      verifier(await attendre(() => cat.some((x) => x.slug === l.slug && x.nom === 'Presse viking')), 'renommé, en base aussi');
      verifier(/Presse viking/.test(await page.locator('#vue-exercice').innerText()), 'et sur sa page');
    });

    await scenario('N. Un import, deux noms inconnus gardés comme « Mon exercice »', {}, async ({ page, attendre, aller, pret, file, jusqua, m }) => {
      const envois = [];
      m.avant = async ({ table, methode, req }) => { if (methode === 'POST' && ['exercises', 'alias_exercice', 'sets'].indexOf(table) >= 0) envois.push([table, [].concat(req.postDataJSON())]); };
      page.setDefaultTimeout(8000);
      await pret();
      await aller('/profil/import', '#vue-import');
      const l = (nom, kg) => 'Jambes,"16 juin 2025, 10:24","16 juin 2025, 11:24",,' + nom + ',,,0,normal,' + kg + ',10,,,\n';
      await page.setInputFiles('#fichier-hevy', { name: 'hevy.csv', mimeType: 'text/csv', buffer: Buffer.from('title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe\n' + l('Zorglub Press', 50) + l('Yoke Bizarre', 80)) });
      await page.locator('#vue-import button', { hasText: /^Choisir/ }).first().click();
      await capture(page, 'N1-rattacher');
      const garder = async (voisin) => {
        await page.click('#btn-garder-mon-exercice');
        await page.locator('.mon-exercice-voisin').click();
        await page.fill('#champ-recherche-exo', voisin);
        await page.locator('#resultats-exo button', { hasText: new RegExp(voisin, 'i') }).first().click();
        await page.locator('#resultats-exo .principal').click();
      };
      await garder('militaire');
      verifier(await jusqua(() => !document.getElementById('catalogue').hidden && /Yoke Bizarre/.test(document.getElementById('titre-catalogue').textContent)), '⚠️ le nom inconnu suivant s’ouvre tout seul');
      await capture(page, 'N2-suivant');
      await garder('militaire');
      verifier(await jusqua(() => document.getElementById('catalogue').hidden), 'le dernier : retour à l’import');
      await capture(page, 'N3-import');
      await page.locator('#vue-import button:visible', { hasText: /^Importer/ }).first().click();
      verifier(await attendre(() => envois.some((e) => e[0] === 'sets')), 'les séries partent');
      const perso = envois.filter((e) => e[0] === 'exercises').map((e) => e[1][0].slug);
      const series = [].concat(...envois.filter((e) => e[0] === 'sets').map((e) => e[1]));
      verifier(new Set(perso).size === 2 && series.length === 2 && series.every((s) => perso.indexOf(s.exercise_slug) >= 0), 'chacune à son exercice', JSON.stringify(envois.map((e) => [e[0], e[1].map((x) => x.nom || x.alias || x.exercise_slug)])));
      verifier(new Set(envois.filter((e) => e[0] === 'alias_exercice').map((e) => e[1][0].alias)).size === 2, 'les deux noms sont retenus pour la prochaine fois');
      verifier(await attendre(async () => (await file()).length === 0), 'la file est vide', JSON.stringify((await file()).map((e) => [e.table, e.bloquee])));
    });
  } finally { await nav.close(); await new Promise((r) => serveur.close(r)); rendre(); }
  console.log('\n' + (ko ? '❌ ' + ko + ' échec(s) sur ' : '✅ ') + total + ' vérifications');
  process.exit(ko ? 1 : 0);
})();
