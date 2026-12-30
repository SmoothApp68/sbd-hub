/** @jest-environment node */
//
// 232 — LA FICHE D'UN EXERCICE RAPIDE : le contrat de l'exercice lu une fois par état des données, la chaîne des plafonds de
// l'habitude relue séance par séance, les dates lues une fois, et les records d'une séance qui partagent ce que les séries ont en
// commun. Les résultats ne changent pas : ce test charge le moteur, le modèle et les faits D'AVANT (git, le commit parent du
// chantier) dans un contexte à part et compare, sur des historiques tirés.

process.env.TZ = 'Europe/Paris';
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process');

const RACINE = path.join(__dirname, '..', '..');
const FICHIERS = ['modele', 'semaine', 'periode', 'bilan', 'profil', 'palier', 'moteur', 'seance', 'faits'];
const AVANT_232 = '4950551e';   // main avant le chantier 232

// 255 (06/11/2026) — le report de zone compte désormais la réserve (visée et notée) : une règle VOULUE, hors du périmètre de 232. L'ANCIEN
// moteur la reçoit donc à l'identique (trois remplacements exacts, qui échouent bruyamment si le texte d'avant change), pour que ce test
// continue de ne comparer QUE la vitesse du chantier 232.
// 255 bis (06/11/2026) : le report a gagné les gros crans, la plus petite réserve notée et la salle ; l'ancien moteur reçoit donc les
// TROIS fonctions du report telles que la version courante les écrit (extraites de son source), plus les appels.
const FONCTIONS_255 = ['reportDeZone', 'chargesDeTravail', 'reportSur'];
// 23/12/2026 — `chargesDeTravail` lit le niveau d'une séance par `niveauDeLaSeance` (au poids du corps, la première série) : l'ancien moteur la reçoit avec elle.
const AIDES_DE_LECTURE = ['niveauDeLaSeance'];
function fonction255(src, nom) {
  const i = src.indexOf('  function ' + nom + '(');
  if (i === -1) throw new Error('255 : « function ' + nom + ' » introuvable');
  const j = src.indexOf('\n  }\n', i);
  return { i, j: j + 5, texte: src.slice(i, j + 5) };
}
const RAPIECES_255 = [
  ['var report = reportSur(seances, avant, consigne.zone, zone, equipement);', 'var report = reportSur(seances, avant, consigne.zone, zone, equipement, (options || {}).reglage, (options || {}).salle || null, true);'],
  ['var r = reportSur(seances, avant, zoneAvant, consigne.zone, o.equipement);', 'var r = reportSur(seances, avant, zoneAvant, consigne.zone, o.equipement, o.reglage, o.salle || null);'],
  ['depuis: { date: r.depuis.debut, palier: r.depuis.palier, niveau: r.depuis.niveau },',
    'depuis: r.depuis.reserve === null || r.depuis.reserve === undefined ? { date: r.depuis.debut, palier: r.depuis.palier, niveau: r.depuis.niveau } : { date: r.depuis.debut, palier: r.depuis.palier, niveau: r.depuis.niveau, reserve: r.depuis.reserve },'],
  ['{ equipement: o.equipement, salle: salle }),', '{ equipement: o.equipement, salle: salle, reglage: o.reglage }),'],
  // 12/12/2026 — le plafond d'un saut de plusieurs crans passe de 15 à 10 % pour tous : une règle VOULUE, hors du périmètre de 232 (comme le report de la 255) ; l'ancien moteur la reçoit à l'identique.
  ['var PLAFOND_SAUT = 0.15;', 'var PLAFOND_SAUT = 0.10;'],
  // 23/12/2026 (MOT1-5) — la charge d'habitude suit le même plafond de saut que la préconisation : une règle VOULUE, hors du périmètre de 232.
  ['if (plusPetite !== null) retenue = { charge: plusPetite,', 'if (plusPetite !== null && auCentieme(plusPetite) <= auCentieme(palier * (1 + PLAFOND_SAUT))) retenue = { charge: plusPetite,'],
  // Q34 (02/12/2026) — au-delà des reps de `eligibilite1RM`, le report rend `{ calage: true }` ; 23/12/2026 (MOT3-1) : la recherche part de la dernière charge tenue.
  ['if (r === null) return null;\n    var f = consigne.fondement || {};', 'if (r === null) return null; if (r.calage === true) { var zV = zoneParCle(consigne.zone), dn = nombre(r.depuis.niveau), dr = nombre(r.depuis.reserve);' +
    ' return { etat: \'silence\', raison: \'premiere_fois\', fondement: { rouvert: { verdict: dn < zV.bas ? \'trop_lourde\' : \'inconnue\', charge: nombre(r.depuis.palier), reps: dn, reserve: dr, fine: null, tenue: null, echec: null, zone: zV.cle, vise: Math.round((zV.bas + zV.haut) / 2) } } }; }\n    var f = consigne.fondement || {};'],
  // « Une seule garde » (19/11/2026, C-3) — le fondement du report écrit la réserve visée qu'il a utilisée (relue par I143).
  ['ligne: origineDeLaLigne(o.ligneDeZone) };', 'ligne: origineDeLaLigne(o.ligneDeZone) }; if (r.reserve !== null && r.reserve !== undefined) fondement.report.reserve = r.reserve;'],
  // 14/12/2026 (RÉSERVE UNIQUE, `PRUDENCE.reserve`) : le réglage ne change plus la réserve visée (Franc −1 et Prudent +1 retirés) et l'écart de la ligne de test
  // ne vaut qu'en Lourd et en Mix : une règle VOULUE, hors du périmètre de 232 ; l'ancien moteur la reçoit à l'identique.
  ["    if (x.reglage === 'prudent' && z !== 'lourd' && z !== 'mix') v += 1;\n    else if (x.reglage === 'franc') v -= 1;\n    if (role === 'test' || role === 'haut') v -= 1;", "    if ((role === 'test' || role === 'haut') && (z === 'lourd' || z === 'mix')) v -= 1;"],
  // 13/12/2026 (règle 3, QUATRE ZONES 3-5 · 6-8 · 9-12 · 13-20, `volume` lu hypertrophie) : une règle VOULUE, hors du périmètre de 232 ; l'ancien moteur la reçoit
  // à l'identique (remplacements exacts : la table, le rangement, la réserve de la table, l'alias et ses trois lecteurs).
  ["    { cle: 'hypertrophie',   libelle: 'Hypertrophie',   bas: 8,  haut: 10 },\n    { cle: 'volume',         libelle: 'Volume',         bas: 10, haut: 12 },\n    { cle: 'series_longues', libelle: 'Séries longues', bas: 15, haut: 20 }\n  ];",
    "    { cle: 'hypertrophie',   libelle: 'Hypertrophie',   bas: 9,  haut: 12 },\n    { cle: 'series_longues', libelle: 'Séries longues', bas: 13, haut: 20 }\n  ];\n  var ALIAS_DE_ZONE = { volume: 'hypertrophie' };"],
  ["    { jusqua: 7,        cle: 'mix' },\n    { jusqua: 9,        cle: 'hypertrophie' },\n    { jusqua: 12,       cle: 'volume' },\n", "    { jusqua: 8,        cle: 'mix' },\n    { jusqua: 12,       cle: 'hypertrophie' },\n"],
  ['  function zoneParCle(cle) {\n', '  function zoneParCle(cle) {\n    if (Object.prototype.hasOwnProperty.call(ALIAS_DE_ZONE, cle)) cle = ALIAS_DE_ZONE[cle];\n'],
  ['hypertrophie: 1, volume: 1, series_longues: 1 };', 'hypertrophie: 1, series_longues: 1 };'],
  ["    if (z === null || !Object.prototype.hasOwnProperty.call(RESERVE_NORMALE, z)) return null;", "    if (z !== null && Object.prototype.hasOwnProperty.call(ALIAS_DE_ZONE, z)) z = ALIAS_DE_ZONE[z];\n    if (z === null || !Object.prototype.hasOwnProperty.call(RESERVE_NORMALE, z)) return null;"]
];
function lireAncien(nom) {
  let src = cp.execFileSync('git', ['show', AVANT_232 + ':v2/js/' + nom + '.js'], { cwd: RACINE, maxBuffer: 64 * 1024 * 1024 }).toString('utf8');
  if (nom === 'moteur') {
    const courant = fs.readFileSync(path.join(RACINE, 'v2/js/moteur.js'), 'utf8');
    FONCTIONS_255.forEach((f) => { const o = fonction255(src, f), n = fonction255(courant, f); src = src.slice(0, o.i) + n.texte + src.slice(o.j); });
    // 25/12/2026 — `niveauDeLaSeance` et `reportDeZone` demandent `auPoidsDuCorps` et `estUneCharge` (la presse inclinée, où 0 est une charge) ; les exercices tirés ici n'ont pas ce plateau : 0 y est le poids du corps.
    src = src.replace('  function chargesDeTravail(', '  function auPoidsDuCorps(P) { return nombre(P) === 0; }\n  function estLest(eq) { return eq === EQUIPEMENT_LEST; }\n  function estUneCharge(kg) { return nombre(kg) > 0; }\n' + AIDES_DE_LECTURE.map((f) => fonction255(courant, f).texte).join('') + '  function chargesDeTravail(');
    // Q34 (02/12/2026) — le `Modele` d'avant 232 n'a pas `modeDeReps` : la borne de l'éligibilité (1 à 10 reps, I170) est posée en clair sur la copie d'avant, qui ne sert qu'à comparer.
    src = src.replace('Modele().modeDeReps(n) === null) return', '!(n >= 1 && n <= 10)) return');
    const gros = courant.slice(courant.indexOf('  // 255 bis — au-dessus de cette perte'), courant.indexOf('  function reportDeZone(o) {'));
    // « Une seule garde » (19/11/2026, C-3) — le report lit la réserve AFFICHÉE (`reserveAffichee`, absente d'avant 232) : ce test ne passe jamais
    // `protegee`, l'affichée y vaut donc la table (`reserveVisee`, présente avant 232).
    src = src.replace('  function reportDeZone(o) {', () => gros + '  function reportDeZone(o) {');
    if (src.indexOf('  function reserveAffichee(') === -1) {
      src = src.replace('  function reportDeZone(o) {', () => '  function reserveAffichee(o) { return reserveVisee(o); }\n  function reportDeZone(o) {');
    }
    RAPIECES_255.forEach(([a, b]) => {
      if (src.indexOf(a) === -1) throw new Error('255 : le moteur d\'avant 232 ne contient plus « ' + a + ' »');
      src = src.replace(a, () => b);
    });
  }
  return src;
}
function charger(source) {
  const bac = {}; bac.self = bac; bac.console = console; bac.globalThis = bac;
  vm.createContext(bac);
  FICHIERS.forEach((nom) => vm.runInContext(source(nom), bac, { filename: nom + '.js' }));
  return bac;
}
let ANCIEN = null, NOUVEAU = null, ERREUR_ANCIEN = null, ERREUR_NOUVEAU = null;
try {
  ANCIEN = charger(lireAncien);
} catch (e) { ERREUR_ANCIEN = e; }
// 25/11/2026 (« Les chutes », MOTEUR §9.2 ter) — le plancher de la dernière série est une règle VOULUE, hors du périmètre de 232 (comme le report de la 255) : le code actuel est chargé avec
// la règle COUPÉE (`plancherDesChutes: false`, remplacement exact qui échoue bruyamment si le texte change), pour que ce test ne compare QUE la vitesse du chantier 232.
// La règle a son propre test (`v2-chutes-plancher.test.js`).
function lireNouveau(nom) {
  const src = fs.readFileSync(path.join(RACINE, 'v2/js', nom + '.js'), 'utf8');
  if (nom !== 'moteur') return src;
  const a = 'plancherDesChutes: true });';
  if (src.split(a).length !== 2) throw new Error('« Les chutes » : « ' + a + ' » doit apparaître exactement une fois dans moteur.js');
  return src.replace(a, () => 'plancherDesChutes: false });');
}
try {
  NOUVEAU = charger(lireNouveau);
} catch (e) { ERREUR_NOUVEAU = e; }   // 243 : plus de saut silencieux — voir le beforeAll ci-dessous

