#!/usr/bin/env node
// tests/banc/inscription-ecran.js — L'INSCRIPTION EN TROIS BLOCS À L'ÉCRAN (25/12/2026, specs/deltas/2026-12-25-inscription-en-blocs.md) : la vraie app, un compte neuf.
//
//   A  un débutant, de la première question à l'aperçu de son programme ; le clavier ouvert, « Continuer » reste visible ;
//   B  l'app fermée au milieu, puis sans réseau : elle reprend à la question en cours, rien n'est perdu ;
//   C  « Juste un carnet » ;
//   D  « Passer cette partie », la carte de l'accueil, « Construire », retour, « Plus tard », « Annuler » ;
//   E  Calisthénie, « L'affiner d'abord » ;
//   F  un compte d'avant (sans marque) : rien ne s'ouvre ;
//   H  deux touchers de suite : le second ne passe pas l'écran qui arrive ;
//   I  le coach allumé pendant une séance : la question vient après elle, le récap lu ;
//   G  le retour du téléphone : jamais dehors, jamais une réponse perdue.
//
//   node tests/banc/inscription-ecran.js          CAPTURES=<dossier> · SEULEMENT=AD · LARGEUR=360
'use strict';
const path = require('path');
const fs = require('fs');
const R = path.join(__dirname, '../..');
const { chromium } = require(path.join(R, 'node_modules/playwright-core'));
const Garde = require(path.join(R, 'tests/banc/garde-reseau.js'));
const { creer } = require(path.join(R, 'v2-atelier/banc/serveur-pages.js'));
const Verrou = require(path.join(R, 'tests/banc/verrou.js'));
const Horloge = require(path.join(R, 'tests/banc/horloge.js'));
const { U, fauxSupabase, fiche } = require(path.join(R, 'tests/banc/cibles-44-48.js'));
const { choisirReglage } = require(path.join(R, 'tests/banc/profil-gestes.js'));
const CHROME = process.env.CHROME_BIN || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const CAPTURES = process.env.CAPTURES || null, SEULEMENT = process.env.SEULEMENT || null, LARGEUR = Number(process.env.LARGEUR || 380), LENTEUR = Number(process.env.LENTEUR || 0);
if (CAPTURES) fs.mkdirSync(CAPTURES, { recursive: true });
let ko = 0, total = 0;
// Le catalogue des programmes de référence : assez d'exercices pour un vrai programme.
const { catalogue: reference } = require(path.join(R, 'tests/unit/helpers-programmes-de-reference.js'));
const noms = JSON.parse(fs.readFileSync(path.join(R, 'tests/unit/fixtures/catalogue-fiches-2026-12-11.json'), 'utf8'));
const NOMS = new Map((Array.isArray(noms) ? noms : Object.values(noms)).filter(Boolean).map((x) => [x.slug, x.nom]));
const CATALOGUE = Object.entries(reference()).map(([slug, f]) => {
  const x = fiche(slug, NOMS.get(slug) || slug.replace(/_/g, ' '), f.equipement, f.muscles_primaires, { muscles_secondaires: f.muscles_secondaires });
  if (f.mouvement) x.mouvement = f.mouvement;
  return x;
});
const NEUF = { questionnaire_fait_le: null, sexe: 'non_precise', date_naissance: null, anciennete: null, objectif: null, intention: 'progresser', cartes_semaine: { inscription: { ou: 'essentiel' } } };

