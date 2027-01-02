#!/usr/bin/env node
// tests/banc/seance-proposee.js — 25/12/2026 : « LE COACH TE PROPOSE UNE SÉANCE » (specs/deltas/2026-12-25-seance-proposee.md), joué dans la vraie app (`v2/`), navigateur réel,
// faux Supabase en mémoire, vrai créateur de programme sur l'extrait du vrai catalogue : à côté d'un programme de Force, sans programme en 30 min, et sur un compte neuf.
//
//   node tests/banc/seance-proposee.js
//   CAPTURES=<dossier> node tests/banc/seance-proposee.js      # + une capture par écran
'use strict';
const path = require('path');
const fs = require('fs');
const R = path.join(__dirname, '../..');
const { chromium } = require(path.join(R, 'node_modules/playwright-core'));
const Garde = require('./garde-reseau.js');
const { FINI } = require('./premier-chargement.js');
const Verrou = require('./verrou.js');
const Horloge = require('./horloge.js');
const { creer } = require(path.join(R, 'v2-atelier/banc/serveur-pages.js'));
const { U, fauxSupabase, calme } = require('./cibles-44-48.js');
const CHROME = process.env.CHROME_BIN || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const CAPTURES = process.env.CAPTURES || null;
if (CAPTURES) fs.mkdirSync(CAPTURES, { recursive: true });
const VRAI = JSON.parse(fs.readFileSync(path.join(R, 'tests/unit/fixtures/catalogue-reel-extrait.json'), 'utf8')).map((e) => Object.assign({ proprietaire: null, actif: true }, e));

// L'accueil montre une carte à la fois, et un bilan à annoncer passe devant « Tu veux en faire un programme ? » : du 1er au 10 janvier, le décor a une séance en décembre, donc une année
// à raconter. Ce banc ne vérifie pas le bilan : la personne l'a déjà vu, celui de chaque mois aussi.
const BILANS_VUS = [0, 1].map((k) => new Date().getFullYear() - k).reduce((l, a) => l.concat(String(a), Array.from({ length: 12 }, (_, m) => a + '-' + String(m + 1).padStart(2, '0'))), []);

let ko = 0;
const sain = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();
const verifier = (c, m, d) => { console.log((c ? '   ✅ ' : '   ❌ ') + m + (c || d === undefined ? '' : '  → ' + String(d).slice(0, 600))); if (!c) ko++; };
const profil = (objectif, plus) => Object.assign({ objectif, anciennete: '3_a_5_ans', materiel: 'salle_complete', duree_seance_min: 60, intention: 'progresser' }, plus);

