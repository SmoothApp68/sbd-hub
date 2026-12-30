/** @jest-environment node */
//
// 26/12/2026 — LES ÉPAULES AU BUT FORME. Avant : aucun programme Forme n'avait une série pour le côté de l'épaule, et la carte de l'accueil en faisait un manque de la personne.
// (1) Le programme en porte une place, facultative : elle saute entière quand la séance dépasse la durée choisie. (2) La carte dit que c'est le programme, et propose de le corriger
// seulement quand le coach peut le faire.
const H = require('./helpers-equilibres.js');
const { Eq, construire, entree, routine } = H;
require('../../v2/js/construction-par-cibles.js');
const C = require('../../v2/js/construction.js');
const G = global.THGenerateur, Mo = global.THMoteur;
const REEL = require('./fixtures/catalogue-reel-extrait.json');
const cat = global.THModele.indexerExercices(REEL);

const FORME = { objectif: 'forme', famille: true, jours: 2, anciennete: 'moins_1_an', materiel: 'salle_complete', plus65: null, faits: {}, priorites: [], ecartes: [], cible: null };
const structureDe = (rt) => Mo.structureDeRoutine(rt.exercices.map((l) => ({ exercise_slug: l.exercise_slug, groupe_superset: l.groupe_superset === undefined ? null : l.groupe_superset,
  repos_cible_s: null, series: Array.from({ length: l.series }, () => ({ type: 'travail' })) })), cat);
const batir = (o, cible) => {
  const e = Object.assign({}, FORME, o, { cible: cible || null });
  return C.construireLeProgramme(cat, e, { cible: cible || null, priorites: e.priorites, catalogue: cat, structureDe, refusPaires: [], Generateur: G, Moteur: Mo });
};
const lateral = (l) => (cat[l.exercise_slug].muscles_primaires || []).indexOf('deltoide_lateral') >= 0;
const epaules = (rt) => rt.exercices.filter(lateral);
const seriesDe = (rt) => rt.exercices.reduce((n, l) => n + l.series, 0);

describe('le programme Forme travaille le côté de l’épaule', () => {
  [['moins_1_an', null], ['1_a_3_ans', null], ['moins_1_an', true]].forEach(([anciennete, plus65]) => [2, 3, 4, 5, 6].forEach((jours) => {
    test(jours + ' séances, ' + anciennete + (plus65 ? ', 65 ans et plus' : '') + ' : une seule fois dans la semaine, deux séries', () => {
      const p = batir({ anciennete, plus65, jours });
      const l = [].concat(...p.map(epaules));
      expect(l.map((x) => x.series)).toEqual([2]);
    });
  }));
  test('au débutant, la machine ; l’exercice n’est pas dans la séance du tirage vertical, et deux poussées ne se suivent pas', () => {
    const [a, b] = batir({});
    expect(epaules(a)).toEqual([]);
    expect(epaules(b).map((l) => l.exercise_slug)).toEqual(['presse_epaules_assis_machine']);
    const motifs = b.exercices.map((l) => l.motif);
    expect(motifs[motifs.indexOf('forme_epaules') - 1]).not.toBe('forme_poussee');
  });
  test('⚠️ les formats haut / bas aussi', () => {
    ['forme_haut_bas_2', 'forme_haut_bas_corps_3', 'forme_prefere_haut_3', 'forme_prefere_bas_3'].forEach((format) => {
      const p = batir({ anciennete: '1_a_3_ans', jours: Number(format.slice(-1)), format });
      expect([].concat(...p.map(epaules)).length).toBeGreaterThan(0);
    });
  });
  test('⚠️ à quatre séances, elle va à la séance qui avait le moins de séries', () => {
    const p = batir({ jours: 4 }), i = p.findIndex((rt) => epaules(rt).length > 0);
    const sans = p.map((rt) => seriesDe(rt) - epaules(rt).reduce((n, l) => n + l.series, 0));
    expect(sans[i]).toBe(Math.min(...sans));
  });
});

