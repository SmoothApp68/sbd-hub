#!/usr/bin/env node
// tests/banc/tout.js — `npm test` et les quatre bancs, en même temps.
//
//   node tests/banc/tout.js                 npm test + banc des routines + banc du service worker
//                                           + banc de la création du profil (60-2b)
//                                           + banc de vitesse (231)
//                                           + banc d'écran de séance (complet, parallèle)
//   node tests/banc/tout.js --sequentiel    le banc d'écran en séquentiel (la référence)
//   node tests/banc/tout.js --sans-npm-test ne joue pas `npm test` : seul `bancs.yml` le pose, parce que le job `unit`
//                                           (test.yml) le joue déjà, sur le même commit, avec les mêmes tests. En local,
//                                           sans l'option, `npm test` reste joué ici.
//   node tests/banc/tout.js --sans-seance   ne joue pas le banc d'écran de séance : seul `bancs.yml` le pose, parce que ses jobs
//                                           « banc-seance » le jouent en entier, sur le même commit, sur d'autres machines (23/12/2026).
//   node tests/banc/tout.js --bilan bilan   le banc du bilan de l'année, seul ; `--bilan film` : le film de l'année, seul ; `--bilan autres` : tout
//                                           sauf eux. Seul `bancs.yml` le pose, pour les jouer sur trois machines ; sans l'option, tout est joué.
//
// Chacun sur son port, chacun dans son journal ; on attend les six, on dit
// lequel a échoué et où lire pourquoi. À lancer sur l'état COMMITÉ.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { prendre } = require('./verrou.js');

const RACINE = path.join(__dirname, '../..');

function lancer(nom, args, env) {
  return Promise.resolve().then(() => new Promise((ok) => {
    const journal = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'tout-')), nom.replace(/\W+/g, '-') + '.txt');
    const sortie = fs.openSync(journal, 'w');
    const debut = Date.now();
    const p = spawn(process.execPath, args, {
      cwd: RACINE, stdio: ['ignore', sortie, sortie],
      env: Object.assign({}, process.env, { BANC_PORT: '0' }, env || {})   // 168 : chaque banc demande son port au système
    });
    p.on('exit', (code) => {
      fs.closeSync(sortie);
      const texte = fs.readFileSync(journal, 'utf8');
      const fin = texte.split('\n').filter((l) => /tout passe|en échec|^Tests:|^Test Suites:|contrôles ·/.test(l)).slice(-3);
      ok({ nom, code, duree: Date.now() - debut, journal, fin, texte });
    });
  }));
}

// 26/12/2026 — UNE FILE, PAS UNE RUÉE. Les dix-huit bancs partaient ensemble : la première minute, quarante processus se disputaient les quatre
// cœurs d'une machine de CI, et une page qui dessine de la 3D sans carte graphique restait figée plus de 30 s (« page.click: Timeout »,
// deux PR sans rapport le même matin ; mesuré : charge 36, la vue montée, son bouton présent). Au plus `places` bancs à la fois ; dès que
// l'un finit, le suivant part. Les résultats gardent l'ordre de la liste. Six pour quatre cœurs : un banc passe une part de son temps à attendre
// l'écran. Mesuré sur GitHub, en entier : 18 à la fois 645 s et deux rouges, 6 à la fois 465 s (charge 14), 4 à la fois 654 s.
const PLACES = parseInt(process.env.BANC_PLACES, 10) || Math.max(2, Math.round(os.cpus().length * 1.5));
async function enFile(taches, places) {
  const resultats = new Array(taches.length);
  let suivante = 0;
  const place = async () => { while (suivante < taches.length) { const i = suivante++; resultats[i] = await taches[i](); } };
  await Promise.all(Array.from({ length: Math.min(places, taches.length) }, place));
  return resultats;
}