(async () => {
  const rendre = await Verrou.prendre('inscription');
  const serveur = creer({ racine: path.join(R, 'v2') });
  const port = await Verrou.ecouter(serveur);
  const nav = await Garde.lancer(chromium, { executablePath: CHROME, args: ['--no-sandbox'] });
  const base = 'http://127.0.0.1:' + port;
  const attente = [];
  const scenario = (nom, jouer, profil) => { attente.push(() => unScenario(nom, jouer, profil)); };
  const unScenario = async (nom, jouer, profil) => {
    if (SEULEMENT && SEULEMENT.indexOf(nom.charAt(0)) < 0) return;
    const errs = [], lignes = [];
    const verifier = (c, m, d) => { total++; lignes.push((c ? '   ✅ ' : '   ❌ ') + m + (c || d === undefined ? '' : '  → ' + JSON.stringify(d))); if (!c) ko++; };
    const ctx = await nav.newContext({ viewport: { width: LARGEUR, height: 780 }, deviceScaleFactor: 2, hasTouch: true, serviceWorkers: 'block', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
    try {
      if (Horloge.DECALAGE) await ctx.addInitScript(Horloge.scriptNavigateur(Horloge.DECALAGE));
      await ctx.addInitScript((u) => {
        const J = JSON.stringify({ access_token: 'faux', refresh_token: 'faux', expires_at: 4102444800, token_type: 'bearer', user: { id: u, email: 'inscription@test' } });
        localStorage.setItem('th-v2-auth', J);
        const vr = Storage.prototype.removeItem; Storage.prototype.removeItem = function (c) { if (c === 'th-v2-auth') return; return vr.call(this, c); };
        const vs = Storage.prototype.setItem; Storage.prototype.setItem = function (c, v) { return vs.call(this, c, c === 'th-v2-auth' ? J : v); };
      }, U);
      const b = { verifier, reseau: true, ecrits: {}, n: 0 };
      const faux = fauxSupabase({ seances: 0, profilTenu: true, sansRoutine: true, catalogue: CATALOGUE, profil: profil || NEUF });
      await ctx.route(/supabase\.co/, (route) => {
        if (!b.reseau) return route.abort('internetdisconnected');
        const q = route.request();
        if (/\/profiles\b/.test(q.url()) && (q.method() === 'PATCH' || q.method() === 'POST')) { const l = q.postDataJSON(); Object.assign(b.ecrits, Array.isArray(l) ? l[0] : l); }
        return faux(route);
      });
      const page = b.page = await ctx.newPage();
      page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
      b.etat = () => page.evaluate(() => {
        const v = document.querySelector('#vue-questionnaire'), c = v && !v.hidden ? v.querySelector('.q-corps') : null, bt = v && v.querySelector('.q-continuer');
        const r = bt && bt.getBoundingClientRect();
        return { vue: Array.from(document.querySelectorAll('main > section')).filter((s) => !s.hidden).map((s) => s.id).join(), ecran: c ? c.dataset.ecran : null,
          titre: c ? (v.querySelector('.q-titre') || {}).textContent : null, bouton: c && bt ? bt.textContent : null, actif: !!c && !!bt && !bt.disabled,
          visible: !!r && r.top >= 0 && r.bottom <= innerHeight + 0.5, tient: document.documentElement.scrollWidth <= innerWidth, haut: scrollY,
          gestes: c ? Array.from(v.querySelectorAll('[data-geste]')).map((x) => x.dataset.geste) : [], petits: c ? Array.from(v.querySelectorAll('button, input')).filter((x) => x.offsetParent && x.getBoundingClientRect().height < 40).map((x) => x.textContent || x.id) : [] };
      });
      b.attendre = async (f, quoi) => { for (let k = 0; k < 150; k++) { const e = await b.etat(); if (f(e)) return e; await page.waitForTimeout(100); } const e = await b.etat(); verifier(false, 'attente : ' + quoi, e); return e; };
      // Ce qui doit ARRIVER s'attend sur son état, jamais sur un délai (15 s au plus ; le contrôle qui suit dit ce qui manque) : 25/12/2026, une machine
      // chargée a mis 2 s à envoyer ce que le banc lisait après 1,5 s. Un délai fixe ne reste que devant ce qui ne doit PAS arriver.
      b.des = async (f) => { for (let k = 0; k < 150; k++) { if (await f()) return; await page.waitForTimeout(100); } };
      b.ecran = (id) => b.attendre((e) => e.ecran === id, 'écran « ' + id + ' »');
      b.ouvrir = async () => { await page.goto(base + '/', { waitUntil: 'load' }); };
      b.choix = (cle) => page.locator('#questionnaire-corps [data-cle="' + cle + '"]').first().click();
      b.continuer = () => page.click('#questionnaire-corps .q-continuer');
      b.geste = (g) => page.click('#questionnaire-corps [data-geste="' + g + '"]');
      b.date = async (j, m, a) => { const c = page.locator('#questionnaire-corps .q-date input'); await c.nth(0).fill(j); await c.nth(1).fill(m); await c.nth(2).fill(a); };
      b.photo = async (n) => { if (CAPTURES) { await page.waitForTimeout(250); await page.screenshot({ path: path.join(CAPTURES, nom.charAt(0) + '-' + n + '.png') }); } };
      // Ce que tout écran de l'inscription doit tenir : rien ne déborde, le gros bouton se voit sans défiler.
      b.tient = async (id) => { const e = await b.ecran(id); await b.photo(id); verifier(e.tient && e.visible && e.haut === 0, '« ' + e.titre + ' » : ouvert en haut, rien ne déborde, « ' + e.bouton + ' » se voit sans défiler', e); if (e.petits.length) verifier(false, id + ' : des cibles trop petites', e.petits); return e; };
      b.essentiel = async (but, depuis) => { await b.ecran('but'); await b.choix(but); await b.continuer(); await b.ecran('toi'); await b.choix('femme'); await b.date('12', '5', '1990'); await b.continuer(); await b.ecran('anciennete'); await b.choix(depuis); await b.continuer(); };
      b.carte = async (texte) => { await page.waitForFunction((t) => { const n = document.getElementById('coach-accueil'); return !!n && !n.hidden && n.innerText.indexOf(t) >= 0; }, texte, { timeout: 15000 }).catch(() => {});
        return page.evaluate(() => { const n = document.getElementById('coach-accueil'); return n && !n.hidden ? n.innerText.replace(/\s+/g, ' ').trim() : null; }); };
      await b.ouvrir();
      await jouer(b, page);
      verifier(!errs.length, 'aucune erreur de page', errs);
    } catch (e) { verifier(false, 'le scénario va au bout', String(e).slice(0, 500)); }
    await ctx.close();
    console.log('\n══ ' + nom + ' ══\n' + lignes.join('\n'));
  };

  scenario('A. Un débutant, de la première question à son programme', async (b, page) => {
    const verifier = b.verifier;
    let e = await b.tient('but');
    verifier(!e.actif && e.gestes.join() === 'carnet', '« Continuer » éteint, « Juste un carnet » dessous', e);
    await b.choix('muscle'); await b.photo('but-choisi'); await b.continuer();
    await b.tient('toi');
    await b.choix('homme');
    await page.setViewportSize({ width: LARGEUR, height: 420 });                       // le clavier ouvert
    await page.locator('#questionnaire-corps .q-date input').nth(0).tap();
    await b.date('31', '2', '1998');
    await b.photo('toi-clavier');
    e = await b.etat();
    const phrase = await page.evaluate(() => { const n = document.querySelector('#questionnaire-corps .q-err'), r = n.getBoundingClientRect(), b = document.querySelector('#questionnaire-corps .q-bas').getBoundingClientRect();
      return { texte: n.textContent, vue: r.top >= 0 && r.bottom <= b.top + 1 }; });
    verifier(!e.actif && e.visible && !!phrase.texte && phrase.vue, 'le 31 février est refusé, la phrase et le bouton se voient au-dessus du clavier', { e, phrase });
    await b.date('3', '7', '1998');
    verifier((await b.etat()).actif, 'une vraie date allume « Continuer » sans fermer le clavier');
    await page.setViewportSize({ width: LARGEUR, height: 780 });
    await b.continuer();
    await b.tient('anciennete'); await b.choix('commence'); await b.continuer();
    e = await b.tient('salle');
    verifier(e.gestes.join() === 'passer', '« Passer cette partie » n’arrive qu’au programme', e.gestes);
    await b.choix('salle_complete'); await b.continuer();
    await b.tient('temps'); await b.choix('3'); await b.choix('60'); await b.photo('temps-choisi'); await b.continuer();
    e = await b.tient('pret');
    await b.continuer();
    const apercu = await page.waitForFunction(() => { const f = document.getElementById('feuille-seance'); return !!f && !f.hidden && /Créer|programme/i.test(f.innerText) ? f.innerText.replace(/\s+/g, ' ').slice(0, 1500) : false; }, null, { timeout: 15000 }).then((h) => h.jsonValue()).catch(() => null);
    await b.photo('apercu');
    verifier(!!apercu && (apercu.match(/\d × \d/g) || []).length >= 9, 'l’aperçu du programme s’ouvre, trois séances remplies', apercu);
    const w = b.ecrits;
    const tout = () => w.objectif === 'muscle' && w.sexe === 'homme' && w.date_naissance === '1998-07-03' && w.historique_declare === 'debutant' && w.materiel === 'salle_complete' &&
      w.seances_par_semaine === 3 && w.duree_seance_min === 60 && w.temps_reponse === 'max' && w.programme_choix === 'construis';
    await b.des(tout);
    verifier(tout(), 'tout est en base', w);
  });

  scenario('B. Fermée au milieu, puis sans réseau', async (b, page) => {
    const verifier = b.verifier;
    await b.ecran('but'); await b.choix('force'); await b.continuer(); await b.ecran('toi');
    await page.waitForTimeout(800);
    await b.ouvrir();
    await b.ecran('toi');
    verifier(true, 'rouverte à la question en cours');
    b.reseau = false;
    await b.choix('non_precise'); await page.locator('#questionnaire-corps button', { hasText: 'Ne pas la donner' }).click(); await b.continuer(); await b.ecran('anciennete');
    await page.waitForTimeout(800);
    await b.ouvrir();
    await b.ecran('anciennete');
    verifier(true, 'sans réseau : les refus sont des réponses, elle reprend après');
    b.reseau = true;
    await b.ouvrir(); await b.ecran('anciennete');
    const parti = () => !!b.ecrits.cartes_semaine && !!b.ecrits.cartes_semaine['question:sexe'];
    await b.des(parti);
    verifier(parti(), 'le réseau revient : c’est parti', b.ecrits);
  });

  scenario('C. Juste un carnet', async (b) => {
    const verifier = b.verifier;
    await b.ecran('but'); await b.geste('carnet');
    await b.ecran('toi'); await b.choix('femme'); await b.date('1', '1', '1985');
    const e = await b.etat(); await b.photo('toi');
    verifier(e.bouton === 'Commencer' && e.actif, 'le deuxième écran est le dernier', e);
    // 27/12/2026 — la case « Importer mes séances de Hevy ou Strong » : « Continuer » ouvre l'import, « Continuer sans importer » finit sur l'accueil.
    const importer = b.page.locator('#questionnaire-corps button', { hasText: 'Importer mes séances de Hevy ou Strong' });
    await importer.click();
    verifier((await b.etat()).bouton === 'Continuer', 'la case cochée : « Continuer »', await b.etat());
    await b.photo('toi-import');
    await b.continuer();
    await b.attendre((x) => x.vue === 'vue-import', 'l’import');
    await b.page.locator('#import-hevy button', { hasText: 'Continuer sans importer' }).click();
    await b.attendre((x) => x.vue === 'vue-liste', 'l’accueil');
    // Avant la première séance : la ligne d'import, sauf si la carte du film (du 26 au 31 décembre) le propose déjà. Jamais les deux, jamais aucune.
    const deux = () => b.page.evaluate(() => ({ ligne: document.querySelectorAll('#liste-seances .ligne-import').length, film: /Ton film arrive/.test(document.querySelector('#coach-accueil').textContent) }));
    await b.des(async () => { const x = await deux(); return !!x.ligne !== x.film; });
    const d = await deux();
    verifier(!!d.ligne !== d.film, 'une seule invitation à importer sur l’accueil', d);
    const ecrit = () => b.ecrits.intention === 'entretien' && ((b.ecrits.cartes_semaine || {}).inscription || {}).ou === 'carnet';
    await b.des(ecrit); await b.photo('accueil');
    verifier(ecrit(), 'écrit', b.ecrits);
    await b.ouvrir(); await b.page.waitForTimeout(3000);
    verifier((await b.etat()).vue === 'vue-liste', 'rouverte : l’accueil, plus rien à répondre');
  });

  scenario('I. Le coach allumé pendant une séance', async (b, page) => {
    const verifier = b.verifier;
    await b.attendre((x) => x.vue === 'vue-liste', 'accueil');
    await page.locator('#vue-liste button', { hasText: /^séance libre$/i }).first().click();
    await page.locator('#catalogue input').first().fill('squat');
    await page.locator('#catalogue').getByText(/squat \(barre\)/i).last().click(); await page.waitForTimeout(500);
    if (await page.locator('#catalogue').isVisible()) await page.locator('#catalogue .fermer').first().click().catch(() => {});
    const l = page.locator('#vue-seance .ligne-serie').filter({ has: page.locator('.ok-serie:not(.cochee)') }).first(), ch = l.locator('input:visible');
    for (let k = 0; k < Math.min(2, await ch.count()); k++) await ch.nth(k).fill(k ? '8' : '40');
    await l.locator('.ok-serie').click(); await page.waitForTimeout(1200);
    await page.goto(base + '/profil', { waitUntil: 'load' });
    await choisirReglage(page, 'Le coach', 'progresser'); await page.waitForTimeout(1000);
    await page.goto(base + '/en-cours', { waitUntil: 'load' }); await b.attendre((x) => x.vue === 'vue-seance', 'la séance reprise');
    verifier((await b.etat()).vue === 'vue-seance', 'jamais par-dessus la séance');
    await page.locator('#btn-terminer-bas, #vue-seance button:has-text("Terminer")').first().click();
    const en = page.locator('button', { hasText: 'Enregistrer la séance' }).first();
    const toast = page.locator('#toast-recap');
    await en.click(); await b.des(() => toast.isVisible()); await page.waitForTimeout(1000);
    const e = await b.etat();
    verifier(e.vue === 'vue-liste' && await toast.isVisible() && /Voir le récap/.test(await toast.innerText()), '« Voir le récap » reste à lire, la question attend', e);
    await toast.locator('button').first().click(); await b.attendre((x) => x.vue === 'vue-recap', 'le récap');
    await page.waitForTimeout(600);
    verifier((await b.etat()).vue === 'vue-recap', 'le récap se lit en entier');
    await page.evaluate(() => { const x = Array.from(document.querySelectorAll('#vue-recap button')).find((y) => /^fermer$/i.test((y.textContent || y.getAttribute('aria-label') || '').trim())); if (x) x.click(); else history.back(); });
    verifier((await b.attendre((x) => !!x.ecran, 'la question')).ecran === 'but', 'le récap refermé, l’essentiel se demande');
  }, Object.assign({}, NEUF, { sexe: 'homme', date_naissance: '1990-01-01', intention: 'entretien', cartes_semaine: { inscription: { ou: 'carnet' } } }));

  scenario('H. Deux touchers de suite sur « Continuer »', async (b, page) => {
    const verifier = b.verifier;
    // Le vrai doigt, au même endroit, deux fois : le second arrive quand l'écran suivant est posé.
    // LES TROIS TOUCHERS PARTENT À L'HEURE, 0, 120 et 240 ms (25/12/2026), sans attendre que la page ait traité celui d'avant : un doigt n'attend pas le téléphone. Attendu,
    // l'écart s'allongeait sur une machine chargée (jusqu'à 600 ms) : ce n'était plus un double toucher, et la garde de 400 ms avait raison de le laisser passer.
    const doigt = await page.context().newCDPSession(page);
    const deuxFois = async (ou) => {
      const r = await page.locator(ou).boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2;
      const toucher = (yy) => Promise.all([doigt.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: yy }] }), doigt.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })]);
      await Promise.all([[0, y], [120, y], [240, y + 60]].map(([dans, yy]) => new Promise((fini, rate) => setTimeout(() => toucher(yy).then(fini, rate), dans))));
    };
    if (LENTEUR) await doigt.send('Emulation.setCPUThrottlingRate', { rate: LENTEUR });   // `LENTEUR=20` : rejouer sur une machine chargée
    await b.ecran('but'); await b.choix('muscle'); await b.continuer(); await b.ecran('toi'); await b.choix('femme'); await b.date('12', '5', '1990'); await b.continuer();
    await b.ecran('anciennete'); await b.choix('commence'); await page.waitForTimeout(450);
    await deuxFois('#questionnaire-corps .q-continuer'); await b.attendre((x) => x.ecran !== 'anciennete', 'l’écran d’après'); await page.waitForTimeout(500);
    let e = await b.etat();
    verifier(e.ecran === 'salle', '« Passer cette partie » n’a pas pris le second toucher', e);
    await b.choix('salle_complete'); await b.continuer(); await b.ecran('temps'); await b.choix(3); await b.choix(60); await page.waitForTimeout(450);
    await deuxFois('#questionnaire-corps .q-continuer'); await b.attendre((x) => x.ecran !== 'temps', 'l’écran d’après'); await page.waitForTimeout(500);
    e = await b.etat();
    verifier(e.ecran === 'pret', '« Ton programme est prêt » reste à l’écran', e);
  });

  scenario('D. Passer le programme, puis y revenir', async (b, page) => {
    const verifier = b.verifier;
    await b.essentiel('muscle', '1_a_3_ans'); await b.ecran('salle'); await b.geste('passer');
    await b.attendre((x) => x.vue === 'vue-liste', 'l’accueil');
    const bouton = (t) => page.locator('#coach-accueil button', { hasText: t }).first();
    let c = await b.carte('programme'); await b.photo('accueil');
    verifier(/programme/i.test(c || ''), 'la carte propose de le construire', c);
    await page.locator('#coach-accueil [data-proposition]').first().click();
    await b.ecran('salle');
    await page.goBack(); await b.attendre((x) => x.vue === 'vue-liste', 'retour à l’accueil');
    await b.carte('Plus tard'); await bouton(/^Plus tard$/).click();
    c = await b.carte('Annuler'); await b.photo('remis');
    verifier(/onglet Programme/.test(c || ''), '« Plus tard » dit où le retrouver', c);
    await bouton(/^Annuler$/).click();
    verifier(/Plus tard/.test(await b.carte('Plus tard') || ''), '« Annuler » : la carte revient');
    await bouton(/^Plus tard$/).click(); await b.carte('Annuler'); await page.waitForTimeout(800);
    await b.ouvrir(); await page.waitForTimeout(3000);
    verifier(!/programme/i.test(await b.carte('…') || ''), 'rouverte : la carte ne revient pas', await b.carte('…'));
    await page.click('.onglet[data-vue="saisie"]');
    const construire = page.locator('#vue-saisie button', { hasText: /Construi/ }).first();
    await b.des(async () => await construire.count() > 0); await b.photo('programme');
    verifier(await construire.count() > 0, 'l’onglet Programme le propose', await page.evaluate(() => document.getElementById('vue-saisie').innerText.replace(/\s+/g, ' ').slice(0, 400)));
    if (await construire.count()) { await construire.click(); await b.ecran('salle'); verifier(true, 'il pose les questions passées'); }
  });

  scenario('E. Calisthénie, puis l’affiner', async (b, page) => {
    const verifier = b.verifier;
    await b.essentiel('calisthenie', '1_a_3_ans');
    await b.ecran('salle'); await b.choix('maison_minimal');
    let s = await b.tient('salle');
    const barre = await page.evaluate(() => { const n = document.querySelector('#questionnaire-corps [data-cle="non"]'); if (!n) return null; const r = n.getBoundingClientRect(), bas = document.querySelector('#questionnaire-corps .q-bas').getBoundingClientRect(); return r.top >= 0 && r.bottom <= bas.top; });
    verifier(!s.actif && barre === true, 'hors d’une salle : la barre de traction se demande, visible sans défiler, et « Continuer » attend', { s, barre });
    await b.choix('non'); s = await b.etat(); await b.photo('salle-barre');
    verifier(s.actif, 'répondue : « Continuer » s’allume', s); await b.continuer();
    await b.tient('depart'); await b.continuer();
    await b.tient('temps'); await b.choix('3'); await b.choix('30'); await b.continuer();
    await b.ecran('pret'); await b.geste('affiner');
    const vus = [];
    for (let k = 0; k < 8; k++) { const e = await b.etat(); if (!e.ecran) break; vus.push(e.ecran); verifier(e.tient && e.visible && e.haut === 0, 'affiner, « ' + e.titre + ' »', e); await b.photo('affiner-' + e.ecran); await b.continuer(); await b.des(async () => (await b.etat()).ecran !== e.ecran); }
    verifier(vus[0] === 'priorites' && !(await b.etat()).ecran, 'les réglages, puis l’aperçu', vus);
  });

  scenario('F. Un compte d’avant : rien ne s’ouvre', async (b, page) => {
    const verifier = b.verifier;
    await b.attendre((x) => x.vue === 'vue-liste', 'l’accueil'); await page.waitForTimeout(3000);
    verifier((await b.etat()).vue === 'vue-liste', 'l’accueil, sans question', await b.etat());
  }, Object.assign({}, NEUF, { cartes_semaine: null }));

  scenario('G. Le retour du téléphone', async (b, page) => {
    const verifier = b.verifier;
    await b.ecran('but'); await page.goBack().catch(() => {}); await page.waitForTimeout(500);
    verifier((await b.etat()).ecran === 'but', 'au premier écran : elle reste', await b.etat());
    await b.choix('les_deux'); await b.continuer(); await b.ecran('toi'); await b.choix('homme');
    await page.goBack(); await b.ecran('but');
    await b.continuer(); await b.ecran('toi');
    verifier(await page.evaluate(() => !!document.querySelector('#questionnaire-corps .on[data-cle="homme"]')), 'revenue en arrière puis en avant : la réponse est toujours là');
  });

  // 30/12/2026 — qui reprend sans carnet (delta « la reprise déclarée ») : la question. Sa première séance se joue dans `essais-guides.js`.
  scenario('R. En pause depuis des mois, sans carnet', async (b, page) => {
    const verifier = b.verifier, corps = () => page.evaluate(() => document.getElementById('questionnaire-corps').innerText.replace(/\s+/g, ' '));
    await b.ecran('but'); await b.choix('muscle'); await b.continuer(); await b.ecran('toi'); await b.choix('homme'); await b.date('12', '5', '1990'); await b.continuer();
    await b.ecran('anciennete'); await b.choix('commence');
    verifier(!/en ce moment/i.test(await corps()), '« Je commence » : la question ne se pose pas');
    await b.choix('3_a_5_ans');
    let e = await b.tient('anciennete');
    verifier(/en ce moment/i.test(await corps()) && e.actif, 'à partir d’un an, elle se pose, et « Continuer » ne l’attend pas', e);
    await b.choix('non');
    verifier(/Je te ferai partir de facile, puis on montera ensemble\./.test(await corps()), '« Non » dit ce qui suit');
    e = await b.etat(); await b.photo('anciennete-non');
    verifier(e.tient && e.visible, 'rien ne déborde, « Continuer » se voit', e);
    await b.continuer(); await b.ecran('salle');
    await b.des(() => !!(b.ecrits.cartes_semaine || {}).en_ce_moment);
    verifier((b.ecrits.cartes_semaine || {}).en_ce_moment.r === 'non' && b.ecrits.cartes_semaine.inscription.ou === 'programme', 'la réponse est en base, à côté de la marque de l’inscription', b.ecrits.cartes_semaine);
    await b.choix('salle_complete'); await b.continuer(); await b.ecran('temps'); await b.choix('3'); await b.choix('60'); await b.continuer(); await b.ecran('pret');
  });

  // Chaque scénario a son contexte et sa fausse base : trois à la fois.
  await Promise.all([0, 1, 2].map(async () => { while (attente.length) await attente.shift()(); }));
  await nav.close(); serveur.close(); rendre();
  console.log('\n' + (ko ? '❌ ' + ko + ' en échec sur ' + total : '✅ tout passe (' + total + ' contrôles)'));
  process.exit(ko ? 1 : 0);
})();
