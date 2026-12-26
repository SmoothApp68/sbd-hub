#!/usr/bin/env node
// tests/banc/etirements.js — 26/12/2026 : « TU T'ÉTIRES » (specs/deltas/2026-12-26-tu-t-etires.md), joué dans la vraie app (`v2/`), navigateur réel, faux Supabase en mémoire :
// la porte, la liste, les zones raides, le guide des deux côtés jusqu'à la fin, l'arrêt en route, et une séance interrompue qui se retrouve.
//
//   node tests/banc/etirements.js
//   CAPTURES=<dossier> node tests/banc/etirements.js      # + une capture par écran
'use strict';
const path = require('path');
const fs = require('fs');
const R = path.join(__dirname, '../..');
const { chromium } = require(path.join(R, 'node_modules/playwright-core'));
const Garde = require('./garde-reseau.js');
const Verrou = require('./verrou.js');
const Horloge = require('./horloge.js');
const { creer } = require(path.join(R, 'v2-atelier/banc/serveur-pages.js'));
const { U, fauxSupabase, calme } = require('./cibles-44-48.js');
const CHROME = process.env.CHROME_BIN || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const CAPTURES = process.env.CAPTURES || null;
if (CAPTURES) fs.mkdirSync(CAPTURES, { recursive: true });
const SLUGS = ['etirement_mollet_mur', 'etirement_ischios', 'etirement_lateral_tronc', 'etirement_adducteurs', 'etirement_flechisseurs_hanche'];
const CATALOGUE = JSON.parse(fs.readFileSync(path.join(R, 'tests/unit/fixtures/catalogue-reel-extrait.json'), 'utf8'))
  .concat(SLUGS.map((slug) => ({ slug, nom: slug.replace(/_/g, ' '), mesure: 'temps', nature: 'mobilite', famille: 'etirement', equipement: 'aucun', charge: 'aucune', unilateral: false,
    muscles_primaires: [], muscles_secondaires: [], muscles_stabilisateurs: [] })))
  .map((e) => Object.assign({ proprietaire: null, actif: true }, e));

let ko = 0;
const sain = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();
const verifier = (c, m, d) => { console.log((c ? '   ✅ ' : '   ❌ ') + m + (c || d === undefined ? '' : '  → ' + String(d).slice(0, 600))); if (!c) ko++; };