const LOTS = ['tout', 'autres', 'bilan', 'film'];
if (require.main === module) (async () => {
  await prendre();   // 168 : un seul banc à la fois ; les cinq lancés ici jouent sous ce verrou
  const seq = process.argv.indexOf('--sequentiel') >= 0;
  const sansJest = process.argv.indexOf('--sans-npm-test') >= 0;   // CI sans gaspillage : `unit` (test.yml) le joue déjà
  const sansSeance = process.argv.indexOf('--sans-seance') >= 0;   // bancs.yml : les jobs « banc-seance » le jouent déjà
  const lot = process.argv.indexOf('--bilan') >= 0 ? process.argv[process.argv.indexOf('--bilan') + 1] : 'tout';
  if (LOTS.indexOf(lot) < 0) { console.error('❌ --bilan attend « autres », « bilan » ou « film », reçu : ' + lot); process.exit(1); }
  const debut = Date.now();
  // 231 : le banc de vitesse MESURE du temps — il joue SEUL d'abord (cinq navigateurs à côté fausseraient la médiane), puis les autres en parallèle.
  // PR 4b (R-A, O12) : un 2e profil — un zéro rep toutes les 10 séances — joue seul lui aussi, juste après le premier.
  // 24/12/2026 : un 3e profil — trois arrêts dans l'année, « Oui » aux trois — seul aussi, à la suite (chaque « Oui » fait relire une reprise au coach).
  (lot === 'bilan' || lot === 'film' ? Promise.resolve([]) : lancer('banc de vitesse', [path.join(__dirname, 'vitesse.js')]).then((v1) => lancer('banc de vitesse (zéros)', [path.join(__dirname, 'vitesse.js'), '--zeros']).then((v2) => lancer('banc de vitesse (trois « Oui »)', [path.join(__dirname, 'vitesse.js'), '--oui']).then((v3) => [v1, v2, v3]))))
    // 23/12/2026 — « Ton année » en 3D : à la dernière image de chaque scène, le chiffre du bilan ; la vidéo s'envoie dans un toucher. SEUL aussi : il rend
    // de la 3D sans carte graphique et enregistre une vidéo en temps réel ; à côté de sept navigateurs, une scène dépassait son délai (PR 1133).
    .then((v) => lot === 'autres' || lot === 'film' ? v : lancer('banc du bilan de l’année', [path.join(__dirname, 'bilan-annee.js')]).then((b) => v.concat([b])))
    .then((v) => lot === 'autres' || lot === 'bilan' ? v : lancer('banc du film de l’année', [path.join(__dirname, 'film-annee.js')]).then((f) => v.concat([f])))
    .then((v) => lot === 'bilan' || lot === 'film' ? v : enFile((sansJest ? [] : [() => lancer('npm test', [path.join(RACINE, 'node_modules/jest/bin/jest.js')])]).concat([
    () => lancer('banc des routines', [path.join(__dirname, 'routines-ecran.js')]),
    () => lancer('banc du service worker', [path.join(__dirname, 'sw-navigation.js')]),
    () => lancer('banc de la création du profil', [path.join(__dirname, 'profil-creation.js')]),
    // 271 — l'animation du mouvement : montage, arrêt, un seul contexte WebGL sur 10 allers-retours, hors ligne, mouvement réduit
    () => lancer('banc du mouvement', [path.join(__dirname, 'mouvement.js')]),
    // 21/11/2026 — « Simplifier », pilote 3+1 : les cinq états de la tête d'un exercice, la hauteur gagnée
    () => lancer('banc de la tête 3+1', [path.join(__dirname, 'tete-3plus1.js')]),
    () => lancer('banc de la tête 3+1 (360 px)', [path.join(__dirname, 'tete-3plus1.js')], { LARGEUR: '360' }),
    // ECR-08 (03/12/2026) : les cibles au pouce, mesurées à 360 px (44 px les gestes, 48 px les lignes qui ouvrent une fiche)
    () => lancer('banc des cibles 44-48 (360 px)', [path.join(__dirname, 'cibles-44-48.js')]),
    // 23/12/2026 — le pouls d'une montre de papier, et le repos dans l'app Android (`enveloppe=3`)
    () => lancer('banc du pouls', [path.join(__dirname, 'pouls.js')]),
    () => lancer('banc du partage', [path.join(__dirname, 'partage.js')]),
    // 23/12/2026 — les cartes de reprise de l'accueil (les charges, puis les figures) et la séance qu'elles créent, l'horloge du navigateur avancée
    () => lancer('banc des cartes de reprise', [path.join(__dirname, 'reprise-ecran.js')]),
    // 25/12/2026 — l'inscription en trois blocs, jouée au doigt de la première question à l'aperçu du programme
    () => lancer('banc de l’inscription', [path.join(__dirname, 'inscription-ecran.js')]),
    () => lancer('banc de la page d’arrivée', [path.join(__dirname, 'arrivee-ecran.js')]),
    // 24/12/2026 — les essais guidés : la première séance d'un débutant, jouée au doigt jusqu'à la charge trouvée, et la barre vide trop lourde
    () => lancer('banc des essais guidés', [path.join(__dirname, 'essais-guides.js')]),
    () => lancer('banc de « Je tente mon max »', [path.join(__dirname, 'je-tente-mon-max.js')]),
    () => lancer('banc de la fin de séance et de l’éditeur', [path.join(__dirname, 'fin-et-editeur.js')]),
    () => lancer('banc des deux appareils', [path.join(__dirname, 'deux-appareils.js')]),
    () => lancer('banc de la séance proposée', [path.join(__dirname, 'seance-proposee.js')]),
    // 30/12/2026 — un côté après l'autre : la question, « soit 32 par bras », l'oubli de doubler
    () => lancer('banc d’un côté après l’autre', [path.join(__dirname, 'un-cote.js')]),
    () => lancer('banc des étirements', [path.join(__dirname, 'etirements.js')]),
    () => lancer('banc de la fiche des machines', [path.join(__dirname, 'fiche-machines.js')]),
    // 215 / 225 — deux bancs écrits puis jamais joués : feuilles (un seul « Fermer », la barre des disques) et activités ; les captures vont hors du dépôt
    () => lancer('banc des feuilles (215)', [path.join(__dirname, 'feuilles-215.js')]),
    () => lancer('banc des activités (225)', [path.join(__dirname, 'activites-225.js')], { CAPTURES_225: path.join(require('os').tmpdir(), 'captures-225') })
  ], sansSeance ? [] : [() => lancer('banc d’écran de séance', [path.join(__dirname, 'seance-rapide.js')].concat(seq ? ['--sequentiel'] : []))]), PLACES).then((r) => v.concat(r))).then((r) => {
    console.log('\n══ TOUT (sur l’état commité) ══');
    r.forEach((x) => {
      console.log('   ' + (x.code === 0 ? '✅' : '❌') + ' ' + x.nom + ' · ' + Math.round(x.duree / 1000) + ' s · ' +
        x.fin.join(' · ').replace(/\s+/g, ' ').trim() + (x.code === 0 ? '' : '\n        journal : ' + x.journal));
      // Un banc en échec SANS résumé (le processus est mort avant son bilan) : les 8 dernières lignes du journal disent pourquoi, dans le journal GitHub.
      if (x.code !== 0 && !x.fin.length) {
        console.log('        (aucun résumé — 8 dernières lignes du journal)');
        x.texte.split('\n').filter((l) => l.trim()).slice(-8).forEach((l) => console.log('        | ' + l));
      }
    });
    // 231 : un banc de vitesse en échec montre son tableau (geste / médiane / plafond) dans la sortie, donc dans le journal GitHub.
    r.filter((x) => x.code !== 0 && x.nom.indexOf('banc de vitesse') === 0).forEach((x) => {
      const i = x.texte.indexOf('══ VITESSE');
      console.log('\n' + (i >= 0 ? x.texte.slice(i) : x.texte.split('\n').slice(-40).join('\n')));
    });
    // CI-1 : un banc en échec nomme ce qui échoue (le test, le contrôle), pas seulement ses dernières lignes — sans quoi un échec
    // vert au rejeu (types H et I de l'étude du 16/11/2026) ne se range dans aucune cause. 20 lignes au plus par banc.
    r.filter((x) => x.code !== 0 && x.nom.indexOf('banc de vitesse') !== 0).forEach((x) => {
      const l = x.texte.split('\n').filter((t, i, tout) => /❌|✕|^FAIL |^\s+●.*›|\[exception\]/.test(t) ||
        [tout[i - 1], tout[i - 2]].some((avant) => /\[exception\]/.test(avant || ''))).slice(0, 20);   // les deux lignes d'après une exception disent quel clic s'est bloqué
      if (l.length) { console.log('\n   ' + x.nom + ' — ce qui échoue :'); l.forEach((t) => console.log('        ' + t.trim())); }
    });
    console.log('\n   ' + Math.round((Date.now() - debut) / 1000) + ' s au total');
    process.exit(r.every((x) => x.code === 0) ? 0 : 1);
  });
})();

module.exports = { enFile };