(async () => {
  const rendre = await Verrou.prendre();
  const serveur = creer({ racine: path.join(R, 'v2'), gzip: true });
  const base = 'http://127.0.0.1:' + await Verrou.ecouter(serveur, 0);
  const nav = await Garde.lancer(chromium, { executablePath: CHROME, args: ['--no-sandbox'] });

  async function ouvrir(nom, largeur, decor) {
    console.log('\n══ ' + nom + ', ' + largeur + ' px ══');
    const ctx = await nav.newContext({ viewport: { width: largeur, height: 800 }, deviceScaleFactor: 2, serviceWorkers: 'block', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
    if (Horloge.DECALAGE) await ctx.addInitScript(Horloge.scriptNavigateur(Horloge.DECALAGE));
    await ctx.addInitScript((u) => localStorage.setItem('th-v2-auth', JSON.stringify({ access_token: 'faux', refresh_token: 'faux', expires_at: 4102444800, token_type: 'bearer',
      user: { id: u, email: 'banc@exemple.fr', aud: 'authenticated', role: 'authenticated' } })), U);
    const servir = fauxSupabase(Object.assign({ exercices: VRAI, profilTenu: true }, decor));
    // `proposees` : les séances passées viennent du coach, sans routine.
    const retoucher = (r) => (/\/sessions$/.test(r.url && new URL(r.url).pathname) && Array.isArray(r.lignes) ? r.lignes.map((l) => Object.assign(l, { routine_id: null, gestes: [{ geste: 'seance_proposee' }] })) : r.lignes);
    await ctx.route(/supabase\.co/, !(decor && decor.proposees) ? servir : (route) => servir({ request: () => route.request(), fulfill: (x) => {
      if (route.request().method() !== 'GET' || !x.body) return route.fulfill(x);
      return route.fulfill(Object.assign({}, x, { body: JSON.stringify(retoucher({ url: route.request().url(), lignes: JSON.parse(x.body) })) }));
    } }));
    const page = await ctx.newPage(), erreurs = [], gestes = [], routines = [];
    page.on('pageerror', (e) => erreurs.push(String(e).slice(0, 300)));
    page.on('console', (m) => { if (/\bI\d{1,3} — |invariant/i.test(m.text())) erreurs.push(m.text().slice(0, 300)); });
    page.on('request', (r) => { if (r.method() !== 'GET' && /\/sessions/.test(r.url())) { try { [].concat(r.postDataJSON()).forEach((l) => (l.gestes || []).forEach((g) => gestes.push(g.geste))); } catch (e) { /* sans corps */ } } });
    page.on('request', (r) => { if (r.method() !== 'GET' && /routine/.test(r.url())) routines.push(r.postData() || ''); });
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.waitForFunction(FINI, null, { timeout: 60000 });
    await page.goto(base + '/saisie', { waitUntil: 'load' });
    if (!(decor && decor.proposees)) await page.locator('button', { hasText: 'Séance libre' }).first().click({ timeout: 60000 });
    let n = 0;
    const o = {
      page, gestes, routines,
      lire: async (ecran) => {
        await calme(page);
        const e = await page.evaluate(() => {
          const f = document.querySelector('#feuille-contenu'), T = (s) => Array.from(f.querySelectorAll(s)).map((x) => x.textContent);
          return { texte: f.innerText, boutons: T('button'), lignes: T('.prop-ligne b'), choisis: T('[aria-pressed="true"],[aria-checked="true"]'), deborde: document.documentElement.scrollWidth > innerWidth,
            petits: Array.from(f.querySelectorAll('button')).filter((b) => b.getBoundingClientRect().height < 43.9).map((b) => b.textContent) };
        });
        e.texte = sain(e.texte);
        if (ecran) verifier(!e.deborde && !e.petits.length, ecran + ' : rien ne déborde, boutons de 44 px au moins', JSON.stringify([e.deborde, e.petits]));
        if (ecran && CAPTURES) await page.screenshot({ path: path.join(CAPTURES, largeur + '-' + (++n) + '-' + ecran.replace(/[^a-z0-9]+/gi, '-') + '.png') });
        return e;
      },
      toucher: async (texte) => { await page.locator('#feuille-contenu button', { hasText: texte }).first().click(); await calme(page); },
      ligne: async (i) => { await page.locator('.prop-ligne').nth(i).click(); await calme(page); },
      commencer: async () => { await o.toucher('Commencer'); await page.locator('#vue-seance .bloc-seance').first().waitFor({ timeout: 30000 }); await calme(page); },
      fermer: async () => { verifier(!erreurs.length, 'aucune erreur de page ni alerte du coach', erreurs.join(' | ')); await ctx.close(); }
    };
    return o;
  }

  try {
    let o = await ouvrir('À côté d’un programme de Force', 360, { seances: 10, profil: profil('force'),
      routine: [{ slug: 'squat_barre', series: 3, reps: 8, repos: 180 }, { slug: 'leg_curl_assis', series: 3, reps: 12, repos: 90 }] });
    let e = await o.lire();
    verifier(e.texte.indexOf('ta prochaine séance') < e.texte.indexOf('Le coach te propose une séance') && /Le coach te propose une séance/.test(e.texte), 'la prochaine séance d’abord, puis celle du coach', e.texte);
    await o.toucher('Le coach te propose une séance');
    e = await o.lire('choisir');
    verifier(/Haut du corps ?Conseillé/.test(e.texte) && !/Tout le corps/.test(e.texte), 'le haut conseillé, pas de corps entier à côté d’un programme', e.texte);
    verifier(e.choisis.some((x) => sain(x) === '30 min') && /le coach les garde pour ton programme/.test(e.texte), '30 min d’avance, et pourquoi les barres n’y sont pas', JSON.stringify(e.choisis));
    await o.toucher('Bas du corps');
    e = await o.lire();
    verifier(/ta prochaine séance, travaille aussi/.test(e.texte), 'les muscles de la prochaine séance, dits comme un fait', e.texte);
    await o.toucher('Voir la séance');
    e = await o.lire('la séance');
    const noms = e.lignes.slice();
    const barres = VRAI.filter((x) => x.equipement === 'barre' && ['squat', 'developpe_couche', 'souleve_de_terre', 'jambes_tendues'].indexOf(x.mouvement) >= 0).map((x) => x.nom || x.slug);
    verifier(noms.length >= 3 && !noms.some((x) => barres.indexOf(x) >= 0), 'trois exercices au moins, aucune barre du programme', noms.join(' | '));
    verifier(/environ (25|30|35) min/.test(e.texte), 'elle tient dans 30 min', e.texte);
    verifier(/à la place de/.test(e.texte) && /Celle-ci en plus/.test(e.texte), '« à la place » ou « en plus »', e.texte);
    await o.ligne(1);
    await o.toucher('Retirer');
    e = await o.lire('un exercice retiré');
    verifier(e.lignes.length === noms.length - 1 && e.lignes.indexOf(noms[1]) < 0, 'l’exercice retiré quitte la liste', e.lignes.join(' | '));
    await o.toucher('Remettre les exercices retirés');
    await o.ligne(1);
    await o.toucher('Changer');
    await o.page.goBack();
    e = await o.lire();
    verifier(e.lignes.join() === noms.join(), 'remis à sa place ; le retour du téléphone, depuis « Changer », rend la séance', e.lignes.join(' | '));
    // L'enregistrement refusé ne perd pas les exercices retirés : « Remettre » les rend encore.
    const refuser = (route) => (route.request().method() === 'GET' ? route.fallback() : route.abort());
    await o.ligne(1);
    await o.toucher('Retirer');
    await o.page.context().route(/supabase\.co\/.*routine/, refuser);
    await o.toucher('Garder en routine');
    e = await o.lire('garder sans réseau');
    verifier(/réseau|réessa/i.test(e.texte) && e.lignes.length === noms.length - 1, 'l’enregistrement refusé se dit, la liste reste', e.texte);
    await o.page.context().unroute(/supabase\.co\/.*routine/, refuser);
    await o.toucher('Remettre les exercices retirés');
    e = await o.lire();
    verifier(e.lignes.join() === noms.join(), 'après ce refus, les exercices retirés reviennent', e.lignes.join(' | '));
    await o.toucher('Une autre');
    e = await o.lire('une autre');
    verifier(e.lignes.length >= 3 && e.lignes.join() !== noms.join(), '« Une autre » en montre une autre', e.lignes.join(' | '));
    await o.commencer();
    const vus = await o.page.evaluate(() => Array.from(document.querySelectorAll('#vue-seance .nom-exo')).map((x) => x.textContent));
    verifier(e.lignes.every((x) => vus.some((v) => v.indexOf(x) >= 0)), 'la séance démarre avec ces exercices', vus.join(' | '));
    await o.page.waitForTimeout(500);
    verifier(o.gestes.indexOf('seance_proposee') >= 0 && o.gestes.indexOf('a_la_place') >= 0, 'elle garde d’où elle vient, et ce qu’elle remplace', o.gestes.join());
    await o.fermer();

    o = await ouvrir('Sans programme, muscle', 380, { seances: 0, profil: profil('muscle'), routine: [{ slug: 'elevation_laterale_haltere', series: 3, reps: 12, repos: 90 }] });
    // L'écran se dessine avant de construire, et « Retour » pendant ce temps-là garde la page d'avant.
    const appuyer = (t) => o.page.evaluate((x) => { const f = document.querySelector('#feuille-contenu'); Array.from(f.querySelectorAll('button')).find((b) => b.textContent.includes(x)).click(); return f.innerText; }, t);
    let tout = sain(await appuyer('Le coach te propose une séance'));
    verifier(/Le coach prépare ta séance/.test(tout) && /45 min/.test(tout) && !/Conseillé/.test(tout), 'l’écran répond tout de suite, le coach prépare', tout);
    await appuyer('Retour');
    e = await o.lire();
    verifier(/Tu choisis tes exercices/.test(e.texte), '« Retour » pendant la préparation : la page « Séance libre » reste', e.texte);
    await o.toucher('Le coach te propose une séance');
    e = await o.lire('choisir');
    verifier(/Tout le corps ?Conseillé/.test(e.texte) && /Pousser/.test(e.texte) && !/Sans squat/.test(e.texte), 'tout le corps conseillé sans historique, les cinq zones', e.texte);
    await o.toucher('Haut du corps');
    await o.toucher('30 min');
    e = await o.lire();
    verifier(e.choisis.some((x) => /^Haut du corps/.test(x)), 'changer le temps ne change pas la zone choisie', e.choisis.join());
    await o.toucher('Voir la séance');
    e = await o.lire('la séance courte');
    verifier(e.lignes.length >= 2 && /environ (25|30|35) min/.test(e.texte), 'une séance courte plutôt que rien', e.texte);
    await o.toucher('Garder en routine');   // ce faux serveur ne relit pas ce qu'on y écrit : on regarde ce qui part
    await o.lire();
    verifier(o.routines.some((x) => /Haut du corps/.test(x) && /developpe/.test(x)), '« Garder en routine » écrit la routine', o.routines.join());
    await o.toucher('Retour');
    await o.toucher('Poids du corps');
    e = await o.lire('sans matériel');
    verifier(!/Pousser/.test(e.texte) && /Tout le corps/.test(e.texte), 'au poids du corps, « Pousser » ne se propose pas', e.texte);
    await o.fermer();

    o = await ouvrir('Un compte neuf', 360, { seances: 0, profil: profil('forme', { anciennete: null, materiel: null, duree_seance_min: null }), routine: [{ slug: 'squat_barre', series: 3, reps: 8, repos: 180 }] });
    await o.toucher('Le coach te propose une séance');
    e = await o.lire('ce qui manque');
    verifier(/Il manque deux choses au coach/.test(e.texte), 'seulement ce que le profil ne sait pas', e.texte);
    await o.toucher('Moins d’un an');
    await o.toucher('Salle complète');
    await o.toucher('Continuer');
    e = await o.lire('choisir');
    verifier(/Une séance pour tout le corps/.test(e.texte) && !/Tu veux travailler quoi/.test(e.texte), 'en Forme, aucune question de zone', e.texte);
    await o.toucher('Voir la séance');
    await o.commencer();
    verifier(await o.page.locator('#vue-seance .legende-exo, #vue-seance .exo-replie').count() >= 4, 'la séance démarre (un exercice ouvert, les autres sur une ligne)');
    await o.fermer();

    o = await ouvrir('Trois séances du coach', 360, { seances: 3, proposees: true, profil: profil('muscle', { bilans_annonces: BILANS_VUS }), routine: [{ slug: 'squat_barre', series: 3, reps: 8, repos: 180 }] });
    await o.page.locator('#onglet-seances').click();
    const carte = o.page.locator('#coach-accueil');
    await carte.getByText('Tu veux en faire un programme ?').waitFor({ timeout: 20000 });
    verifier(/Tu as fait 3 séances proposées par le coach/.test(sain(await carte.innerText())), 'l’accueil propose d’en faire un programme');
    await carte.locator('button', { hasText: 'Non merci' }).click();
    await calme(o.page);
    verifier(!/Tu veux en faire un programme/.test(sain(await carte.innerText())), '« Non merci » : elle part, une seule fois');
    await o.fermer();
  } finally {
    await nav.close();
    serveur.close();
    if (rendre) rendre();
  }
  console.log(ko ? '\n❌ ' + ko + ' contrôle(s) en échec' : '\n✅ La séance proposée : tout est vert');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
