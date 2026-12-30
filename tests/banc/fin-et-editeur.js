#!/usr/bin/env node
// tests/banc/fin-et-editeur.js — LA FIN D'UNE SÉANCE ET L'ÉDITEUR DE ROUTINE, QUAND TOUT NE SE PASSE PAS BIEN (30/12/2026).
//
// La vraie app, un faux Supabase, un téléphone qui refuse d'écrire ou un réseau lent :
//   A  la photo de fin, le téléphone plein ;
//   B  une séance passée ouverte en « Modifier », puis l'accueil ;
//   C  l'éditeur, ce qui se tape pendant « Enregistrement… » ;
//   E  la photo de fin, plus aucune place nulle part ;
//   D  l'éditeur, « Ranger » puis « Annuler », et l'app rouverte ;
//   F  « Garder la séance ouverte », puis la suite six heures après.
//
//   node tests/banc/fin-et-editeur.js
//   SEULEMENT=C node tests/banc/fin-et-editeur.js
'use strict';
const path = require('path');
const fs = require('fs');
const R = path.join(__dirname, '../..');
const { chromium } = require(path.join(R, 'node_modules/playwright-core'));
const Garde = require('./garde-reseau.js');
const { FINI } = require('./premier-chargement.js');
const { creer } = require(path.join(R, 'v2-atelier/banc/serveur-pages.js'));
const Verrou = require('./verrou.js');
const Horloge = require('./horloge.js');
const FauxRoutines = require('./faux-routines.js');
const { U, fauxSupabase } = require('./cibles-44-48.js');
const CHROME = process.env.CHROME_BIN || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const CAPTURES = process.env.CAPTURES || null;
if (CAPTURES) fs.mkdirSync(CAPTURES, { recursive: true });
const SEULEMENT = process.env.SEULEMENT || null;
let ko = 0, total = 0;
const verifier = (c, m, d) => { total++; console.log((c ? '   ✅ ' : '   ❌ ') + m + (c || d === undefined ? '' : '  → ' + d)); if (!c) ko++; };

const RT = '11111111-1111-4111-8111-111111111111';
const EXOS = ['developpe-couche', 'developpe-militaire'];
const uneRoutine = (slugs) => ({ id: RT, user_id: U, nom: 'Haut A', note: null, archivee_a: null, created_at: '2026-01-01T10:00:00Z', modifiee_a: null, rang: 0, dossier: null, jours: null,
  routine_exercises: slugs.map((slug, i) => ({ id: '2222222' + i + '-2222-4222-8222-222222222222', routine_id: RT, rang: i, exercise_slug: slug, repos_cible_s: 120, groupe_superset: null, note: null, zone: null, chauffes_du_coach: null,
    routine_sets: [1, 2, 3].map((r) => ({ id: '3333333' + i + '-3333-4333-8333-33333333333' + r, routine_exercise_id: '2222222' + i + '-2222-4222-8222-222222222222', user_id: U, rang: r, type_serie: 'travail', reps_visees: 8, charge_cible_kg: null, duree_cible_s: null, distance_cible_m: null, au_max: false })) })) });