let x = 232; const alea = () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; };
const JOUR = 86400000;

// Un historique tiré : un exercice principal, des séances aux formats variés (palier tenu ou non, échauffements, une série
// plus lourde seule, des douleurs, des séries « hors calcul ») + un second exercice pour les records.
function tirer(n) {
  const seances = [], series = [], parSeance = {}, groupes = [];
  let t = Date.parse('2025-09-01T17:00:00Z');
  let charge = 60 + Math.floor(alea() * 8) * 5;
  for (let i = 0; i < n; i++) {
    t += (1 + alea() * 5) * JOUR;
    const id = 'S' + i, debut = new Date(t).toISOString();
    if (alea() < 0.3) charge += 2.5;
    if (alea() < 0.05) charge -= 5;
    const format = alea();
    const reps = format < 0.35 ? 4 + Math.floor(alea() * 3) : format < 0.7 ? 7 + Math.floor(alea() * 3) : 10 + Math.floor(alea() * 5);
    const liste = [];
    const ns = 2 + Math.floor(alea() * 4);
    for (let k = 0; k < ns; k++) {
      const type = k === 0 && alea() < 0.25 ? 'echauffement' : 'travail';
      const s = { id: id + '-a' + k, session_id: id, rang: k, exercise_slug: 'exo-a', type_serie: type,
        charge_kg: type === 'echauffement' ? Math.round(charge * 0.5) : charge + (alea() < 0.15 ? 5 : 0),
        reps: Math.max(1, reps - (alea() < 0.3 ? Math.floor(alea() * 4) : 0)), rpe: alea() < 0.3 ? 7 + Math.floor(alea() * 3) : null,
        ressenti: null, validee_a: debut };
      if (alea() < 0.04) s.douleur = true;
      if (alea() < 0.03) s.hors_calcul = true;
      liste.push(s);
    }
    liste.push({ id: id + '-b0', session_id: id, rang: 9, exercise_slug: 'exo-b', type_serie: 'travail', charge_kg: 40 + Math.floor(i / 6) * 2.5, reps: 8 + Math.floor(alea() * 3), validee_a: debut });
    seances.push({ id, debut, fin: null });
    parSeance[id] = liste; liste.forEach((s) => series.push(s));
    groupes.push({ seance: { id, debut }, series: liste.filter((s) => s.exercise_slug === 'exo-a') });
  }
  return { seances: seances.slice().reverse(), series, parSeance, groupes: groupes.slice().reverse() };
}
function corpusDe(ctx, h) {
  const M = ctx.THModele;
  const catalogue = [{ slug: 'exo-a', nom: 'Exo A', mesure: 'charge_reps', equipement: 'barre', muscles_primaires: ['dos'] },
    { slug: 'exo-b', nom: 'Exo B', mesure: 'charge_reps', equipement: 'haltere', muscles_primaires: ['dos'] }];
  const index = M.indexerExercices(catalogue);
  return { seances: h.seances, series: h.series, exercices: catalogue, seriesDe: (id) => h.parSeance[id] || [], catalogue: () => index, journal: [] };
}
const copie = (v) => JSON.parse(JSON.stringify(v));
// PR 4a (« Les mots disent vrai ») : `fondement.sansMarge` est le marqueur NEUF que la ligne finale porte pour le verbe (MOTEUR §9.47) ; l'ancien code
// (232) ne le connaît pas ; et `libelles.gris` est la phrase que le verbe unique réécrit (« Une rep de plus. » devenue « Ta cible : 67,5 kg × 5. »
// devant une ligne qui ne monte pas). Ce test compare les chiffres et l'état de la consigne : ces deux clés sont écartées des deux côtés, rien d'autre.
// « Un seul formateur » (§9.51 quater) met l'espace insécable avant l'unité ; l'ANCIEN code écrit l'espace ordinaire — la comparaison est à l'espace près.
// 27/11/2026 (MOTEUR §9.54) : `nonLues` (les séances que le coach n'a pas lues, une explication) est écartée aussi, comme `vueJusqua` (la dernière séance que le calcul a vue, pour I280) : elles n'existent pas dans le code d'avant et ne touche aucun chiffre.
// 09/12/2026 (I283) : `compteur.pas`, le seuil de l'escalier, est un fait de plus de la même sorte (le code d'avant n'en a pas).
// 15/12/2026 — « J'ai mal » est retiré : `douleurs` (les débuts des séances marquées) et `reprise` (la carte de reprise) n'existent plus ; la neutralité des séries marquées reste. L'ancien moteur les rend encore : ces deux clés ne se comparent plus.
const dire = (v) => JSON.stringify(v, (k, x) => (k === 'douleurs' || k === 'reprise' || k === 'sansMarge' || k === 'niveau' || k === 'gris' || k === 'nonLues' || k === 'vueJusqua' ? undefined : (k === 'compteur' && x && typeof x === 'object' && 'pas' in x) ? Object.assign({}, x, { pas: undefined }) : typeof x === 'string' ? x.replace(/[\u00a0\u202f]/g, ' ') : x));

