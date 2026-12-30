#!/usr/bin/env node
// tests/banc/fiche-machines.js — 25/12/2026 : LA FICHE DES MACHINES (specs/deltas/2026-12-25-fiche-des-machines.md), jouée dans la vraie app (`v2/`), navigateur réel, faux
// Supabase en mémoire : la première séance d'un débutant, du choix de la presse au réglage noté. Téléphones de 360 et de 390 px ; puis un confirmé.
//
//   node tests/banc/fiche-machines.js
//   CAPTURES=<dossier> node tests/banc/fiche-machines.js      # + une capture par écran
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
const FauxRoutines = require('./faux-routines.js');
const { U, fauxSupabase, fiche, calme } = require('./cibles-44-48.js');
const CHROME = process.env.CHROME_BIN || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const CAPTURES = process.env.CAPTURES || null;
if (CAPTURES) fs.mkdirSync(CAPTURES, { recursive: true });

let ko = 0;
const sain = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();
const verifier = (c, m, d) => { console.log((c ? '   ✅ ' : '   ❌ ') + m + (c || d === undefined ? '' : '  → ' + d)); if (!c) ko++; };
const DIT = 'Assieds-toi.\nPousse.\nReviens.';
const CAT = [
  fiche('presse_a_cuisses', 'Presse à Cuisses (Machine)', 'machine', ['quadriceps'], { mouvement: 'squat', description: DIT }),
  fiche('chest_press_machine', 'Chest Press (Machine)', 'machine', ['pectoraux'], { mouvement: 'poussee_horizontale', description: DIT }),
  fiche('souleve_de_terre_roumain_haltere', 'Soulevé de Terre Roumain (Haltère)', 'haltere', ['ischios'], { mouvement: 'charniere', description: DIT }),
  fiche('presse_a_cuisses_horizontal', 'Presse à Cuisses Horizontale (Machine)', 'machine', ['quadriceps'], { mouvement: 'squat', description: DIT }),
  fiche('presse_cuisses_verticale_machine', 'Presse à Cuisses Verticale (Machine)', 'machine', ['quadriceps'], { mouvement: 'squat', description: DIT }),
  fiche('squat_goblet_haltere', 'Squat Goblet (Haltère)', 'haltere', ['quadriceps'], { mouvement: 'squat', description: DIT })
];
const DECOR = (profil) => ({ seances: 0, profilTenu: true, catalogue: CAT, routine: CAT.slice(0, 3).map((x) => ({ slug: x.slug, series: 2, reps: 10, repos: 90 })),
  profil: Object.assign({ anciennete: 'moins_1_an', historique_declare: 'debutant', seances_par_semaine: 2, date_naissance: '1995-05-12', objectif: 'forme', materiel: 'salle_complete', programme_construit_dossier: 'Mon programme' }, profil) });

// La séance d'après d'un programme de deux : la presse y revient (« fin »), ou rien (« finneuf »).
const secondeSeance = (r, qui) => {
  const cle = r.routine_exercises ? 'routine_exercises' : 'exercices', b = JSON.parse(JSON.stringify(r)), id = (n) => 'fb000000-0000-4000-8000-00000000000' + n;
  b[cle] = b[cle].slice(0, 2).map((x, i) => Object.assign(x, { id: id(i + 1), routine_id: id(9), note: null }));
  b[cle][1].exercise_slug = 'squat_goblet_haltere';
  if (qui === 'finneuf') b[cle][0].exercise_slug = 'presse_cuisses_verticale_machine';
  return Object.assign(b, { id: id(9), nom: 'Corps entier B', rang: Number(r.rang || 0) + 1 });
};

