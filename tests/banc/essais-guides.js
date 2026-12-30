#!/usr/bin/env node
// tests/banc/essais-guides.js — 24/12/2026 : LES ESSAIS GUIDÉS (specs/deltas/2026-12-24-essais-guides.md), joués dans la vraie app (`v2/`), navigateur réel, faux Supabase en
// mémoire : la première séance d'un débutant, série après série, jusqu'à « Ta charge » ; puis la barre vide trop lourde et ses gestes. Téléphones de 360 et de 390 px.
//
//   node tests/banc/essais-guides.js
//   CAPTURES=<dossier> node tests/banc/essais-guides.js      # + une capture par écran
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
const { U, fauxSupabase, fiche, calme } = require('./cibles-44-48.js');
const CHROME = process.env.CHROME_BIN || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const CAPTURES = process.env.CAPTURES || null;
if (CAPTURES) fs.mkdirSync(CAPTURES, { recursive: true });

let ko = 0;
const sain = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();
const verifier = (c, m, d) => { console.log((c ? '   ✅ ' : '   ❌ ') + m + (c || d === undefined ? '' : '  → ' + d)); if (!c) ko++; };
const DECOR = { seances: 0, routine: [{ slug: 'developpe-couche', series: 3, reps: 10, repos: 120 }], profil: { anciennete: 'moins_1_an', objectif: 'muscle' },
  exercices: [fiche('developpe-couche-halteres', 'Développé couché (Haltères)', 'haltere', ['pectoraux'], { mouvement: 'poussee_horizontale' }),
    fiche('tirage-poitrine', 'Tirage poitrine (Poulie)', 'poulie', ['grand_dorsal'], { mouvement: 'tirage_vertical' })] };
const seul = (slug) => ({ routine: [{ slug, series: 3, reps: 10, repos: 120 }] });

