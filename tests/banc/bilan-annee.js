#!/usr/bin/env node
// tests/banc/bilan-annee.js — « TON ANNÉE » EN 3D, JOUÉE JUSQU'AU BOUT (23/12/2026, BIL-1 à BIL-12), dans le vrai lecteur, navigateur réel.
//
// Ce que les tests unitaires ne voient pas : le chiffre affiché à la DERNIÈRE image d'une scène, et le partage de la vidéo sous la vraie règle du
// navigateur (une feuille de partage ne s'ouvre que dans un toucher). Pour chaque variante de « charge » et de « ce qui a le plus avancé » :
//   · à l'instant de la fin (`t = dur`), le chiffre à l'écran est celui du bilan, aucune erreur de page ;
//   · sans 3D : le même chiffre, l'écran se dit prêt ;
//   · le toucher (F18) : fermer, dans les deux lecteurs, ne touche JAMAIS la page dessous ; passer d'un écran à l'autre ne presse pas le bouton qui
//     vient d'apparaître ;
//   · la plaque du mois (F17) : ses deux boutons sont dans l'écran et se touchent, sur toutes les tailles de téléphone ;
//   · l'annonce (M55) : posée au-dessus des onglets, quelle que soit leur hauteur ;
//   · la vidéo : elle ne part jamais hors d'un toucher ; le bouton dit qu'elle est prête, et le toucher suivant l'envoie.
// Des bilans SYNTHÉTIQUES (`THAnnee` lit une vue) : ni compte, ni base.
//
//   node tests/banc/bilan-annee.js            CAPTURES=<dossier> : une image par variante

'use strict';
const path = require('path');
const fs = require('fs');
const R = path.join(__dirname, '../..');
const { chromium } = require(path.join(R, 'node_modules/playwright-core'));
const Garde = require('./garde-reseau.js');
const Verrou = require('./verrou.js');
const { creer } = require(path.join(R, 'v2-atelier/banc/serveur-pages.js'));
const CHROME = process.env.CHROME_BIN || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const CAPTURES = process.env.CAPTURES || null;
if (CAPTURES) fs.mkdirSync(CAPTURES, { recursive: true });
let ko = 0;
const verifier = (c, m, d) => { console.log((c ? '   ✅ ' : '   ❌ ') + m + (c || d === undefined ? '' : '  → ' + d)); if (!c) ko++; };