// 243 (inventaire du 04/11) : ce test comparait, sans bruit, à RIEN quand le commit d'avant (AVANT_232) manquait — une copie sans .git, ou
// le checkout superficiel de GitHub (profondeur 1, avant que les workflows ne demandent l'historique entier). Il échoue maintenant,
// bruyamment, et dit comment le réparer : jamais un `describe.skip` qui laisse croire que la comparaison a eu lieu.
describe('232 — la fiche d’un exercice : le même résultat, plus vite', () => {
  beforeAll(() => {
    if (ERREUR_NOUVEAU) throw new Error('232 : le code actuel (v2/js) ne se charge pas. Cause : ' + ERREUR_NOUVEAU.message);
    if (ERREUR_ANCIEN) {
      throw new Error('232 : le code d\u2019avant (commit ' + AVANT_232 + ') est illisible, la comparaison ne peut pas avoir lieu. ' +
        'Il faut l\u2019historique git complet (`git fetch --unshallow`, ou `fetch-depth: 0` au checkout). Cause : ' + ERREUR_ANCIEN.message);
    }
  });
  test('60 historiques tirés : le contrat, la consigne et les charges de travail sont ceux d’avant, sur chaque préfixe', () => {
    let consignes = 0, paliers = 0, sansPalier = 0;
    for (let essai = 0; essai < 60; essai++) {
      const h = tirer(8 + Math.floor(alea() * 60));
      const options = { mesure: 'charge_reps', reglage: ['normal', 'franc', 'prudent'][essai % 3], equipement: 'barre', intention: 'progresser',
        debutant: essai % 4 === 0, prudence: essai % 5 === 0 ? { plafond: 5, unCran: true, raison: 'age' } : undefined };
      const optsC = { reglage: options.reglage, equipement: 'barre', correction: null, salle: null };
      // Plusieurs fois de suite, comme la fiche (consigne puis charges de travail), et sur des préfixes qui grandissent :
      // le mémo ne doit jamais servir un contrat périmé.
      [Math.ceil(h.groupes.length / 3), Math.ceil(h.groupes.length / 2), h.groupes.length, h.groupes.length].forEach((m) => {
        const g = copie(h.groupes.slice(h.groupes.length - m));
        const avant = new Date(Date.parse(h.groupes[0].seance.debut) + JOUR).toISOString();
        const a = ANCIEN.THMoteur.consigneDExercice(copie(g), undefined, avant, copie(options));
        const b = NOUVEAU.THMoteur.consigneDExercice(copie(g), undefined, avant, copie(options));
        // 16/11/2026 — la reprise longue AU BAS DE LA ZONE (MOTEUR §9.9) est une règle VOULUE, hors du périmètre de 232 : seule la ligne (et sa marque, ses phrases)
        // change ; l'état, la zone, le palier et le niveau restent ceux d'avant.
        const marquee = b && b.consigne && b.consigne.fondement && b.consigne.fondement.reprisePlancher;
        if (marquee) {
          expect(a && a.consigne && a.consigne.etat).toBe('reprise_longue');
          ['etat', 'zone', 'palier', 'niveau', 'n'].forEach((k) => expect(b.consigne[k]).toEqual(a.consigne[k]));
          expect(b.consigne.ligne.vise).toBe(NOUVEAU.THMoteur.zoneParCle(b.consigne.zone).bas);
        } else if (b && b.consigne && b.consigne.fondement && b.consigne.fondement.rateDePeu) {
          // 17/12/2026 (I273, le mauvais jour) — une séance ratée de peu est relue : règle VOULUE, hors du périmètre de 232 ; le moteur d'avant lisait son palier plus bas. Les
          // invariants de la règle (jamais pour un débutant ni « Me ménager », la charge reçue gardée, une progression ou un test) sont vérifiés ici, le détail dans `v2-rate-de-peu`.
          const r = b.consigne.fondement.rateDePeu;
          expect(options.debutant).toBe(false);
          expect(options.reglage).not.toBe('prudent');
          expect(['progression', 'test_propose']).toContain(b.consigne.etat);
          expect(b.consigne.palier).toBe(r.charge);
          expect(r.reps).toBeLessThan(r.visees);
        } else if (b && b.consigne && b.consigne.fondement && b.consigne.fondement.rouvert) {
          // 23/12/2026 (MOTEUR « la charge trouvée ») — la recherche de charge d'un DÉBUTANT se rouvre : règle VOULUE, hors du périmètre de 232 ; jamais un autre profil, toujours `silence/premiere_fois`.
          expect(options.debutant).toBe(true);
          expect(b.consigne.etat).toBe('silence');
          expect(b.consigne.raison).toBe('premiere_fois');
          expect(['trop_legere', 'trop_lourde', 'inconnue']).toContain(b.consigne.fondement.rouvert.verdict);
        } else if (b && b.consigne && NOUVEAU.THMoteur.monteeDe(b.consigne) !== null) {
          // 27/12/2026 — la charge nouvelle se pose sur TOUTES les séries (specs/deltas/2026-12-27-charge-nouvelle-des-la-premiere-serie.md) : règle VOULUE, hors du périmètre de 232.
          // Le moteur d'avant y posait une série d'essai : même zone, même charge de travail, même niveau, même charge essayée.
          expect(b.consigne.etat).toBe('progression');
          expect(a.consigne.haut).not.toBeNull();
          ['zone', 'palier', 'niveau', 'n'].forEach((k) => expect([k, b.consigne[k]]).toEqual([k, a.consigne[k]]));
          expect(b.consigne.ligne.charge).toBe(a.consigne.haut.charge);
        } else if (b && b.consigne && b.consigne.fondement && b.consigne.fondement.recul && b.consigne.fondement.recul.cause === 'montee') {
          // Même règle : la première série n'a pas tenu la charge nouvelle, on repart de celle d'avant.
          ['zone', 'palier', 'n'].forEach((k) => expect([k, b.consigne[k]]).toEqual([k, a.consigne[k]]));
          expect(b.consigne.ligne.charge).toBe(b.consigne.fondement.recul.vers);
          expect(b.consigne.ligne.charge).toBeLessThan(b.consigne.palier);
        } else {
          // 17/12/2026 (I273) — une séance ratée de peu, plus ANCIENNE que la dernière, est relue elle aussi : l'habitude de reps (la médiane des reps au palier) la compte pour ce
          // qu'elle a tenu. Seule cette clé peut différer, et elle ne se lit que d'une consigne dont le reste est celui d'avant.
          const sansHabitude = (x) => dire(x).replace(/"habitude":\{[^}]*\}/g, '"habitude":0');
          expect(sansHabitude(b)).toBe(sansHabitude(a));
        }
        expect(dire(NOUVEAU.THMoteur.chargesDeTravailDe(copie(g), undefined, optsC)))
          .toBe(dire(ANCIEN.THMoteur.chargesDeTravailDe(copie(g), undefined, optsC)));
        if (b && b.consigne) { consignes++; if (b.consigne.palier) paliers++; }
      });
      sansPalier += h.groupes.filter((g) => !g.series.some((s) => s.type_serie === 'travail' && s.reps >= 9)).length;
    }
    expect(consignes).toBeGreaterThan(100);
    expect(paliers).toBeGreaterThan(50);
    expect(sansPalier).toBeGreaterThan(100);   // la fixture rejoue vraiment des séances sans palier (le chemin de la consigne par séance)
  });

  test('records : les médailles de chaque séance et le drapeau des points sont ceux d’avant', () => {
    // 12/12/2026 — LA RÈGLE DES MÉDAILLES A CHANGÉ POUR TOUT L'HISTORIQUE (or / argent / bronze, une par exercice et par séance, plus de
    // `volume_seance`) : le code d'avant 232 ne dit plus ce que le code d'aujourd'hui dit, par décision. Ce qui reste de la promesse de
    // 232, c'est que ce que les séries d'une séance PARTAGENT (`options.partage`) ne change aucun résultat : `recordsDeLaSeance`
    // (qui partage) rend les mêmes records que `Modele.recordsBattus` appelé série par série SANS partage.
    let medailles = 0;
    for (let essai = 0; essai < 12; essai++) {
      const h = tirer(10 + Math.floor(alea() * 50));
      const FN = NOUVEAU.THFaits.creer(), Mo = NOUVEAU.THModele;
      const cn = corpusDe(NOUVEAU, h), index = cn.catalogue();
      const seances = FN.seancesAvecSeries(cn);
      seances.forEach((s) => {
        const b = FN.recordsDeLaSeance(cn, s);
        const direct = [];
        s.series.forEach((x, k) => {
          if (!x || !Mo.estTravail(x)) return;
          const histo = seances.map((y) => ({ id: y.id, debut: y.debut, series: y.series.filter((z) => z && z.exercise_slug === x.exercise_slug) }))
            .filter((y) => y.series.length);
          const se = { id: s.id, debut: s.debut, series: s.series };
          const r = Mo.recordsBattus(histo, se, k, Object.assign({}, Mo.optionsDeRecord(index[x.exercise_slug] || null))).records;
          if (r.length) direct.push({ serieId: x.id, records: r });
        });
        expect(dire(b.map((m) => ({ serieId: m.serieId, records: m.records })))).toBe(dire(direct));
        medailles += b.length;
      });
    }
    expect(medailles).toBeGreaterThan(10);
  });
});