(async () => {
  const rendre = await Verrou.prendre();
  const serveur = creer({ racine: path.join(R, 'v2'), gzip: true });
  const base = 'http://127.0.0.1:' + await Verrou.ecouter(serveur, 0);
  const nav = await Garde.lancer(chromium, { executablePath: CHROME, args: ['--no-sandbox'] });

  async function ouvrir(largeur, decor) {
    const ctx = await nav.newContext({ viewport: { width: largeur, height: 800 }, deviceScaleFactor: 2, serviceWorkers: 'block', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
    if (Horloge.DECALAGE) await ctx.addInitScript(Horloge.scriptNavigateur(Horloge.DECALAGE));
    await ctx.addInitScript((u) => localStorage.setItem('th-v2-auth', JSON.stringify({ access_token: 'faux', refresh_token: 'faux', expires_at: 4102444800, token_type: 'bearer', user: { id: u, email: 'essais@test' } })), U);
    await ctx.route(/supabase\.co/, fauxSupabase(Object.assign({}, DECOR, decor || {})));
    const page = await ctx.newPage(), erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e).slice(0, 300)));
    // La garde du coach (invariants) tourne sur chaque plan du banc : une alerte est un échec.
    page.on('console', (m) => { if (/\bI\d{1,3} — |invariant/i.test(m.text())) erreurs.push(m.text().slice(0, 300)); });
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.waitForFunction(FINI, null, { timeout: 60000 });
    await page.goto(base + '/saisie', { waitUntil: 'load' });
    await page.locator('button.demarrer').first().click({ timeout: 60000 });
    await page.locator('#vue-seance .ligne-serie').first().waitFor({ timeout: 30000 });
    await calme(page);
    let n = 0;
    const o = {
      page, erreurs,
      lire: () => page.evaluate(() => {
        const b = document.querySelector('#vue-seance .bloc-seance'), t = (s) => { const x = b.querySelector(s); return x ? x.textContent : ''; };
        const h = b.querySelector('.consigne-heros');
        return { titre: h ? h.getAttribute('aria-label') : t('.consigne'), etiquette: h ? getComputedStyle(h, '::before').content : '', dit: t('.consigne-dit'),
          boutons: Array.from(b.querySelectorAll('.proposition-exercice button')).map((x) => x.textContent), detail: t('.pc-detail'), nom: t('.nom-exo'),
          lignes: b.querySelectorAll('.ligne-serie').length, deborde: document.documentElement.scrollWidth > innerWidth,
          petits: Array.from(b.querySelectorAll('.proposition-exercice button')).filter((x) => x.getBoundingClientRect().height < 44).length };
      }),
      ecran: async (nom, titre, dit) => {
        await calme(page);
        // 27/12/2026 — « Un exercice à la fois » (un débutant) : fini, l'exercice est replié ; sa ligne garde ce qui est trouvé, un toucher le rouvre.
        const replie = page.locator('#vue-seance .exo-replie.fini').first();
        if (await replie.count()) {
          verifier(sain(await replie.locator('.exo-replie-trouve').textContent()) === titre, '[' + largeur + '] ' + nom + ' : replié, la ligne dit « ' + titre + ' »', await replie.textContent());
          await replie.click(); await calme(page);
        }
        const e = await o.lire();
        verifier(sain(e.titre) === titre, '[' + largeur + '] ' + nom + ' : « ' + titre + ' »', sain(e.titre));
        if (dit) verifier(sain(e.dit) === dit, '[' + largeur + '] ' + nom + ' : « ' + dit + ' »', sain(e.dit));
        verifier(!e.deborde && !e.petits, '[' + largeur + '] ' + nom + ' : rien ne déborde, boutons de 44 px au moins', JSON.stringify([e.deborde, e.petits]));
        if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, largeur + '-' + (++n) + '-' + nom.replace(/[^a-z0-9]+/gi, '-') + '.png') });
        return e;
      },
      // Valider la prochaine série (la charge proposée, ou ses reps à soi), puis répondre à « Il t'en restait combien ? ».
      serie: async (reps, reponse) => {
        const l = page.locator('#vue-seance .ligne-serie').filter({ has: page.locator('.ok-serie:not(.cochee)') }).first();
        if (reps !== null) await l.locator('input').last().fill(String(reps));
        await l.locator('.ok-serie').click();
        await calme(page);
        if (reponse) { await page.locator('button[data-ressenti="' + reponse + '"]').first().click(); await calme(page); }
      },
      bouton: async (texte) => { await page.locator('#vue-seance .proposition-exercice button', { hasText: texte }).first().click(); await calme(page); },
      fermer: async () => { verifier(!erreurs.length, '[' + largeur + '] aucune erreur de page ni alerte du coach', erreurs.join(' | ')); await ctx.close(); }
    };
    return o;
  }

  try {
    for (const largeur of [360, 390]) {
      console.log('\n══ La première séance d’un débutant, ' + largeur + ' px ══');
      let o = await ouvrir(largeur);
      const e1 = await o.ecran('avant la première série', 'Essai 1 : 20 kg × 10', 'La barre vide, pour commencer. Tu connais déjà une charge facile ? Tape-la, je pars de là.');
      verifier(/Essai 1/.test(sain(e1.etiquette)), 'l’étiquette au-dessus de la charge dit « Essai 1 »', e1.etiquette);
      await o.serie(null, 'reste_10_plus');
      await o.ecran('après une série', 'Essai 2 : 27,5 kg × 10', '20 kg × 10, 10 ou + en réserve : je monte de 7,5 kg.');
      await o.serie(null, 'reste_10_plus');
      await o.serie(null, null);
      await o.ecran('sans réponse', 'Ta dernière série : 37,5 kg × 10');
      await o.page.locator('button[data-ressenti="reste_3_5"]').first().click();
      const e3 = await o.ecran('pas trouvée', 'Pas encore ta charge', '37,5 kg × 10, et il t’en restait 3 à 5.');
      verifier(e3.boutons.map(sain).join('|') === 'Un essai de plus : 42,5 kg × 10|M’arrêter là', 'les deux boutons', e3.boutons.join('|'));
      verifier(sain(e3.detail) === 'Si tu t’arrêtes, je pars de 42,5 kg la prochaine fois. Ta routine ne change pas.', 'la suite si on s’arrête', sain(e3.detail));
      await o.bouton('Un essai de plus');
      const e4 = await o.ecran('un essai de plus', 'Essai 4 : 42,5 kg × 10');
      verifier(e4.lignes === 4 && !e4.boutons.length, 'une ligne de plus, la carte est partie', JSON.stringify([e4.lignes, e4.boutons]));
      await o.serie(null, 'reste_1');
      const e5 = await o.ecran('trouvée', 'Ta charge : 42,5 kg × 10', 'Il t’en restait 1. La prochaine fois, je pars de là.');
      verifier(!e5.boutons.length, 'plus aucune carte, aucune série rangée en chauffe', e5.boutons.join('|'));
      await o.fermer();

      // 27/12/2026 — LE PREMIER ESSAI HORS BARRE (maquette du 26/12) : la personne choisit une charge facile, le plus petit cran n'est que le secours.
      const carte = () => o.page.evaluate(() => { const b = document.querySelector('#vue-seance .bloc-seance'), t = (s) => { const n = b.querySelector(s); return n && !n.hidden ? n.textContent : ''; };
        const lien = b.querySelector('.ligne-titre .lien-pourquoi'), titre = b.querySelector('.ligne-titre > :first-child'), rl = lien && lien.getBoundingClientRect(), rt = titre && titre.getBoundingClientRect();
        return { titre: t('.ligne-titre > :first-child'), q: t('.habituelle-q'), pour: t('.habituelle-pour'), passer: t('.habituelle-passer'), refus: t('.habituelle-refus'), coches: b.querySelectorAll('.ok-serie.cochee').length,
          lignes: b.querySelectorAll('.ligne-serie').length, aDroite: !!rl && rl.left >= rt.right - 1 && rl.top < rt.bottom && rl.bottom > rt.top, deborde: document.documentElement.scrollWidth > innerWidth }; });
      const photo = async (nom) => { if (CAPTURES) await o.page.screenshot({ path: path.join(CAPTURES, largeur + '-essai-' + nom + '.png') }); };
      o = await ouvrir(largeur, seul('tirage-poitrine'));
      let k = await carte();
      verifier(sain(k.titre) === 'Essai 1 : 10 reps faciles' && k.aDroite && !k.deborde, 'poulie : le titre, « Pourquoi ? » à sa droite', JSON.stringify(k));
      verifier(sain(k.q) === 'Prends une charge qui te semble facile.' && sain(k.pour) === 'Dans le doute, plus légère. Tape-la dans la case KG, je pars de là.' && sain(k.passer) === 'Je ne sais pas : 2,5 kg', 'les mots de la maquette', JSON.stringify(k));
      await photo('poulie');
      await o.serie(null, null);
      k = await carte();
      verifier(k.coches === 0 && k.refus === 'Tape ta charge d’abord.', '⚠️ validée sans charge : rien n’est noté, et l’écran dit quoi taper', JSON.stringify(k));
      await photo('case-vide');
      const l1 = o.page.locator('#vue-seance .ligne-serie').first();
      await l1.locator('input').first().fill('30');
      await o.page.waitForTimeout(600);   // un second toucher de la même case dans les 500 ms est un double toucher
      await l1.locator('.ok-serie').click(); await calme(o.page);
      await o.page.locator('button[data-ressenti="reste_10_plus"]').first().click();
      await o.ecran('le premier essai choisi', 'Essai 2 : 40 kg × 10');
      await o.fermer();
      o = await ouvrir(largeur, seul('tirage-poitrine'));
      await o.page.locator('.habituelle-passer').first().click(); await calme(o.page);
      const secours = await o.ecran('je ne sais pas', 'Essai 1 : 2,5 kg × 10', 'La charge la plus légère, pour commencer.');
      verifier(secours.lignes === 3, 'aucune chauffe de plus', String(secours.lignes));
      await o.fermer();
      o = await ouvrir(largeur, seul('developpe-couche-halteres'));
      k = await carte();
      verifier(sain(k.q) === 'Prends deux haltères qui te semblent faciles.' && sain(k.pour) === 'Dans le doute, plus légers. Tape le poids des deux ensemble dans la case KG, je pars de là.' && /^Je ne sais pas : \S+ kg les deux$/.test(sain(k.passer)) && !k.deborde, 'haltères : la paire', JSON.stringify(k));
      await photo('halteres');
      await o.fermer();
      if (largeur !== 360) continue;

      o = await ouvrir(largeur);
      await o.serie(null, 'reste_10_plus');
      await o.serie(6, 'reste_0');
      await o.ecran('un essai trop lourd', 'Essai 3 : 25 kg × 10', '27,5 kg × 6, pour 9 à 12 visées : je descends d’un cran.');
      await o.serie(null, 'reste_1');
      await o.ecran('trouvée après un raté', 'Ta charge : 25 kg × 10', 'Il t’en restait 1. La prochaine fois, je pars de là.');
      await o.fermer();

      o = await ouvrir(largeur);
      for (let k = 0; k < 3; k++) await o.serie(null, 'reste_10_plus');
      await o.bouton('M’arrêter là');
      const s = await o.ecran('je m’arrête', 'Pas encore ta charge');
      verifier(!s.boutons.length && /La prochaine fois, je pars de/.test(sain(s.dit)) && s.lignes === 3, '« M’arrêter là » : la carte part, la suite reste dite', JSON.stringify([s.boutons, s.dit]));
      await o.fermer();

      o = await ouvrir(largeur);
      await o.serie(5, 'reste_0');
      const b = await o.ecran('la barre trop lourde', 'La barre est trop lourde pour l’instant', '20 kg × 5, pour 9 à 12 visées. Il n’y a pas plus léger à cette barre.');
      verifier(b.boutons.map(sain).join('|') === 'Oui, 15 kg|Oui, 10 kg|Non, pas plus légère|Garder la barre de 20 kg', 'les quatre réponses', b.boutons.join('|'));
      await o.bouton('Oui, 15');
      // 20 kg × 5 à fond laissent 17,5 kg pour 9 à 10 reps : la descente de l'essai est celle de la fois d'après (specs/deltas/2026-12-27-la-recherche-continue-et-la-decharge.md), plus deux crans d'office.
      await o.ecran('la barre de 15 kg', 'Essai 2 : 17,5 kg × 10');
      await o.fermer();

      o = await ouvrir(largeur);
      await o.serie(5, 'reste_0');
      await o.bouton('Garder la barre');
      const g = await o.ecran('la barre gardée', 'Essai 2 : 20 kg × 10');
      verifier(!g.boutons.length, 'la carte est partie', g.boutons.join('|'));
      await o.fermer();

      o = await ouvrir(largeur);
      await o.serie(5, 'reste_0');
      await o.bouton('Non, pas plus légère');
      const noms = await o.page.locator('#vue-seance .nom-exo').allTextContents();
      verifier(noms.some((t) => /Haltères/.test(t)), 'les haltères prennent la place de la barre', noms.join('|'));
      const restants = await o.page.locator('#vue-seance .proposition-exercice button', { hasText: 'Garder la barre' }).count();
      verifier(restants === 0, 'la barre remplacée ne pose plus sa question', String(restants));
      if (CAPTURES) await o.page.screenshot({ path: path.join(CAPTURES, 'halteres.png') });
      await o.fermer();

      // 29/12/2026 — LA SÉANCE D'APRÈS (specs/deltas/2026-12-29-barre-trop-lourde.md) : la barre vide n'a pas été tenue, la question passe avant la première série.
      console.log('\n══ La barre trop lourde, la séance d’après ══');
      const RATEE = [[20, 2, 'reste_0'], [20, 1, 'reste_0'], [20, 1, 'reste_0']];
      const apres = { seances: 1, profilTenu: true, gestes: [{ geste: 'calage_question', slug: 'developpe-couche', vise: 10 }], routine: [{ slug: 'developpe-couche', series: 3, reps: 10, repos: 120, fait: RATEE }] };
      const QUESTION = '20 kg, c’était trop lourd';
      o = await ouvrir(largeur, apres);
      const q = await o.ecran('la question', QUESTION, 'La dernière fois : 2, 1 et 1 reps. Je vise 9 à 12.');
      verifier(q.boutons.map(sain).join('|') === 'Oui, 15 kg|Oui, 10 kg|Non, pas plus légère|Garder la barre de 20 kg', 'les quatre réponses', q.boutons.join('|'));
      await o.bouton('Oui, 15');
      const l = await o.ecran('la barre de 15 kg', '15 kg × 9', 'La barre de 15 kg, sans disque. À la fin, tu pourrais encore en faire 2.');
      verifier(!l.boutons.length, 'plus de question', l.boutons.join('|'));
      await o.fermer();

      o = await ouvrir(largeur, apres);
      await o.bouton('Garder la barre');
      const gb = await o.ecran('la barre gardée', '20 kg × 2');
      verifier(!gb.boutons.length, 'la question est partie', gb.boutons.join('|'));
      await o.fermer();

      const toast = async () => sain(await o.page.locator('#toast-seance').textContent());
      o = await ouvrir(largeur, apres);
      await o.bouton('Non, pas plus légère');
      verifier(/Haltères à la place de la barre/.test(await toast()), 'le toast dit l’échange', await toast());
      const h = await o.ecran('les haltères', 'Essai 1 : 10 reps faciles');
      verifier(/Haltères/.test(h.nom) && h.boutons.map(sain).join('|') === 'Oui, changer ma routine|Juste aujourd’hui', 'les haltères, et « Les prochaines fois aussi ? »', JSON.stringify([h.nom, h.boutons]));
      verifier(sain(h.dit) === 'Pas de barre plus légère que 20 kg : on prend les haltères.', 'la raison sous le titre', sain(h.dit));
      await o.bouton('Oui, changer');
      verifier(/Ta routine passe aux haltères/.test(await toast()), 'le toast dit la routine', await toast());
      const r = await o.lire();
      verifier(!r.boutons.length, 'plus de carte', r.boutons.join('|'));
      await o.page.locator('#toast-seance button').first().click(); await calme(o.page);
      verifier(/Haltères/.test((await o.lire()).nom), '« Annuler » ne défait que la routine : la séance garde les haltères');
      await o.fermer();

      o = await ouvrir(largeur, apres);
      await o.bouton('Non, pas plus légère');
      await o.page.locator('#toast-seance button').first().click(); await calme(o.page);
      const an = await o.lire();
      verifier(/Barre/i.test(an.nom) || !/Haltères/.test(an.nom), '« Annuler » juste après rend la barre', an.nom);
      await o.fermer();

      const revient = { seances: 1, profilTenu: true, gestes: [{ geste: 'barre_routine', slug: 'developpe-couche', vers: 'developpe-couche-halteres', routines: ['0a000000-0000-4000-8000-000000000001'] }],
        routine: [{ slug: 'developpe-couche-halteres', series: 3, reps: 10, repos: 120, fait: [[20, 10, 'reste_1'], [20, 10, 'reste_1'], [20, 10, 'reste_1']] }] };
      o = await ouvrir(largeur, revient);
      const p = await o.lire();
      verifier(p.boutons.map(sain).join('|') === 'Repasser à la barre|Rester aux haltères' && sain(p.detail) === 'Tes deux haltères pèsent autant qu’elle : 20 kg.', 'le retour à la barre se propose', JSON.stringify([p.boutons, p.detail]));
      if (CAPTURES) await o.page.screenshot({ path: path.join(CAPTURES, 'retour.png') });
      await o.bouton('Repasser');
      await o.ecran('la barre revenue', 'Essai 1 : 20 kg × 10');
      await o.fermer();
      o = await ouvrir(largeur, revient);
      await o.bouton('Rester');
      const re = await o.lire();
      verifier(!re.boutons.some((t) => /barre|Rester/.test(t)) && /Haltères/.test(re.nom), '« Rester aux haltères » : la carte part', JSON.stringify([re.boutons, re.nom]));
      await o.fermer();
    }
    // 30/12/2026 — QUI REPREND SANS CARNET (specs/deltas/2026-12-30-reprise-declaree.md) : une charge facile à la barre, deux séries au lieu de trois, « 3 à 5 » garde la charge.
    for (const largeur of [360, 380]) {
      const reprend = (r) => ({ profil: { anciennete: '3_a_5_ans', objectif: 'muscle', cartes_semaine: r ? { en_ce_moment: { r, le: '2020-01-01' } } : null } });
      let o = await ouvrir(largeur, reprend('non'));
      const premier = await o.ecran('reprise, avant', 'Essai 1 : 10 reps faciles');
      verifier(premier.lignes === 2, '[' + largeur + '] la première fois : 2 séries sur 3', premier.lignes);
      const mots = sain(await o.page.locator('#vue-seance .bloc-seance').first().textContent());
      verifier(/Prends une charge qui te semble facile/.test(mots) && !/charge habituelle|longue pause/.test(mots), '[' + largeur + '] une charge facile, à la barre', mots.slice(0, 400));
      await o.page.locator('#vue-seance .ligne-serie input').first().fill('45');
      await o.serie(10, 'reste_3_5');
      await o.ecran('reprise, « 3 à 5 »', 'Essai 2 : 45 kg × 10', '45 kg × 10, 3 à 5 en réserve : je garde cette charge.');
      await o.serie(10, 'reste_3_5');
      const fin = await o.ecran('reprise, fin', 'Pas encore ta charge');
      verifier(!fin.boutons.some((t) => /essai de plus/i.test(t)), '[' + largeur + '] « Un essai de plus » ne rend pas la série enlevée', JSON.stringify(fin.boutons));
      await o.fermer();
      o = await ouvrir(largeur, reprend('oui'));
      const oui = await o.lire(), dit = sain(await o.page.locator('#vue-seance .bloc-seance').first().textContent());
      verifier(oui.lignes === 3 && /Ta charge habituelle/.test(dit) && !/longue pause/.test(dit), '[' + largeur + '] « Oui » : ses 3 séries, sa charge habituelle, sans la phrase de la pause', dit.slice(0, 400));
      await o.fermer();
    }
  } finally { await nav.close(); await new Promise((r) => serveur.close(r)); rendre(); }
  console.log(ko ? '\n❌ ' + ko + ' échec(s)' : '\n✅ les essais guidés tiennent');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