const DISQUES = [20, 10, 5, 2.5, 1.25];
const OBJET = { cle: 'locomotive', n: 4, masse: 70, singulier: 'locomotive', pluriel: 'locomotives', legende: 'une locomotive diesel ≈ 70 t', phrase: '≈ 4 locomotives' };
function vue(o) {
  return { trois_d: true, aujourdhui: '2027-01-01', qui: 'banc', salleCharge: o.salle || null, salleAvance: o.salle || null,
    medaillesAnnee: { total: 3, exercices: 2, medailles: [{ types: [{ cle: 'force' }], exercice: 'Développé Couché (Barre)', charge: 135, reps: 5, jour: '2026-11-17' }] },
    bilan: { vide: false, periode: { type: 'annee', cle: '2026', libelle: '2026', debut: '2026-01-01', fin: '2026-12-31' }, reps: { reps: 0, series: 0 }, barres: null,
      tonnes: { kg: 300000, objet: OBJET }, tete: { mode: 'tonnes', kg: 300000, objet: OBJET, nonComptees: 0 },
      zones: [{ cle: 'dos', libelle: 'Dos', pct: 60 }, { cle: 'bras', libelle: 'Bras', pct: 40 }],
      charge: o.charge ? Object.assign({ slug: 'x', nom: 'Exercice', kg: null, reps: null, vie: true }, o.charge) : null,
      avance: o.avance ? { choisi: Object.assign({ slug: 'x', nom: 'Exercice', reps: 8, jourDe: '2025-09-07', jourA: '2026-10-15' }, o.avance) } : null } };
}
const barre = (d) => ({ kind: 'barre', barre: 20, disques: d || DISQUES });
const CAS = [
  ['charge', 'barre, 140 → 145', { charge: { variante: 'barre', avant: 140, kg: 145 }, salle: barre() }, '145'],
  ['charge', 'barre, un disque de 1 kg, 100 → 102 (la scène plantait à « 0 kg »)', { charge: { variante: 'barre', avant: 100, kg: 102 }, salle: barre([20, 10, 5, 2.5, 1.25, 1]) }, '102'],
  ['charge', 'barre, une charge qu’aucun disque ne compose, 101,7', { charge: { variante: 'barre', avant: 100, kg: 101.7 }, salle: barre([20]) }, '101,7'],
  ['charge', 'machine, une pile à 7 kg, 45 → 73', { charge: { variante: 'machine', avant: 45, kg: 73 }, salle: { kind: 'machine', pas: 7, nb: 10 } }, '73'],
  ['charge', 'machine, 100 → 180', { charge: { variante: 'machine', avant: 100, kg: 180 }, salle: { kind: 'machine', pas: 5, nb: 20 } }, '180'],
  ['charge', 'poids du corps, 29 → 150 reps', { charge: { variante: 'corps', avant: 29, reps: 150 } }, '150'],
  ['avance', 'machine, 20 → 300', { avance: { de: 20, a: 300 }, salle: { kind: 'machine', pas: 2.5, nb: 30 } }, '300'],
  ['avance', 'lest, 1 → 2 (aucun disque aussi petit)', { avance: { de: 1, a: 2 }, salle: { kind: 'lest', disques: DISQUES } }, '2']
];
// Tous les objets de l'échelle (`THBilans`), et un total au-delà des seize objets dessinés.
const OBJETS = require(path.join(R, 'v2/js/bilans.js')).ECHELLE.map((o) => [o.cle, 8]).concat([['avion', 21]]);
// Un mois complet : la plaque la plus haute (un objet, un dessin, trois records, des noms longs).
const MOIS = { records: [{ nom: 'Presse à cuisses', mesure: '200 kg × 12', types: [{ cle: 'serie' }] }, { nom: 'Soulevé de Terre (Barre)', mesure: '180 kg × 4', types: [{ cle: 'lourde' }, { cle: 'force' }] }, { nom: 'Développé Incliné (Haltères)', mesure: '80 kg × 13', types: [{ cle: 'reps' }] }],
  qui: 'testeur', sexe: 'homme', bilan: { vide: false, periode: { type: 'mois', cle: '2026-11', nom: 'novembre', libelle: 'novembre 2026', debut: '2026-11-01', fin: '2026-11-30' },
    tete: { mode: 'tonnes', kg: 173500, objet: { phrase: '≈ 4 tramways' }, nonComptees: 0 }, tonnes: { kg: 173500 }, exercices: [],
    chargeMois: { slug: 'x', nom: 'Développé Couché (Barre)', variante: 'barre', kg: 100, reps: null }, muscles: [{ muscle: 'pectoraux', libelle: 'Pectoraux', series: 40 }, { muscle: 'quadriceps', libelle: 'Quadriceps', series: 52.5 }] } };
const PAGE = '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/styles.css"></head><body>' +
  '<button id="dessous" style="position:fixed;inset:0;width:100%;height:100%">la page dessous</button><div id="annonce" class="annonce-annee" hidden></div><div id="annee" class="annee" role="dialog" hidden></div>' + ['modele', 'periode', 'silhouettes', 'annee'].map((f) => '<script src="/js/' + f + '.js"></script>').join('') + '</body></html>';