(async () => {
  const rendre = await Verrou.prendre();
  const serveur = creer({ racine: path.join(R, 'v2'), gzip: true });
  const base = 'http://127.0.0.1:' + await Verrou.ecouter(serveur, 0);
  const nav = await Garde.lancer(chromium, { executablePath: CHROME, args: ['--no-sandbox'] });

  async function ouvrir(qui, largeur, profil, accueil) {
    const ctx = await nav.newContext({ viewport: { width: largeur, height: 800 }, deviceScaleFactor: 2, serviceWorkers: 'block', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
    if (Horloge.DECALAGE) await ctx.addInitScript(Horloge.scriptNavigateur(Horloge.DECALAGE));
    await ctx.addInitScript((u) => localStorage.setItem('th-v2-auth', JSON.stringify({ access_token: 'faux', refresh_token: 'faux', expires_at: 4102444800, token_type: 'bearer', user: { id: u, email: 'fiches@test' } })), U);
    // Les routines s'écrivent par les fonctions de la vraie base, en papier (`faux-routines.js`) : on lit ce qu'elle garde.
    const servir = fauxSupabase(DECOR(profil)), routines = [];
    await ctx.route(/supabase\.co/, async (route) => {
      const url = new URL(route.request().url()), f = url.pathname.split('/').pop();
      if (FauxRoutines.FONCTIONS.indexOf(f) < 0) {
        if (f === 'routines' && route.request().method() === 'GET' && routines.length) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(routines) });
        if (f === 'routines' && route.request().method() === 'GET') {
          await servir({ request: () => route.request(), fulfill: (r) => { const l = JSON.parse(r.body); (l[0].routine_exercises || l[0].exercices)[0].note = 'Ma presse, au fond'; l[0].dossier = 'Mon programme'; if (qui.indexOf('fin') === 0) l.push(secondeSeance(l[0], qui)); l.forEach((x) => routines.push(x)); return route.fulfill(Object.assign({}, r, { body: JSON.stringify(l) })); } });
          return;
        }
        return servir(route);
      }
      const r = FauxRoutines.appeler(f, route.request().postDataJSON(), routines, { moi: U, slugs: CAT.map((x) => x.slug) });
      FauxRoutines.poserSurPlace(routines, r.liste);
      return route.fulfill({ status: r.statut, contentType: 'application/json', body: JSON.stringify(r.corps) });
    });
    const page = await ctx.newPage(), erreurs = [], images = [];
    page.on('pageerror', (e) => erreurs.push(String(e).slice(0, 300)));
    page.on('console', (m) => { if (/\bI\d{1,3} — |invariant|non écrit/i.test(m.text())) erreurs.push(m.text().slice(0, 300)); });
    page.on('request', (r) => { const u = /widget\/(.+)\.webp/.exec(r.url()); if (u) images.push(u[1]); });
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.waitForFunction(FINI, null, { timeout: 60000 });
    if (accueil) await accueil(page, '[' + qui + ' ' + largeur + '] ');
    await page.goto(base + '/saisie', { waitUntil: 'load' });
    await page.locator('button.demarrer').first().click({ timeout: 60000 });
    await page.locator('#vue-seance .ligne-serie').first().waitFor({ timeout: 30000 });
    await calme(page);
    let n = 0;
    const nom = '[' + qui + ' ' + largeur + '] ';
    const o = {
      page, images, routines, nom,
      fiches: () => page.evaluate(() => Array.from(document.querySelectorAll('#vue-seance .legende-exo')).map((e) => {
        const f = e.querySelector('.fiche-machine');
        return { slug: e.getAttribute('data-exo'), etat: f ? /fiche-etat-(modele|ouverte|noter|reglage|lien)\b/.exec(f.className)[1] : null, texte: f ? f.textContent : '' };
      })),
      etats: async () => (await o.fiches()).map((f) => f.slug + ':' + f.etat).join(' '),
      ecran: async (quoi) => {
        await calme(page);
        const e = await page.evaluate(() => {
          const v = Array.from(document.querySelectorAll('#feuille-seance:not([hidden]), #vue-seance')).filter((x) => x.offsetParent !== null || x.getClientRects().length)[0];
          return { deborde: document.documentElement.scrollWidth > innerWidth,
            petits: Array.from(v.querySelectorAll('.fiche-machine button, .fiche-corps button')).filter((b) => b.getBoundingClientRect().height < 44).map((b) => b.textContent),
            ligne: (() => { const l = document.querySelector('#vue-seance .ligne-serie'); return Math.round(l.getBoundingClientRect().bottom); })() };
        });
        verifier(!e.deborde && !e.petits.length, nom + quoi + ' : rien ne déborde, boutons de 44 px au moins', JSON.stringify(e));
        if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, qui + '-' + largeur + '-' + (++n) + '-' + quoi.replace(/[^a-z0-9]+/gi, '-') + '.png') });
        return e;
      },
      // 27/12/2026 — le premier essai d'un débutant attend sa charge : « Je ne sais pas : X kg » la pose, puis ✓ valide.
      valider: async () => {
        const passer = page.locator('#vue-seance .habituelle-passer');
        if (await passer.count()) { await passer.first().click(); await calme(page); }
        await page.locator('#vue-seance .ligne-serie .ok-serie:not(.cochee)').first().click(); await calme(page);
        // 27/12/2026 — « Un exercice à la fois » : l'exercice suivant attend la réponse à « Il t'en restait combien ? ».
        const sansReponse = page.locator('#repos button:visible', { hasText: 'Sans réponse' });
        if (await sansReponse.count()) { await sansReponse.first().click(); await calme(page); }
      },
      fermer: async () => { verifier(!erreurs.length, nom + 'aucune erreur de page ni alerte du coach', erreurs.join(' | ')); await ctx.close(); }
    };
    return o;
  }

  // « Ta première séance, comment ça se passe » (delta 2026-12-25-ta-premiere-seance.md) : sous « Démarrer », pour un débutant en salle sans aucune séance. `attendu` faux : aucun lien.
  const premiere = (attendu) => async (page, nom) => {
    await page.locator('#prochaine-seance .prochaine-go').waitFor({ timeout: 30000 });
    await calme(page);
    const lien = page.locator('.prochaine-premiere');
    verifier(await lien.count() === (attendu ? 1 : 0), nom + (attendu ? 'le lien de la première séance est sous « Démarrer »' : 'aucun lien de première séance'), await lien.count());
    if (!attendu) return;
    const vue = await page.evaluate(() => ({ go: document.querySelector('.prochaine-go').getBoundingClientRect().bottom, lien: document.querySelector('.prochaine-premiere').getBoundingClientRect().toJSON(), h: innerHeight, large: document.documentElement.scrollWidth > innerWidth }));
    verifier(vue.go <= vue.h && vue.lien.top >= vue.go && vue.lien.height >= 44 && !vue.large, nom + '« Démarrer » reste visible, le lien dessous, 44 px, rien ne déborde', JSON.stringify(vue));
    if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, 'accueil-' + innerNom(nom) + '.png') });
    await lien.click();
    await page.locator('#feuille-contenu .premiere-exo').first().waitFor({ timeout: 5000 });
    await page.waitForFunction(() => Array.from(document.querySelectorAll('.premiere-exo img')).every((i) => i.complete && i.naturalWidth), null, { timeout: 10000 });
    const t = sain(await page.locator('#feuille-contenu').textContent());
    verifier(/Ma première séance.*sans compter le vestiaire.*Dans ton sac.*En arrivant.*Mes exercices.*Presse à Cuisses.*tu pousses un plateau.*ce que tu as fait est gardé/.test(t), nom + 'la feuille dit le sac, l’arrivée et chaque exercice, dans l’ordre', t);
    if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, 'premiere-' + innerNom(nom) + '.png') });
    verifier(await page.evaluate(() => { const f = document.querySelector('#feuille-contenu'); return f.scrollWidth <= f.clientWidth && Array.from(document.querySelectorAll('#feuille-seance button')).filter((b) => b.textContent.trim() === 'Fermer').length === 1; }), nom + 'la feuille ne déborde pas, un seul « Fermer »');
    await page.locator('#feuille-seance button', { hasText: 'Fermer' }).click();
    await calme(page);
  };
  const innerNom = (nom) => nom.replace(/[^a-z0-9]+/gi, '');

  try {
    const LARGEURS = (process.env.LARGEUR || '390,360').split(',').map(Number);
    for (const largeur of LARGEURS) {
      const o = await ouvrir('debutant', largeur, {}, premiere(true)), page = o.page;
      verifier(await o.etats() === 'presse_a_cuisses:modele' && await page.locator('#vue-seance .exo-replie').count() === 2, o.nom + 'la presse demande son modèle, les autres attendent, sur une ligne', await o.etats());
      await page.waitForFunction(() => document.querySelectorAll('.fiche-vignette').length === 3 && Array.from(document.querySelectorAll('.fiche-vignette')).every((i) => i.complete && i.naturalWidth));
      for (let i = 0; i < 40 && o.images.indexOf('chest_press_machine') < 0; i++) await page.waitForTimeout(100);
      verifier(o.images.indexOf('chest_press_machine') >= 0, o.nom + 'l’image de la machine d’après est déjà demandée', o.images.join(' '));
      await o.ecran('Quel modèle');
      await page.locator('.fiche-choix', { hasText: 'Assise' }).click();
      await page.locator('[data-fiche="presse_a_cuisses_horizontal"].fiche-etat-ouverte').waitFor({ timeout: 10000 });
      const f = (await o.fiches())[0];
      verifier(/Règle-la.*Mets la charge.*Installe-toi/.test(sain(f.texte)), o.nom + 'la fiche s’ouvre, dans l’ordre', f.texte);
      const e = await o.ecran('Presse assise');
      verifier(e.ligne <= 800, o.nom + 'la première série se voit sans défiler', e.ligne);
      const lignes = () => (o.routines[0].routine_exercises || o.routines[0].exercices || []).slice().sort((a, b) => a.rang - b.rang).map((l) => l.exercise_slug).join(' ');
      for (let i = 0; i < 50 && !/horizontal/.test(lignes()); i++) await page.waitForTimeout(100);
      verifier(lignes() === 'presse_a_cuisses_horizontal chest_press_machine souleve_de_terre_roumain_haltere', o.nom + 'la routine en base porte le modèle choisi, à la même place', lignes());
      verifier(await page.locator('#vue-seance .ligne-serie input').nth(3).getAttribute('placeholder') === '10', o.nom + 'les reps de la routine restent (10)');
      await page.locator('#vue-seance .legende-exo').first().locator('text=Ma presse, au fond').first().waitFor({ timeout: 5000 }).then(() => verifier(true, o.nom + 'la note de la routine reste'), () => verifier(false, o.nom + 'la note de la routine reste'));
      await page.locator('.fiche-ne-va-pas').click();
      await page.locator('#feuille-contenu .choix-mp', { hasText: 'Ce n’est pas ce modèle' }).click();
      await calme(page);
      verifier((await o.etats()).indexOf('presse_a_cuisses_horizontal:modele') === 0, o.nom + 'on peut revoir les modèles', await o.etats());
      await page.locator('.fiche-choix', { hasText: 'Assise' }).click();
      await calme(page);
      await o.valider();
      verifier((await o.etats()).indexOf('presse_a_cuisses_horizontal:noter') === 0, o.nom + 'après la première série : « Noter mon réglage »', await o.etats());
      await o.ecran('Noter mon réglage');
      await page.locator('.fiche-machine button', { hasText: 'Noter mon réglage' }).first().click();
      await page.locator('#feuille-contenu input').fill('  Cran 4 ');
      await o.ecran('Feuille du réglage');
      await page.locator('#feuille-contenu button', { hasText: 'Garder' }).click();
      await calme(page);
      const r = (await o.fiches())[0];
      verifier(r.etat === 'reglage' && /Cran 4/.test(r.texte), o.nom + 'le réglage se lit sous le nom', JSON.stringify(r));
      await page.locator('.fiche-machine button', { hasText: 'Comment faire' }).first().click();
      await page.locator('#feuille-contenu .fiche-pieds').waitFor({ timeout: 10000 });
      verifier(new URL(page.url()).pathname === '/en-cours', o.nom + '« Comment faire » s’ouvre par-dessus la séance', page.url());
      await o.ecran('Comment faire');
      await page.keyboard.press('Escape'); await page.goBack().catch(() => {}); await calme(page);
      for (let i = 0; i < 6 && (await o.etats()).indexOf('chest_press_machine:ouverte') !== 0; i++) await o.valider();
      verifier((await o.etats()).indexOf('chest_press_machine:ouverte') === 0, o.nom + 'la presse finie, la fiche de la chest press s’ouvre', await o.etats());
      await page.locator('[data-fiche="chest_press_machine"]').scrollIntoViewIfNeeded();
      await page.locator('.fiche-charge', { hasText: 'À disques' }).click();
      verifier(/Un petit disque par tige/.test((await o.fiches())[0].texte), o.nom + 'une chest press à disques se charge autrement');
      await o.ecran('Chest press à disques');
      await o.fermer();
    }
    // 25/12/2026 — la presse inclinée d'un débutant : la première série à 0, dite « Sans disque », et 0 validé reste 0.
    const v = await ouvrir('inclinee', 390, {}), consigne = () => v.page.evaluate(() => document.querySelector('#vue-seance .legende-exo').textContent);
    await v.page.locator('.fiche-choix', { hasText: 'Inclinée' }).click();
    await v.page.locator('[data-fiche="presse_a_cuisses"].fiche-etat-ouverte').waitFor({ timeout: 10000 });
    verifier(/Aucun disque pour la première série/.test((await v.fiches())[0].texte), v.nom + 'la fiche dit de ne rien mettre');
    verifier(/Sans disque/.test(await consigne()) && !/oids du corps/.test(await consigne()), v.nom + 'le coach dit « Sans disque »', await consigne());
    verifier(await v.page.locator('#vue-seance .ligne-serie input').first().getAttribute('placeholder') === '0', v.nom + 'la case KG grise 0');
    await v.ecran('Presse inclinée sans disque');
    await v.valider();
    verifier(await v.page.locator('#vue-seance .ligne-serie input').first().inputValue() === '0', v.nom + 'la série validée garde 0');
    verifier(!/oids du corps/.test(await v.page.evaluate(() => document.querySelector('#vue-seance').textContent)), v.nom + 'jamais « Poids du corps » après la série');
    await v.ecran('Après la série à vide');
    await v.fermer();
    const c = await ouvrir('confirme', 390, { anciennete: '2_5_ans', historique_declare: 'confirme' }, premiere(false));
    verifier(!/ouverte|modele|noter/.test(await c.etats()) && /presse_a_cuisses:lien/.test(await c.etats()), c.nom + 'aucune fiche ouverte, « Comment faire » seul', await c.etats());
    await c.ecran('Confirmé');
    await c.fermer();
    // 26/12/2026 — « Ça ne va pas avec cet exercice » (specs/deltas/2026-12-26-ca-ne-va-pas.md).
    for (const largeur of LARGEURS) {
      const x = await ouvrir('neva', largeur, {}), pg = x.page, feuille = pg.locator('#feuille-contenu');
      const lien = () => pg.locator('.fiche-ne-va-pas');
      const routine = () => (x.routines[0].routine_exercises || x.routines[0].exercices || []).slice().sort((a, b) => a.rang - b.rang).map((l) => l.exercise_slug).join(' ');
      const ecartes = () => pg.evaluate(() => window.THCache.lireMeta('profil').then((p) => ((p && (p.exercices_ecartes || (p.valeur || {}).exercices_ecartes)) || []).length));
      const jusqua = async (f) => { for (let i = 0; i < 50; i++) { if (await f()) return true; await pg.waitForTimeout(100); } return false; };
      const premier = async () => (await x.fiches())[0].slug;
      verifier(await lien().count() === 1, x.nom + 'un seul lien, dans la fiche de l’exercice qui attend', await lien().count());
      await x.ecran('Le lien');
      await lien().click();
      await feuille.locator('.choix-mp').first().waitFor({ timeout: 5000 });
      verifier(/Elle est prise.*Absente de ta salle.*Pas à l’aise dessus/.test(sain(await feuille.textContent())) && !/ourquoi/.test(await feuille.textContent()), x.nom + 'trois sorties, sans demander pourquoi');
      await x.ecran('Les trois sorties');
      await feuille.locator('.choix-mp', { hasText: 'Elle est prise' }).click();
      await feuille.locator('.plus-tard').waitFor({ timeout: 5000 }).then(() => verifier(true, x.nom + '« Elle est prise » ouvre « Machine prise »'), () => verifier(false, x.nom + '« Elle est prise » ouvre « Machine prise »'));
      await pg.keyboard.press('Escape'); await pg.goBack().catch(() => {}); await calme(pg);
      const versLaProposition = async (quoi) => {
        await lien().click();
        await feuille.locator('.choix-mp', { hasText: quoi }).click();
        await feuille.locator('.bilan-case').waitFor({ timeout: 5000 });
      };
      await versLaProposition('Absente');
      verifier(/^Squat Goblet \(Haltère\)À la place de Presse à Cuisses \(Machine\), aujourd’hui\./.test(sain(await feuille.textContent())), x.nom + 'le remplaçant est montré avant tout geste', sain(await feuille.textContent()));
      verifier(await feuille.locator('.bilan-case').getAttribute('aria-checked') === 'false', x.nom + 'la case du programme n’est pas cochée d’avance');
      await x.ecran('Le remplaçant');
      await feuille.locator('button', { hasText: 'Garder la machine' }).click();
      await calme(pg);
      verifier(await premier() === 'presse_a_cuisses', x.nom + '« Garder » ne change rien');
      await versLaProposition('Absente');
      await feuille.locator('.bilan-case').click();
      await feuille.locator('button', { hasText: /^Remplacer$/ }).click();
      verifier(await jusqua(async () => await premier() === 'squat_goblet_haltere') && await jusqua(() => /^squat_goblet_haltere chest/.test(routine())), x.nom + 'case cochée : la séance et la routine en base changent', routine());
      verifier(await ecartes() === 3, x.nom + 'la presse et ses modèles sont écartés', await ecartes());
      await x.ecran('Remplacé, avec Annuler');
      await pg.locator('#toast-seance button', { hasText: 'Annuler' }).click();
      verifier(await jusqua(async () => await premier() === 'presse_a_cuisses' && /^presse_a_cuisses chest/.test(routine()) && await ecartes() === 0), x.nom + '« Annuler » rend la séance, la routine et les écartés', (await premier()) + ' ' + routine() + ' ' + await ecartes());
      await calme(pg);
      await versLaProposition('Pas à l’aise');
      await feuille.locator('button', { hasText: /^Remplacer$/ }).click();
      verifier(await jusqua(async () => await premier() === 'squat_goblet_haltere'), x.nom + 'sans la case : la séance change');
      await calme(pg);
      verifier(/^presse_a_cuisses chest/.test(routine()) && await ecartes() === 0, x.nom + 'et le programme ne bouge pas', routine());
      const annule = pg.locator('#toast-seance button', { hasText: 'Annuler' });
      if (await annule.count()) { await x.valider(); verifier(await annule.count() === 0, x.nom + 'une série faite : « Annuler » s’en va'); }
      await x.fermer();
    }
    // 26/12/2026 — le récap est un souvenir (specs/deltas/2026-12-26-recap-souvenir.md) : le point de départ sur « Terminer », ce qui revient sous « Démarrer », plus rien au récap.
    for (const [qui, largeur, profil, attendu] of [['fin', 390, {}, '1 exercice revient, 1 est nouveau.'], ['fin', 360, {}, '1 exercice revient, 1 est nouveau.'], ['finneuf', 390, {}, null], ['fincarnet', 390, { intention: 'entretien' }, null]]) {
      const z = await ouvrir(qui, largeur, profil), zp = z.page, cases = zp.locator('#vue-seance .ligne-serie').first().locator('input:visible');
      for (let i = 0; i < 2; i++) await cases.nth(i).fill(i ? '10' : '40');
      // 30/12/2026 — le premier exercice en entier : arrêtée avant, la séance reste la prochaine (specs/deltas/2026-12-30-prochaine-seance-le-tour.md).
      const aFaire = zp.locator('#vue-seance .bloc-seance[data-iexos="0"] .ok-serie:not(.cochee)');
      for (let reste = await aFaire.count(); reste > 0; reste--) await z.valider();
      await zp.locator('#btn-terminer-bas').click();
      const enregistrer = zp.locator('button', { hasText: 'Enregistrer la séance' }).first();
      await enregistrer.waitFor();
      verifier(/on cherchait tes poids de départ/.test(await zp.locator('#feuille-contenu').textContent()) === (qui !== 'fincarnet'), z.nom + (qui === 'fincarnet' ? '« Juste un carnet » : « Terminer » ne dit rien de plus' : '« Terminer » dit où en sont ses poids de départ'));
      if (CAPTURES) await zp.screenshot({ path: path.join(CAPTURES, qui + '-terminer-' + largeur + '.png') });
      await enregistrer.click();
      await zp.locator('#toast-recap button').first().click({ timeout: 30000 });
      await zp.locator('#recap-corps .recap-tuiles').waitFor({ timeout: 30000 });
      const recap = sain(await zp.locator('#recap-corps').textContent());
      verifier(!/poids de départ|revien|Prochaine séance|Le jeu est allumé/.test(recap), z.nom + 'le récap ne porte plus rien à lire ni à décider', recap);
      await zp.goto(base + '/', { waitUntil: 'load' });
      await zp.locator('#prochaine-seance .prochaine-nom', { hasText: 'Corps entier B' }).waitFor({ timeout: 30000 });
      await calme(zp);
      const dit = await zp.locator('.prochaine-revient').allTextContents();
      verifier(attendu === null ? !dit.length : dit.length === 1 && sain(dit[0]) === attendu, z.nom + (attendu ? 'l’accueil dit ce qui revient, sous « Démarrer »' : 'l’accueil n’ajoute rien'), JSON.stringify(dit));
      verifier(await zp.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('.prochaine-go').getBoundingClientRect().bottom <= innerHeight), z.nom + '« Démarrer » reste visible, rien ne déborde');
      if (CAPTURES) await zp.screenshot({ path: path.join(CAPTURES, qui + '-accueil-' + largeur + '.png') });
      await z.fermer();
    }
    const m = await ouvrir('maison', 390, { materiel: 'maison_equipee' }, premiere(false));
    await m.fermer();
    const k = await ouvrir('carnet', 390, { intention: 'entretien' });
    await k.page.locator('.fiche-choix', { hasText: 'Assise' }).click();
    await k.page.locator('[data-fiche="presse_a_cuisses_horizontal"].fiche-etat-ouverte').waitFor({ timeout: 10000 });
    verifier(!/Mets la charge/.test((await k.fiches())[0].texte), k.nom + '« Juste un carnet » : la fiche ne dit rien de la charge');
    await k.ecran('Juste un carnet');
    await k.page.locator('.fiche-ne-va-pas').click();
    await k.page.locator('#feuille-contenu .choix-mp', { hasText: 'Absente' }).click();
    await calme(k.page);
    verifier(!/Squat Goblet.*À la place/.test(sain(await k.page.locator('#feuille-contenu').textContent())) && await k.page.locator('input[type=search]:visible, .catalogue input:visible').count() > 0, k.nom + '« Juste un carnet » : la personne choisit dans le catalogue, rien n’est proposé');
    await k.fermer();
  } finally { await nav.close(); await new Promise((r) => serveur.close(r)); rendre(); }
  console.log(ko ? '\n❌ ' + ko + ' échec(s)' : '\n✅ la fiche des machines tient');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