(async () => {
  const rendre = await Verrou.prendre();
  const serveur = creer({ racine: path.join(R, 'v2'), gzip: true });
  const base = 'http://127.0.0.1:' + await Verrou.ecouter(serveur, 0);
  const nav = await Garde.lancer(chromium, { executablePath: CHROME, args: ['--no-sandbox'] });

  async function ouvrir(nom, largeur, plus) {
    console.log('\n══ ' + nom + ', ' + largeur + ' px ══');
    const ctx = await nav.newContext({ viewport: { width: largeur, height: 760 }, deviceScaleFactor: 2, serviceWorkers: 'block', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
    if (Horloge.DECALAGE) await ctx.addInitScript(Horloge.scriptNavigateur(Horloge.DECALAGE));
    await ctx.addInitScript((u) => localStorage.setItem('th-v2-auth', JSON.stringify({ access_token: 'faux', refresh_token: 'faux', expires_at: 4102444800, token_type: 'bearer',
      user: { id: u, email: 'banc@exemple.fr', aud: 'authenticated', role: 'authenticated' } })), U);
    await ctx.route(/supabase\.co/, fauxSupabase({ exercices: CATALOGUE, profilTenu: true, seances: 6,
      profil: Object.assign({ objectif: 'muscle', anciennete: '3_a_5_ans', materiel: 'salle_complete', duree_seance_min: 60, intention: 'progresser' }, plus),
      routine: [{ slug: 'squat_barre', series: 3, reps: 8, repos: 180 }] }));
    const page = await ctx.newPage(), erreurs = [], sets = [], sessions = [];
    page.on('pageerror', (e) => erreurs.push(String(e).slice(0, 300)));
    page.on('console', (m) => { if (/\bI\d{1,3} — |invariant|non écrit/i.test(m.text())) erreurs.push(m.text().slice(0, 300)); });
    page.on('request', (r) => {
      if (r.method() === 'GET') return;
      try { const l = [].concat(r.postDataJSON()); if (/\/sets/.test(r.url())) sets.push(...l); if (/\/sessions/.test(r.url())) sessions.push(...l); } catch (e) { /* une suppression n'a pas de corps */ }
    });
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.waitForFunction(() => window.THCache && window.THCache.lireMeta('profil').then((p) => !!p), null, { timeout: 60000 });
    await page.goto(base + '/saisie', { waitUntil: 'load' });
    await page.locator('button', { hasText: 'Séance libre' }).first().waitFor({ timeout: 60000 });
    let n = 0;
    const o = { page, sets, sessions,
      lire: async (ecran) => {
        const e = await page.evaluate(() => {
          const v = document.querySelector('#feuille-seance'), f = document.querySelector('#feuille-contenu'), vus = Array.from(v.querySelectorAll('button')).filter((b) => b.offsetParent);
          return { ouvert: !v.hidden, texte: f.innerText, lignes: Array.from(f.querySelectorAll('.etir-ligne')).map((x) => x.innerText), deborde: v.scrollWidth > innerWidth || document.documentElement.scrollWidth > innerWidth,
            petits: vus.filter((b) => b.getBoundingClientRect().height < 43.9).map((b) => b.textContent), images: Array.from(f.querySelectorAll('img')).filter((i) => i.hidden || !i.naturalWidth).length,
            bas: Math.max(0, ...vus.map((b) => b.getBoundingClientRect().bottom)) };
        });
        e.texte = sain(e.texte);
        e.lignes = e.lignes.map(sain);
        if (ecran) verifier(!e.deborde && !e.petits.length && !e.images, ecran + ' : rien ne déborde, boutons de 44 px, images là', JSON.stringify([e.deborde, e.petits, e.images]));
        if (ecran && CAPTURES) await page.screenshot({ path: path.join(CAPTURES, largeur + '-' + (++n) + '-' + ecran.replace(/[^a-z0-9]+/gi, '-') + '.png') });
        return e;
      },
      toucher: async (texte) => { await page.locator('#feuille-seance button', { hasText: texte }).first().click(); await calme(page); },
      porte: async () => { await page.locator('button', { hasText: 'Séance libre' }).first().click(); await calme(page); },
      commencer: async () => { await o.toucher('Commencer'); await page.locator('#feuille-contenu', { hasText: 'Lancer les deux côtés' }).waitFor({ timeout: 30000 }); },
      // L'horloge de la page avance de `s` secondes, tic par tic : les 98 secondes d'un étirement passent en un instant.
      avancer: async (s) => { await page.clock.runFor(s * 1000); },
      fermer: async () => { verifier(!erreurs.length, 'aucune erreur de page ni alerte du coach', erreurs.join(' | ')); await ctx.close(); } };
    return o;
  }

  try {
    let o = await ouvrir('Sans zone raide', 360);
    await o.porte();
    let e = await o.lire('la porte');
    verifier(/Tu t’étires, environ 10 min ?Cinq étirements en images, surtout les jambes\.$/.test(e.texte.replace(/ Fermer$/, '')), 'la ligne est la dernière de « Séance libre »', e.texte);
    await o.toucher('Tu t’étires');
    e = await o.lire('la liste');
    verifier(e.lignes.length === 5 && e.lignes.every((l) => /45 s de chaque côté$/.test(l)) && /Avant de la hanche/.test(e.lignes[4]), 'cinq étirements, le sol à la fin', e.lignes.join(' | '));
    verifier(/5 étirements, environ 10 min/.test(e.texte) && /Tu as une zone raide \?/.test(e.texte), 'la durée, et la question des zones raides', e.texte);
    await o.toucher('Côté du dos');
    await o.lire('une ligne ouverte');
    await o.toucher('Retirer');
    e = await o.lire();
    verifier(e.lignes.length === 4 && /4 étirements, environ 8 min/.test(e.texte), 'un étirement retiré, la durée suit', e.texte);
    await o.toucher('Tu as une zone raide ?');
    await o.toucher('Hanches');
    await o.toucher('Quadriceps');
    await o.toucher('Valider');
    e = await o.lire('la liste avec des zones raides');
    verifier(/Mes zones raides : hanches et quadriceps/.test(e.texte) && /Pas encore d’étirement en image pour : quadriceps\./.test(e.texte), 'les zones dites, et celle qu’on ne sait pas montrer', e.texte);
    verifier(e.lignes.filter((l) => /2 × 45 s de chaque côté · zone raide/.test(l)).length === 2 && e.lignes.length === 3, 'la hanche passe deux fois, le reste cède la place', e.lignes.join(' | '));
    await o.page.clock.install();
    await o.commencer();
    e = await o.lire('avant');
    verifier(/^1 sur 5 Mollet au mur/.test(e.texte) && /Jambe droite derrière d’abord, comme sur l’image\./.test(e.texte) && /Jusqu’à une tension nette, pas plus loin\./.test(e.texte), 'le premier, sa consigne, le côté de l’image', e.texte);
    await o.toucher('Lancer les deux côtés');
    await o.avancer(1);
    verifier(/En place/.test((await o.lire()).texte), 'trois secondes pour se mettre en place');
    await o.avancer(6);
    e = await o.lire('pendant');
    verifier(/Jambe droite derrière/.test(e.texte) && /\b4[01]\b/.test(e.texte) && /Ensuite : Intérieur de la cuisse/.test(e.texte) && e.bas <= 760, 'le côté, le chiffre, le suivant, sans défiler', e.texte + ' ' + e.bas);
    await o.avancer(43);
    e = await o.lire('change de côté');
    verifier(e.texte === 'CHANGE DE CÔTÉ Jambe gauche derrière', 'plein écran : change de côté', e.texte);
    await o.avancer(6);
    verifier(/Jambe gauche derrière/.test((await o.lire()).texte), 'l’autre côté');
    await o.toucher('Arrêter');
    e = await o.lire();
    verifier(/^1 sur 5 Mollet au mur/.test(e.texte) && !o.sets.some((l) => l && l.exercise_slug === SLUGS[0]), 'arrêté en route : rien n’est noté, on revient au même', e.texte);
    for (let i = 1; i <= 5; i++) {
      if (i === 2) { await o.toucher('Passer'); continue; }
      await o.toucher('Lancer les deux côtés');
      await o.avancer(100);
      await o.page.waitForFunction((k) => new RegExp('^' + k + ' sur 5|^Terminé').test(document.querySelector('#feuille-contenu').innerText), i + 1, { timeout: 20000, polling: 100 });
    }
    await o.page.locator('#feuille-contenu', { hasText: 'Terminé' }).waitFor({ timeout: 20000 });
    e = await o.lire('terminé');
    verifier(/Mollet au mur ?45 s de chaque côté/.test(e.texte) && /Noté dans ton historique\. .+ reste ta prochaine séance\./.test(e.texte), 'la fin : ce qui est tenu, et la séance du jour reste', e.texte);
    // L'écran n'attend jamais le réseau : la file envoie les séries puis la fin de séance. On attend l'ÉCRITURE, pas l'écran.
    const ecrite = () => o.sessions.some((l) => l && l.statut === 'terminee');
    for (let i = 0; i < 100 && !ecrite(); i++) await new Promise((r) => setTimeout(r, 100));
    const tenus = {};
    o.sets.forEach((l) => { if (l && l.validee_a) tenus[l.id] = l; });
    verifier(Object.keys(tenus).length === 4 && Object.values(tenus).every((l) => l.duree_s === 45 && !l.charge_kg && !l.reps), 'quatre séries de 45 s écrites', JSON.stringify(Object.values(tenus)).slice(0, 400));
    verifier(o.sessions.some((l) => l && l.statut === 'terminee' && (l.gestes || []).some((g) => g.geste === 'etirements')), 'la séance est terminée, et dit d’où elle vient', JSON.stringify(o.sessions.map((l) => l && l.statut)));
    await o.toucher('Fermer');
    verifier(/PROCHAINE SÉANCE|ta prochaine séance|Démarrer/i.test(await o.page.locator('#vue-racine, main').first().innerText()), 'l’accueil propose toujours la séance du jour');
    await o.fermer();

    o = await ouvrir('Interrompu, puis repris', 390, { zones_raides: [] });
    await o.porte();
    await o.toucher('Tu t’étires');
    await o.commencer();
    await o.page.goBack();
    await calme(o.page);
    e = await o.lire();
    verifier(!e.ouvert && await o.page.locator('#blocs-seance .tenue-go', { hasText: 'Lancer les deux côtés' }).count() === 5, 'le retour du téléphone rend la séance ; chaque étirement a son guide');
    if (CAPTURES) await o.page.screenshot({ path: path.join(CAPTURES, '390-seance.png'), fullPage: true });
    await o.page.reload({ waitUntil: 'load' });
    await o.page.locator('#blocs-seance .tenue-go').nth(2).waitFor({ timeout: 30000 });
    await o.page.clock.install();
    await o.page.locator('#blocs-seance .tenue-go').nth(2).click();
    verifier(/^3 sur 5 Côté du dos/.test((await o.lire()).texte), 'l’app rouverte : le guide s’ouvre sur l’étirement touché');
    for (let i = 0; i < 5; i++) await o.toucher('Passer');
    await o.page.locator('#feuille-contenu', { hasText: 'Aucun étirement tenu' }).waitFor({ timeout: 20000 });
    verifier(!o.sets.some((l) => l && l.validee_a), 'tout passé : rien n’est noté');
    await o.fermer();

    o = await ouvrir('Juste un carnet', 360, { intention: 'entretien' });
    await o.porte();
    verifier(!/Tu t’étires/.test(await o.page.locator('body').innerText()), 'le coach se tait : pas d’étirements proposés');
    await o.fermer();
  } finally {
    await nav.close();
    serveur.close();
    if (rendre) rendre();
  }
  console.log(ko ? '\n❌ ' + ko + ' contrôle(s) en échec' : '\n✅ Les étirements : tout est vert');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