(async () => {
  const rendre = await Verrou.prendre('fin-et-editeur');
  const serveur = creer({ racine: path.join(R, 'v2') });
  const port = await Verrou.ecouter(serveur);
  const nav = await Garde.lancer(chromium, { executablePath: CHROME, args: ['--no-sandbox'] });
  const base = 'http://127.0.0.1:' + port;
  const scenario = async (nom, jouer) => {
    if (SEULEMENT && SEULEMENT.indexOf(nom.charAt(0)) < 0) return;
    console.log('\n══ ' + nom + ' ══');
    const errs = [];
    const ctx = await nav.newContext({ viewport: { width: 380, height: 820 }, deviceScaleFactor: 2, serviceWorkers: 'block', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
    try {
      if (Horloge.DECALAGE) await ctx.addInitScript(Horloge.scriptNavigateur(Horloge.DECALAGE));
      await ctx.addInitScript((u) => {
        const J = JSON.stringify({ access_token: 'faux', refresh_token: 'faux', expires_at: 4102444800, token_type: 'bearer', user: { id: u, email: 'fin@test' } });
        localStorage.setItem('th-v2-auth', J);
        const vr = Storage.prototype.removeItem; Storage.prototype.removeItem = function (c) { if (c === 'th-v2-auth') return; return vr.call(this, c); };
        const vs = Storage.prototype.setItem; Storage.prototype.setItem = function (c, v) { return vs.call(this, c, c === 'th-v2-auth' ? J : v); };
        // Le téléphone plein : `__plein` nomme les magasins (ou les clés) qui refusent.
        const put = IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put = function (v) {
          if ((window.__plein || []).some((x) => x === this.name || (v && x === v.cle))) throw new DOMException('plus de place', 'QuotaExceededError');
          return put.apply(this, arguments);
        };
      }, U);
      const faux = fauxSupabase({ profilTenu: true });
      const m = { routines: [uneRoutine(EXOS)], retenir: null, envoyes: [], coupe: false };
      await ctx.route(/supabase\.co/, async (route) => {
        const url = new URL(route.request().url()), nomTable = url.pathname.split('/').pop(), methode = route.request().method();
        const json = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
        if (methode === 'OPTIONS') return faux(route);
        if (m.coupe) return route.abort('internetdisconnected');
        if (/\/storage\/v1\/object\//.test(url.pathname) && methode === 'POST') { m.envoyes.push(url.pathname); return json({ Key: 'x', path: 'x' }); }
        if (FauxRoutines.FONCTIONS.indexOf(nomTable) >= 0) {
          if (nomTable === 'routine_enregistrer' && m.retenir) await m.retenir;
          const r = FauxRoutines.appeler(nomTable, route.request().postDataJSON(), m.routines, { moi: U });
          m.routines = r.liste;
          return json(r.corps, r.statut);
        }
        if (nomTable === 'routines' && methode === 'GET') return json(m.routines);
        return faux(route);
      });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
      const jusqua = async (f, arg) => { for (let t = 0; t < 20000; t += 50) { if (await page.evaluate(f, arg).catch(() => false)) return true; await page.waitForTimeout(50); } return false; };
      const aller = async (chemin, vue) => { await page.goto(base + chemin, { waitUntil: 'load' }); await page.waitForSelector(vue + ':not([hidden])', { timeout: 60000 }); };
      const editeur = async () => { await aller('/routine/' + RT, '#vue-routine'); await jusqua(() => /couché/i.test(document.getElementById('exos-routine').textContent)); };
      const photo = async (f) => { if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, f + '.png') }); };
      await jouer({ page, m, jusqua, aller, editeur, photo, ctx });
      verifier(errs.length === 0, 'aucune erreur de page', errs.join(' | '));
    } catch (e) {
      verifier(false, '[exception] ' + nom, String(e && e.stack || e).slice(0, 900));
    } finally { await ctx.close(); }
  };
  const medias = (page) => page.evaluate(() => window.THCache.lireTout('medias').then((l) => l.length));

  // Une séance d'une série, un selfie, « Enregistrer » sans réseau. `plein` : ce que le téléphone refuse, avant la photo ou juste après.
  const finirAvecUnSelfie = async ({ page, m, jusqua, aller, photo }, nom, plein, avantLaPhoto) => {
    const remplir = () => page.evaluate((l) => { window.__plein = l; }, plein);
    await aller('/', '#vue-liste');
    await jusqua(FINI);
    await aller('/saisie', '#vue-saisie');
    await page.waitForSelector('button.demarrer', { timeout: 30000 });
    await page.evaluate(() => document.querySelector('button.demarrer').click());
    await jusqua(() => document.querySelectorAll('#vue-seance .ligne-serie').length > 0);
    const ligne = page.locator('#vue-seance .ligne-serie').first(), champs = ligne.locator('input');
    await champs.nth(0).fill('80'); await champs.nth((await champs.count()) - 1).fill('8');
    await ligne.locator('.ok-serie').click();
    await page.waitForTimeout(500);
    m.coupe = true;
    await page.evaluate(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^Terminer/.test(x.textContent.trim()) && x.offsetParent); b.click(); });
    await jusqua(() => !!document.querySelector('#feuille-seance:not([hidden])'));
    if (avantLaPhoto) await remplir();
    const im = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 60; c.height = 60; c.getContext('2d').fillRect(0, 0, 60, 60); return c.toDataURL('image/jpeg').split(',')[1]; });
    await page.locator('#feuille-seance input[type=file][capture]').setInputFiles({ name: 'selfie.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(im, 'base64') });
    await jusqua(() => !!document.querySelector('#feuille-seance img'));
    await page.waitForTimeout(400);
    if (!avantLaPhoto) await remplir();
    await page.locator('#feuille-seance button', { hasText: /^(Terminer|Enregistrer)/ }).last().click();
    await jusqua(() => { const t = document.getElementById('toast-recap'); return !!t && !t.hidden && !!t.textContent.trim(); });
    await page.waitForTimeout(800);
    await photo(nom);
    return page.evaluate(() => document.getElementById('toast-recap').textContent);
  };

  try {
    await scenario('A. La photo de fin, le téléphone plein', async (o) => {
      const { page, m, aller } = o;
      const toast = await finirAvecUnSelfie(o, 'A', ['medias'], false);
      verifier(!/ne ferme pas/.test(toast), 'le téléphone en garde une copie : aucun avertissement', toast);
      const page2 = await page.evaluate(() => window.THCache.lireBrouillon('page-de-fin').then((p) => p && p.photos.length, () => 'illisible'));
      verifier((await medias(page)) === 1 || page2 === 1, '⚠️ la photo est encore sur le téléphone', JSON.stringify([await medias(page), page2]));
      m.coupe = false;
      await aller('/', '#vue-liste');
      for (let t = 0; t < 40 && !m.envoyes.length; t++) await page.waitForTimeout(250);
      verifier(m.envoyes.length === 1, '⚠️ l’app rouverte avec du réseau : elle part, une fois', JSON.stringify(m.envoyes));
    });

    await scenario('E. Plus aucune place : la photo n’est que dans l’app', async (o) => {
      const { page, m, jusqua } = o;
      const toast = await finirAvecUnSelfie(o, 'E', ['medias', 'page-de-fin'], true);
      verifier(/^Séance enregistrée\. Ta photo n’est pas encore partie\u00a0: ne ferme pas l’app\./.test(toast), '⚠️ le message le dit', toast);
      const id = await page.evaluate(() => window.THCache.lireTout('seances').then((l) => l.filter((x) => x.statut === 'terminee').sort((a, b) => (a.debut < b.debut ? 1 : -1))[0]).then((x) => x && [x.id, Date.now() - Date.parse(x.debut) < 600000]));
      verifier(!!id && id[1], '⚠️ la séance, elle, est bien écrite sur le téléphone', JSON.stringify(id));
      m.coupe = false;
      await page.evaluate(() => window.dispatchEvent(new Event('online')));
      for (let t = 0; t < 60 && !m.envoyes.length; t++) await page.waitForTimeout(250);
      verifier(m.envoyes.length === 1, '⚠️ le réseau revient : elle part, une fois, sans place sur le disque', JSON.stringify(m.envoyes));
      await jusqua(() => !/ne ferme pas/.test(document.getElementById('toast-recap').textContent));
      const apres = await page.evaluate(() => document.getElementById('toast-recap').textContent);
      verifier(!/ne ferme pas/.test(apres), 'partie : le message redevient ordinaire', apres);
    });

    await scenario('B. Une séance passée en « Modifier », puis l’accueil', async ({ page, jusqua, aller, photo }) => {
      await aller('/', '#vue-liste');
      await jusqua(() => window.THCache.lireTout('seances').then((l) => l.length > 0 && window.THCache.lireTout('series').then((x) => x.length > 0)));
      const id = await page.evaluate(() => window.THCache.lireTout('seances').then((l) => l.slice().sort((a, b) => (a.debut < b.debut ? 1 : -1))[0].id));
      await aller('/seance/' + id, '#vue-detail');
      await page.locator('#vue-detail button', { hasText: /^Modifier/ }).first().click();
      await page.waitForSelector('#vue-seance:not([hidden])');
      await page.locator('#onglet-seances').click();
      await page.waitForSelector('#vue-liste:not([hidden])');
      await page.waitForTimeout(400);
      const t = await page.evaluate(() => document.getElementById('prochaine-seance').textContent);
      await photo('B1');
      verifier(!/encore ouverte|Terminer à/.test(t), '⚠️ l’accueil ne dit pas « encore ouverte » d’une séance terminée', t);
      console.log('   carte :', t);
    });

    await scenario('C. L’éditeur : ce qui se tape pendant « Enregistrement… »', async ({ page, m, jusqua, editeur, photo }) => {
      await editeur();
      await page.fill('#champ-nom-routine', 'Haut B');
      let lacher; m.retenir = new Promise((r) => { lacher = r; });
      await page.click('#btn-enregistrer-routine');
      await jusqua(() => /Enregistrement/.test(document.getElementById('btn-enregistrer-routine').textContent));
      await page.waitForTimeout(300);
      await page.locator('#champ-nom-routine').fill('Haut du lundi');
      await photo('C1');
      m.retenir = null; lacher();
      await page.waitForTimeout(2500);
      const vu = await page.evaluate(() => ({ vue: Array.from(document.querySelectorAll('main > section')).filter((x) => !x.hidden).map((x) => x.id), champ: document.getElementById('champ-nom-routine').value }));
      const garde = await page.evaluate(() => window.THCache.lireBrouillon('routine').then((b) => JSON.stringify(b && b.brouillons.map((x) => x.nom))));
      console.log('   ', JSON.stringify(vu), garde, m.routines[0].nom);
      verifier(m.routines[0].nom === 'Haut B' && vu.vue.join() === 'vue-routine' && vu.champ === 'Haut du lundi', 'la première version est en base, la suite reste à l’écran', JSON.stringify(vu));
      verifier(m.routines[0].nom === 'Haut du lundi' || /Haut du lundi/.test(garde || ''), '⚠️ le nom tapé pendant l’envoi n’est pas perdu', JSON.stringify([m.routines[0].nom, garde]));
      await page.click('#btn-enregistrer-routine');
      await page.waitForSelector('#vue-saisie:not([hidden])', { timeout: 20000 });
      verifier(m.routines[0].nom === 'Haut du lundi' && m.routines[0].routine_exercises.length === 2, '« Enregistrer » de nouveau : la suite part, rien ne manque', m.routines[0].nom);
      verifier((await page.evaluate(() => window.THCache.lireBrouillon('routine'))) === null, 'plus aucun brouillon');
    });

    await scenario('D. « Ranger », « Annuler », et l’app rouverte', async ({ page, jusqua, editeur }) => {
      await editeur();
      const ordre = () => page.evaluate(() => window.THCache.lireBrouillon('routine').then((b) => b && b.brouillons[0].brouillon.exercices.map((e) => e.exercise_slug).join()));
      await page.click('#btn-ranger-routine');
      await page.waitForTimeout(300);
      await page.locator('#vue-routine button[aria-label*="escendre"]').first().click();
      await jusqua(() => window.THCache.lireBrouillon('routine').then((b) => !!b));
      console.log('    déplacé :', await ordre());
      await page.locator('button:visible', { hasText: /^Annuler$/ }).first().click();
      await page.waitForTimeout(500);
      const o = await ordre();
      verifier(!o || o === EXOS.join(), '⚠️ l’ordre annulé n’est pas gardé', o);
    });

    // 30/12/2026 (specs/deltas/2026-12-30-garder-la-seance-ouverte.md) — la vraie app, l'horloge avancée de six heures entre les deux moitiés.
    await scenario('F. « Garder la séance ouverte », puis la suite le soir', async ({ page, jusqua, aller, photo, ctx }) => {
      const faireUneSerie = async () => {
        const ligne = page.locator('#vue-seance .ligne-serie:not(:has(.serie.fait))').first(), champs = ligne.locator('input');
        const n = await page.evaluate(() => document.querySelectorAll('#vue-seance .serie.fait').length);
        await champs.nth(0).fill('80'); await champs.nth((await champs.count()) - 1).fill('8');
        await ligne.locator('.ok-serie').click();
        return jusqua((k) => document.querySelectorAll('#vue-seance .serie.fait').length > k, n);
      };
      const terminer = async () => {
        await page.evaluate(() => Array.from(document.querySelectorAll('button')).find((x) => /^Terminer/.test(x.textContent.trim()) && x.offsetParent).click());
        await jusqua(() => !!document.querySelector('#feuille-seance:not([hidden]) .recap-tuiles'));
        return page.evaluate(() => ({ tuiles: Array.from(document.querySelectorAll('#feuille-seance .recap-tuiles > *')).map((x) => Array.from(x.children).map((y) => y.textContent).join(' ')), bas: document.getElementById('btn-fermer-feuille').textContent }));
      };
      await aller('/', '#vue-liste');
      await jusqua(() => window.THCache.lireMeta('profil').then((p) => !!p));
      await aller('/saisie', '#vue-saisie');
      await page.waitForSelector('button.demarrer', { timeout: 30000 });
      await page.evaluate(() => document.querySelector('button.demarrer').click());
      await jusqua(() => document.querySelectorAll('#vue-seance .ligne-serie').length > 0);
      verifier(await faireUneSerie(), 'une série faite');
      let v = await terminer();
      await photo('F1');
      verifier(v.bas === 'Garder la séance ouverte' && v.tuiles[3] === '1 sur 2 exercices', '⚠️ il reste des exercices : le bouton et la tuile le disent', JSON.stringify(v));
      await page.click('#btn-fermer-feuille');
      const garde = await page.evaluate(() => ({ ouverte: !document.getElementById('vue-seance').hidden, bas: document.getElementById('btn-fermer-feuille').textContent }));
      verifier(garde.ouverte && garde.bas === 'Fermer', 'la séance reste ouverte, et la feuille suivante dit « Fermer »', JSON.stringify(garde));
      await page.waitForTimeout(500);
      await ctx.addInitScript(Horloge.scriptNavigateur(6 * 3600000));
      await aller('/en-cours', '#vue-seance');
      await jusqua(() => document.querySelectorAll('#vue-seance .serie.fait').length > 0);
      const barre = await page.evaluate(() => document.querySelector('#bandeau-seance .bandeau-ch').textContent);
      verifier(!/ h/.test(barre), '⚠️ six heures après, la barre ne compte pas la pause', barre);
      verifier(await faireUneSerie(), 'la série du soir');
      v = await terminer();
      await photo('F2');
      verifier(!/ h/.test(v.tuiles[0]), '⚠️ la durée non plus', JSON.stringify(v));
      await page.locator('#feuille-seance button', { hasText: /^Enregistrer la/ }).click();
      await jusqua(() => { const t = document.getElementById('toast-recap'); return !!t && !t.hidden && !!t.textContent.trim(); });
      const ecrite = await page.evaluate(() => window.THCache.lireTout('seances').then((l) => l.filter((x) => (x.gestes || []).some((g) => g.geste === 'pause')).map((x) => [x.statut, Math.round((Date.parse(x.fin) - Date.parse(x.debut)) / 3600000), x.gestes.filter((g) => g.geste === 'pause').map((g) => Math.round(g.s / 3600))])));
      verifier(JSON.stringify(ecrite) === '[["terminee",6,[6]]]', 'la séance porte ses vraies heures et sa pause', JSON.stringify(ecrite));
    });
  } finally { await nav.close(); await new Promise((r) => serveur.close(r)); rendre(); }
  console.log('\n' + (ko ? '❌ ' + ko + ' échec(s) sur ' : '✅ ') + total + ' vérifications');
  process.exit(ko ? 1 : 0);
})();