describe('le temps choisi gagne', () => {
  const minutes = (rt) => Mo.dureeEstimee(structureDe(rt), null) / 60;
  test('⚠️ la séance déborde : la place saute entière, et aucun autre exercice ne perd une série à cause d’elle', () => {
    const entier = batir({}), court = batir({}, 30);
    expect(minutes(entier[1])).toBeGreaterThan(30);
    expect(minutes(court[1])).toBeLessThanOrEqual(30);
    expect(epaules(court[1])).toEqual([]);
    const autres = (rt) => rt.exercices.filter((l) => !lateral(l)).map((l) => l.exercise_slug + ' ' + l.series);
    expect(autres(court[1])).toEqual(autres(entier[1]));
  });
  test('⚠️ elle ne fait enchaîner personne : à 45 min chez soi, les autres exercices restent en séries classiques', () => {
    const p = batir({ anciennete: '1_a_3_ans', materiel: 'maison_minimal' }, 45);
    expect([].concat(...p.map((rt) => rt.exercices)).filter((l) => l.groupe_superset !== null && l.groupe_superset !== undefined && !lateral(l)).length).toBe(0);
  });
  test('⚠️ « épaules » en priorité : la priorité s’en charge seule, la place facultative ne s’ajoute pas', () => {
    [null, 30, 45, 60].forEach((cible) => {
      const p = batir({ priorites: ['epaules'], anciennete: '1_a_3_ans' }, cible);
      expect([].concat(...p.map((rt) => rt.exercices)).filter((l) => l.motif === 'forme_epaules')).toEqual([]);
      expect([].concat(...p.map(epaules)).length).toBeGreaterThan(0);
    });
  });
  test('⚠️ choisir « épaules » n’en donne jamais moins que ne rien choisir', () => {
    [null, true].forEach((plus65) => ['moins_1_an', '1_a_3_ans'].forEach((anciennete) => [[2, null], [2, 60], [3, null], [3, 60], [4, null], [5, null], [6, null]].forEach(([jours, cible]) => {
      const n = (priorites) => [].concat(...batir({ plus65, anciennete, jours, priorites }, cible).map(epaules)).reduce((t, l) => t + l.series, 0);
      expect(n(['epaules'])).toBeGreaterThanOrEqual(n([]));
    })));
  });
  test('elle tient : elle reste', () => { const b = minutes(batir({})[1]); expect(epaules(batir({}, Math.ceil(b) + 1)[1]).length).toBe(1); });
});

describe('la carte « un muscle sans série »', () => {
  const TOUT = { developpe_couche_barre: 4, rowing_barre: 4, squat_barre: 3, souleve_de_terre_roumain: 3, leg_curl: 2, hip_thrust: 2, oiseau: 2, curl: 2, extension_triceps: 2 };
  const sem = () => { const s = {}; for (let i = 0; i < 20; i++) s[i] = [{ routine: 'r-a', exos: TOUT }]; return s; };
  const refait = (slug) => () => [{ nom: 'A', exercices: [{ exercise_slug: slug, series: 2 }] }];
  const analyse = (exos, extra) => Eq.analyser(entree(construire(sem()), Object.assign({ routines: [routine('r-a', 'A', exos)], programmeDuCoach: true }, extra)));
  const zero = (l) => l.filter((c) => c.kind === 'zero' && c.muscle === 'deltoide_lateral')[0] || null;
  const corriger = (c) => (c.propositions || []).some((p) => p.type === 'corriger');

  test('⚠️ le programme du coach n’en prévoit pas : la phrase parle du programme, jamais de la personne, et propose de corriger', () => {
    const c = zero(analyse(TOUT, { refait: refait('elevations_laterales') }).cartes);
    expect(c.fait).toBe('Ton programme ne prévoit aucune série pour le côté de l’épaule.');
    expect(corriger(c)).toBe(true);
  });
  test('⚠️ le coach, de zéro, n’en mettrait pas non plus (temps, matériel, but) : pas de carte, mais le fait reste, et « Aucun » ne s’affiche pas', () => {
    const a = analyse(TOUT, { neuf: refait('curl'), refait: refait('curl') });
    expect(zero(a.cartes)).toBeNull();
    expect(zero(a.constats).fait).toBe('Ton programme ne prévoit aucune série pour le côté de l’épaule.');
    expect(a.calmes.some((x) => x.kind === 'zero')).toBe(false);
  });
  test('⚠️ la personne a retiré l’exercice elle-même : le programme neuf l’a, la carte parle ; le bouton seulement si « Je corrige » le remettrait', () => {
    const c = zero(analyse(TOUT, { neuf: refait('elevations_laterales'), refait: refait('curl') }).cartes);
    expect(c.fait).toBe('Ton programme ne prévoit aucune série pour le côté de l’épaule.');
    expect(corriger(c)).toBe(false);
    expect(corriger(zero(analyse(TOUT, { neuf: refait('elevations_laterales'), refait: refait('elevations_laterales') }).cartes))).toBe(true);
  });
  test('rien à lire (catalogue absent, erreur) : on ne sait pas, donc la carte parle, sans bouton', () => {
    [() => null, undefined, () => { throw new Error('x'); }].forEach((f) => {
      const c = zero(analyse(TOUT, { neuf: f, refait: f }).cartes);
      expect(c).not.toBeNull();
      expect(corriger(c)).toBe(false);
    });
  });
  test('prévu et jamais fait : la carte d’avant, mot pour mot', () => {
    const c = zero(analyse(Object.assign({ elevations_laterales: 3 }, TOUT), { refait: refait('elevations_laterales') }).cartes);
    expect(c.fait).toMatch(/^0 série pour le côté de l’épaule sur tes 4 dernières semaines d’entraînement/);
    expect(corriger(c)).toBe(false);
  });
  test('ses propres routines, sans programme du coach : rien ne change', () => {
    const c = zero(analyse(TOUT, { programmeDuCoach: false, refait: refait('elevations_laterales') }).cartes);
    expect(c.fait).toMatch(/^0 série pour le côté de l’épaule/);
    expect(corriger(c)).toBe(false);
  });
});