(async () => {
  await Verrou.prendre();
  const serveur = creer({ racine: path.join(R, 'v2') });
  const port = await Verrou.ecouter(serveur);
  const ouvrir = async (args, taille) => {
    const nav = await Garde.lancer(chromium, { executablePath: fs.existsSync(CHROME) ? CHROME : undefined, args: args });
    const ctx = await nav.newContext({ viewport: taille || { width: 360, height: 720 }, serviceWorkers: 'block', hasTouch: true });
    const page = await ctx.newPage(), erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.route('**/bilan-banc', (r) => r.fulfill({ contentType: 'text/html', body: PAGE }));
    await page.goto('http://localhost:' + port + '/bilan-banc');
    return { nav, page, erreurs };
  };
  // Ouvre le lecteur sur UN écran et attend qu'il se dise prêt.
  const aller = async (page, v, cle) => {
    await page.evaluate((x) => { if (window.ET) window.ET.fermer(); window.ET = window.THAnnee.ouvrir(document.getElementById('annee'), x); }, v);
    await page.waitForFunction(() => window.ET.interne && document.getElementById('annee').dataset.ecran === 'ouverture', null, { timeout: 15000 });
    const i = await page.evaluate(([x, c]) => window.THAnnee.sequence3D(x).findIndex((e) => e.cle === c), [v, cle]);
    await page.evaluate((k) => window.ET.interne.aller(k), i);
    return page.waitForFunction((k) => window.ET.interne.etat().pret[k], i, { timeout: 30000 }).then(() => true, () => false);
  };
  const fin = (page) => page.evaluate(() => {
    const f = document.querySelector('#annee iframe.on'), w = f.contentWindow, d = f.contentDocument;
    if (w.THREE && w.__play) { if (w.__dur) w.__play(0, 0, w.__dur()); else w.__play(1, w.__play(1, 0)); }   // `t = dur`, exactement
    const n = d.querySelector('#n1') || d.querySelector('#n') || d.querySelector('.big');
    return n.textContent.replace(/\s+/g, ' ').trim();
  });
  const GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  const juste = (lu, veut) => lu.replace(/^\+/, '') === veut;
  try {
    console.log('\n══ À LA DERNIÈRE IMAGE, LE CHIFFRE DU BILAN');
    let b = await ouvrir(GL);
    for (const [cle, nom, o, veut] of CAS) {
      b.erreurs.length = 0;
      const pret = await aller(b.page, vue(o), cle);
      const lu = pret ? await fin(b.page) : 'jamais prêt';
      verifier(juste(lu, veut) && !b.erreurs.length, cle + ' · ' + nom + ' : « ' + veut + ' »', lu + ' ' + b.erreurs.join(' | '));
      if (CAPTURES) await b.page.screenshot({ path: path.join(CAPTURES, cle + '-' + veut + '.png') });
    }
    // Chaque objet de l'échelle a SA scène : une scène qui tombe écrit « 3D indisponible » à la place (les totaux de 60 à 137 t, le 23/12/2026).
    // En mouvement réduit : la scène entière, dessinée une fois à sa dernière image, sans jouer l'animation : aucune course avec le message « jouer » de l'hôte, et moins long sur GitHub.
    // L'hôte charge aussi les deux écrans d'après : ici, seulement l'ouverture et les tonnes (trois scènes montées par objet, sinon).
    await b.page.emulateMedia({ reducedMotion: 'reduce' });
    await b.page.evaluate(() => { const o = window.THBilan3D.ouvrir; window.THBilan3D.ouvrir = (h, x) => o(h, Object.assign({}, x, { sequence: x.sequence.filter((e) => e.cle === 'ouverture' || e.cle === 'tonnes') })); });
    for (const [cle, n] of OBJETS) {
      b.erreurs.length = 0;
      const v = vue({}), kg = n * 10000, objet = { cle: cle, n: n, masse: 10, singulier: cle, pluriel: cle + 's', legende: cle, phrase: '≈ ' + n + ' ' + cle + 's' };
      v.bilan.tonnes = { kg: kg, objet: objet }; v.bilan.tete = { mode: 'tonnes', kg: kg, objet: objet, nonComptees: 0 };
      const pret = await aller(b.page, v, 'tonnes');
      const lu = await b.page.evaluate(() => { const d = document.querySelector('#annee iframe.on').contentDocument; return { cv: [...d.querySelectorAll('canvas')].some((c) => c.style.display !== 'none' && c.width > 0), ex: d.querySelector('.ex').textContent, dit: d.querySelector('#b0a').textContent.replace(/\s+/g, ' ').trim() }; });
      verifier(pret && lu.cv && !/indisponible/i.test(lu.ex) && lu.dit === '≈ ' + n + ' ' + cle + 's' && !b.erreurs.length, 'tonnes · ' + n + ' × ' + cle + ' : la scène se dessine et dit « ≈ ' + n + ' »', JSON.stringify(lu) + ' ' + b.erreurs.join(' | '));
      if (CAPTURES) await b.page.screenshot({ path: path.join(CAPTURES, 'tonnes-' + cle + '.png') });
    }
    await b.nav.close();

    console.log('\n══ SANS 3D : LE MÊME CHIFFRE, TOUT DE SUITE');
    b = await ouvrir(['--disable-gpu', '--disable-3d-apis']);
    for (const [cle, nom, o, veut] of [CAS[1], CAS[5], CAS[7]]) {
      b.erreurs.length = 0;
      const pret = await aller(b.page, vue(o), cle), lu = await fin(b.page);
      verifier(pret && juste(lu, veut) && !b.erreurs.length, cle + ' · ' + nom + ' : « ' + veut + ' »', pret + ' ' + lu + ' ' + b.erreurs.join(' | '));
    }
    await b.nav.close();

    console.log('\n══ LE TOUCHER : RIEN NE TOMBE SUR LA PAGE DESSOUS');
    b = await ouvrir(['--disable-gpu', '--disable-3d-apis'], { width: 390, height: 844 });
    await b.page.evaluate(() => { window.DESSOUS = 0; document.getElementById('dessous').addEventListener('click', () => { window.DESSOUS++; }); });
    const taper = async (sel) => { const r = await b.page.locator(sel).first().boundingBox(); await b.page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await b.page.waitForTimeout(400); };
    const sortie = () => b.page.evaluate(() => ({ ferme: document.getElementById('annee').hidden, dessous: window.DESSOUS }));
    await b.page.touchscreen.tap(200, 400); await b.page.waitForTimeout(200);
    verifier((await sortie()).dessous === 1, 'témoin : bilan fermé, un toucher atteint bien la page', JSON.stringify(await sortie()));
    for (const [nom, v] of [['le mois (2D)', MOIS], ['l’année (3D)', vue(CAS[0][2])]]) {
      await b.page.evaluate((x) => { window.DESSOUS = 0; window.FERME = 0; window.ET = window.THAnnee.ouvrir(document.getElementById('annee'), x); }, v);
      await b.page.waitForFunction(() => document.getElementById('annee').dataset.ecran && document.querySelector('#annee .partage'), null, { timeout: 15000 });
      await taper('#annee .fermer');
      const s = await sortie();
      verifier(s.ferme && s.dessous === 0, nom + ' : la croix ferme, et rien d’autre', JSON.stringify(s));
      await b.page.evaluate(() => { delete document.getElementById('annee').dataset.ecran; });
    }
    // Avancer jusqu'à la plaque en touchant là où son bouton apparaîtra : l'écran change, le bouton n'est pas pressé.
    await b.page.evaluate((x) => { window.PART = 0; x.surDetail = () => { window.PART++; }; window.ET = window.THAnnee.ouvrir(document.getElementById('annee'), x); }, MOIS);
    const cible = await b.page.evaluate(() => { const ss = [...document.querySelectorAll('#annee .s')]; const on = ss.findIndex((x) => x.classList.contains('on'));
      ss[on].classList.remove('on'); ss[ss.length - 1].classList.add('on'); const r = ss[ss.length - 1].querySelector('[data-action="detail"]').getBoundingClientRect();
      ss[ss.length - 1].classList.remove('on'); ss[on].classList.add('on'); return { x: r.x + r.width * 0.7, y: r.y + r.height / 2, n: ss.length }; });
    for (let k = 0; k < 9 && (await b.page.evaluate(() => document.getElementById('annee').dataset.ecran)) !== 'plaque'; k++) { await b.page.touchscreen.tap(cible.x, cible.y); await b.page.waitForTimeout(250); }
    const arrive = await b.page.evaluate(() => ({ ecran: document.getElementById('annee').dataset.ecran, ouvert: !document.getElementById('annee').hidden, part: window.PART }));
    verifier(arrive.ecran === 'plaque' && arrive.ouvert && arrive.part === 0, 'arriver sur la plaque ne presse pas son bouton', JSON.stringify(arrive));
    await b.page.waitForTimeout(400); await b.page.touchscreen.tap(cible.x, cible.y); await b.page.waitForTimeout(300);
    verifier(await b.page.evaluate(() => window.PART === 1 && document.getElementById('annee').hidden), 'le toucher suivant, lui, ouvre « Voir le détail par muscle »');

    console.log('\n══ LE RETOUR DU TÉLÉPHONE, LE HAUT DE L’ÉCRAN, LA CHARGE À CÔTÉ DES RECORDS (24/12/2026)');
    await b.page.setViewportSize({ width: 430, height: 932 });
    const pages = await b.page.evaluate(() => history.length);
    await b.page.evaluate((x) => { window.ET = window.THAnnee.ouvrir(document.getElementById('annee'), x); }, vue(CAS[0][2]));
    await b.page.waitForFunction(() => window.ET.interne && document.getElementById('annee').dataset.ecran === 'ouverture', null, { timeout: 15000 });
    const haut = await b.page.evaluate(() => { const q = (s) => { const r = document.querySelector('#annee ' + s).getBoundingClientRect(); return [Math.round(r.top), Math.round(r.height), Math.round(r.width)]; }; return { croix: q('.fermer'), partage: q('.partage'), scene: q('.tel') }; });
    verifier(haut.croix[0] === haut.partage[0] && haut.croix[1] === 44 && haut.partage[1] === 44 && haut.scene[1] === 932 && haut.scene[2] === 430, '430 × 932 : la croix et « Partager » sur la même ligne, la scène sur tout l’écran', JSON.stringify(haut));
    const nb = await b.page.evaluate((x) => window.THAnnee.sequence3D(x).length, vue(CAS[0][2]));
    for (let k = 1; k < nb; k++) { await b.page.evaluate((i) => window.ET.interne.aller(i), k); await b.page.waitForFunction((i) => window.ET.interne.etat().pret[i], k, { timeout: 30000 }); }
    for (let k = nb - 2; k >= 0; k--) { await b.page.evaluate((i) => window.ET.interne.aller(i), k); await b.page.waitForTimeout(150); }
    await b.page.evaluate(() => window.ET.fermer()); await b.page.waitForTimeout(300);
    const apres = await b.page.evaluate(() => history.length);
    verifier(apres === pages, 'l’année vue en entier, aller et retour, puis fermée : aucune page de plus dans l’historique', pages + ' → ' + apres);
    await b.page.setViewportSize({ width: 360, height: 720 });
    const lourd = JSON.parse(JSON.stringify(MOIS)); lourd.bilan.chargeMois.kg = 102.5;
    await b.page.evaluate((x) => { window.ET = window.THAnnee.ouvrir(document.getElementById('annee'), x); }, lourd);
    for (let k = 0; k < 9; k++) await b.page.keyboard.press('ArrowRight');
    const cote = await b.page.evaluate(() => { const g = [...document.querySelectorAll('#annee .s.on .grille > div:not(.heros) .g')].map((n) => { const r = document.createRange(); r.selectNodeContents(n); const q = r.getBoundingClientRect(); return { t: n.textContent, g: q.left, d: q.right }; }); return g; });
    verifier(cote.length >= 2 && /102,5/.test(cote[0].t) && cote[0].d + 8 <= cote[1].g, '360 de large : « 102,5 kg » ne touche pas le nombre de records', JSON.stringify(cote));
    await b.page.evaluate(() => window.ET.fermer());

    console.log('\n══ LA PLAQUE DU MOIS : SES DEUX BOUTONS DANS L’ÉCRAN');
    for (const [w, h, cardio] of [[430, 932, 95], [390, 844], [390, 844, 95], [390, 664], [390, 664, 95], [360, 720], [360, 720, 95], [360, 600], [320, 568], [320, 568, 95]]) {
      const quoi = w + ' × ' + h + (cardio ? ', avec du cardio' : '');
      await b.page.setViewportSize({ width: w, height: h });
      await b.page.evaluate((x) => { window.ET = window.THAnnee.ouvrir(document.getElementById('annee'), x); }, Object.assign({}, MOIS, { bilan: Object.assign({ cardio: cardio || null }, MOIS.bilan) }));
      const coupes = [];
      for (let k = 0; k < 9; k++) {
        const x = await b.page.evaluate(() => { const s = document.querySelector('#annee .s.on'); return s.classList.contains('finale') || (s.scrollHeight <= s.clientHeight + 1 && s.scrollWidth <= s.clientWidth + 1) ? null : s.dataset.cle; });
        if (x) coupes.push(x);
        await b.page.keyboard.press('ArrowRight');
      }
      verifier(!coupes.length, quoi + ' : aucun écran du mois ne dépasse', coupes.join(', '));
      await b.page.waitForTimeout(1900);
      const m = await b.page.evaluate(() => { const s = document.querySelector('#annee .s.on'), tel = document.querySelector('#annee .tel').getBoundingClientRect(), c = s.querySelector('.plaque'), r = c.getBoundingClientRect(),
        croix = document.querySelector('#annee .fermer').getBoundingClientRect(), v = s.querySelector('.bh-vues').getBoundingClientRect(), corps = s.querySelector('.corps').getBoundingClientRect(), blocs = [...c.children].map((x) => x.getBoundingClientRect()).filter((x) => x.height);
        return { cle: s.dataset.cle, sousLaCroix: r.top >= croix.bottom - 1, corps: Math.round(v.height), defile: c.scrollHeight - c.clientHeight, legende: !corps.height || s.querySelector('.bh-legende').getBoundingClientRect().bottom <= corps.bottom + 1,
          empiles: blocs.every((x, i) => !i || x.top >= blocs[i - 1].bottom - 1),
          boutons: [...s.querySelectorAll('.btn')].map((x) => { const q = x.getBoundingClientRect(), t = document.elementFromPoint(q.x + q.width / 2, q.bottom - 2); return q.bottom <= tel.bottom && q.top >= r.bottom && t === x; }) }; });
      verifier(m.cle === 'plaque' && m.sousLaCroix && m.boutons.length === 2 && m.boutons.every(Boolean) && m.empiles && m.legende && (h > 700 ? m.corps >= 72 : true) && (h < 600 || m.defile <= 1), quoi + ' : la carte entière et les deux boutons', JSON.stringify(m));
      if (CAPTURES) await b.page.screenshot({ path: path.join(CAPTURES, 'mois-' + w + 'x' + h + (cardio ? 'c' : '') + '.png') });
      await b.page.evaluate(() => window.ET.fermer());
    }

    console.log('\n══ L’ANNONCE : AU-DESSUS DES ONGLETS');
    for (const o of [68, 102]) {
      const bas = await b.page.evaluate((x) => { document.documentElement.style.setProperty('--h-onglets', x + 'px'); window.THAnnee.annonce(document.getElementById('annonce'), { an: 2026 });
        return window.innerHeight - document.getElementById('annonce').getBoundingClientRect().bottom; }, o);
      verifier(bas >= o, 'onglets de ' + o + ' px : l’annonce s’arrête à ' + bas + ' px du bas', bas);
    }
    await b.nav.close();

    console.log('\n══ LA VIDÉO : JAMAIS PERDUE, ENVOYÉE DANS UN TOUCHER');
    b = await ouvrir(GL, { width: 240, height: 440 });
    await b.page.evaluate(() => {
      window.LOG = [];
      // Posé AVANT le lecteur : il compte les images de l'écran 3D, et les coupe après `COUPE` d'entre elles.
      window.addEventListener('message', (e) => { if (!e.data || e.data.bilan !== 'cadre') return;
        if (window.COUPE !== null && window.COUPE !== undefined && window.IMAGES >= window.COUPE) e.stopImmediatePropagation(); else window.IMAGES++; });
      Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
      // la règle du navigateur, avec l'état RÉEL d'activation de Chromium
      Object.defineProperty(navigator, 'share', { configurable: true, value: (d) => { const a = navigator.userActivation.isActive;
        window.LOG.push({ fichier: d.files[0].name, actif: a }); return a ? Promise.resolve() : Promise.reject(new DOMException('geste', 'NotAllowedError')); } });
    });
    await aller(b.page, vue(CAS[0][2]), 'muscle');
    const clic = async (l) => { const z = await l.boundingBox(); await b.page.mouse.click(z.x + z.width / 2, z.y + z.height / 2); };
    // Le menu ouvert retient l'écran : une personne qui hésite plus longtemps que l'écran ne dure garde ses deux boutons. (C'était aussi un échec au
    // hasard de ce banc : sur une machine lente, l'écran avançait entre les deux touchers et le second tombait dans le vide.)
    await clic(b.page.locator('#annee .partage'));
    const etat = () => b.page.evaluate(() => ({ cur: window.ET.interne.etat().cur, prog: window.ET.interne.etat().prog, menu: !document.querySelector('#annee .menu-partage').hidden }));
    await new Promise((ok) => setTimeout(ok, 300));   // VOULU : l'ordre « pause » arrive à l'écran, son dernier message aussi
    const m0 = await etat();
    await new Promise((ok) => setTimeout(ok, 12000));   // VOULU : plus que la durée d'un écran ; l'absence d'avance se mesure par le temps laissé
    const m1 = await etat();
    verifier(m0.menu && m1.menu && m1.cur === m0.cur && Math.abs(m1.prog - m0.prog) < 0.02, 'le menu « Image / Vidéo » ouvert, l’écran attend : 12 s après, rien n’a bougé', JSON.stringify([m0, m1]));
    await clic(b.page.locator('#annee .partage'));
    const m2 = await b.page.waitForFunction((p) => { const e = window.ET.interne.etat(); return !e.paused && (e.prog > p[1] + 0.03 || e.cur !== p[0]); }, [m1.cur, m1.prog], { timeout: 15000 }).then(() => true, () => false);
    verifier(m2, 'le menu refermé, l’écran repart d’où il était', JSON.stringify(await etat()));
    // Le carnet : tout ce que le bouton a dit et ce que l'enregistreur a rendu, noté par la page elle-même (une lecture toutes les 100 ms rate un mot
    // sur une machine lente). `rate` : l'appareil n'arrive pas à filmer, l'enregistreur ne rend rien.
    const carnet = () => b.page.evaluate(() => {
      const b0 = document.querySelector('#annee .partage'), t0 = performance.now(); window.CARNET = [];
      const noter = (quoi) => window.CARNET.push({ a: Math.round(performance.now() - t0), quoi });
      new MutationObserver(() => noter(b0.textContent)).observe(b0, { childList: true });
      // Les images de l'écran 3D, et les dessins de la page (indépendants de l'app).
      window.IMAGES = 0; window.DESSINS = [];
      if (window.VraiRec) return;
      const dessin = (t) => { window.DESSINS.push(t); requestAnimationFrame(dessin); }; requestAnimationFrame(dessin);
      window.VraiRec = window.MediaRecorder;
      window.MediaRecorder = class extends window.VraiRec {
        constructor(...a) { super(...a); this.addEventListener('dataavailable', (e) => { if (window.RATE) e.stopImmediatePropagation(); window.CARNET.push({ quoi: '(' + e.data.size + ' octets)' }); }); }
      };
    });
    const dits = (l) => l.map((x) => x.quoi + (x.a === undefined ? '' : ' à ' + x.a + ' ms')).join(' → ');
    const libelle = b.page.locator('#annee .partage');
    const filmer = async () => {
      await aller(b.page, vue(CAS[0][2]), 'muscle');
      await carnet();
      await clic(b.page.locator('#annee .partage'));
      await clic(b.page.locator('#annee .menu-partage button').nth(1));
      // AUCUN `evaluate` pendant l'enregistrement : Playwright y pose une activation, et le banc ne prouverait plus rien.
      let dit = '';
      for (let i = 0; i < 450 && !/envoyer|impossible/.test(dit); i++) { await new Promise((ok) => setTimeout(ok, 100)); dit = await libelle.textContent(); }
      return { dit, lire: () => b.page.evaluate(() => { const d = window.DESSINS, s = (d[d.length - 1] - d[0]) / 1000;
        return { carnet: window.CARNET, images: window.IMAGES, parSeconde: Math.round(d.length / s * 10) / 10, trou: Math.round(d.reduce((m, t, i) => Math.max(m, i ? t - d[i - 1] : 0), 0)) }; }) };
    };
    const mesure = (r) => dits(r.carnet) + ' · ' + r.images + ' images, ' + r.parSeconde + ' dessins par seconde, trou ' + r.trou + ' ms';
    // Un échec ici est un défaut de l'app, même quand la page semble figée : l'enregistrement parti avant la première image dessinée donnait 0 octet sur
    // presque toutes les machines de GitHub, et passait pour une machine en panne (specs/deltas/2026-12-23-video-qui-se-fige.md).
    const clip = await filmer(), prete = /prête/.test(clip.dit);
    verifier(prete, 'l’enregistrement fini, le bouton propose d’envoyer', prete || mesure(await clip.lire()));
    await clic(libelle);
    await new Promise((ok) => setTimeout(ok, 400));
    const log = await b.page.evaluate(() => window.LOG);
    verifier(log.length === 1 && log[0].actif && /\.(mp4|webm)$/.test(log[0].fichier), 'la feuille de partage s’ouvre UNE fois, dans le toucher, avec la vidéo', JSON.stringify(log));

    // L'écran 3D cesse de donner ses images : la vidéo serait une photo. Elle n'est jamais annoncée « prête », et la personne n'attend pas sans fin.
    for (const [apres, nom] of [[3, 'les images s’arrêtent en route'], [0, 'aucune image n’arrive']]) {
      await b.page.evaluate((n) => { window.COUPE = n; }, apres);
      await filmer();
      await b.page.waitForFunction(() => window.CARNET.some((x) => x.quoi === 'Vidéo impossible'), null, { timeout: 30000 }).catch(() => {});
      const g = await b.page.evaluate(() => window.CARNET);
      verifier(g.some((x) => x.quoi === 'Vidéo impossible') && !g.some((x) => /prête/.test(x.quoi)), nom + ' : « Vidéo impossible », jamais une vidéo figée', dits(g));
    }
    await b.page.evaluate(() => { window.COUPE = null; });

    // L'appareil n'arrive pas à filmer : la personne le LIT. L'écran qui repart effaçait le mot dans l'instant.
    await b.page.evaluate(() => { window.RATE = true; });
    await aller(b.page, vue(CAS[0][2]), 'muscle');
    await carnet();
    await clic(b.page.locator('#annee .partage'));
    await clic(b.page.locator('#annee .menu-partage button').nth(1));
    await b.page.waitForFunction(() => window.CARNET.length > 2 && window.CARNET[window.CARNET.length - 1].quoi === 'Partager', null, { timeout: 60000 }).catch(() => {});
    const c = await b.page.evaluate(() => window.CARNET), im = c.findIndex((x) => x.quoi === 'Vidéo impossible'), ap = c[im + 1];
    verifier(im >= 0 && ap && ap.quoi === 'Partager' && ap.a - c[im].a >= 1500, 'l’appareil n’arrive pas à filmer : « Vidéo impossible » reste lisible', dits(c));
    await b.nav.close();
  } catch (e) { verifier(false, '[exception] ' + e.message.split('\n')[0]); }
  serveur.close();
  console.log('\n' + (ko ? '❌ ' + ko + ' contrôle(s) en échec' : '✅ tout passe') + ' · contrôles · bilan-annee');
  process.exit(ko ? 1 : 0);
})();
