/** @jest-environment node */
//
// 245 (F3) — L'ÉCHELLE DES POMPES ET LES TENUES DE STREET (MOTEUR §9.17 bis, §9.35, I133).
//   (a) le diamant et la prise serrée entrent dans l'échelle (18/12/2026 : plus de filtre « coude à ménager », la zone n'existe plus) ;
//   (b) depuis une aide, 0 rep stricte au premier essai : la marche d'en dessous tout de suite ;
//   (c) une tenue (mesure `temps`) n'est jamais la marche suivante ni celle d'en dessous d'un exercice en reps.

process.env.TZ = 'Europe/Paris';
global.self = global;

const Mo = require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
const M = require('../../v2/js/moteur.js');
const T = require('../../v2/js/plan.js');
const S = require('../../v2/js/seance.js');
require('../../v2/js/periode.js');
require('../../v2/js/semaine.js');
require('../../v2/js/bilan.js');
const Faits = require('../../v2/js/faits.js').creer();

const esp = (x) => String(x || '').replace(/[  ]/g, ' ');
const ex = (slug, rang, extra) => Object.assign({ slug, nom: slug, echelle: 'pompes', echelle_rang: rang, mesure: 'reps', charge: 'aucune', nature: 'force' }, extra || {});
// L'échelle future (migration de Claude.ai) : pompes au rang 3, déclinées et lestées au 4, prise serrée au 4, diamant au 5, archer au 6.
const INDEX = {
  pompes: ex('pompes', 3),
  pompes_declinees: ex('pompes_declinees', 4),
  pompes_prise_serree: ex('pompes_prise_serree', 4),
  pompes_diamant: ex('pompes_diamant', 5),
  pompes_archer: ex('pompes_archer', 6, { nature: 'habilete' }),
  // Les dips : une tenue au rang 1 (soutien), des reps ensuite.
  dips_torse: ex('dips_torse', 2, { echelle: 'dips_torse' }),
  dips_assistes: ex('dips_assistes', 1, { echelle: 'dips_torse', charge: 'assistance' }),
  soutien_barres_paralleles: ex('soutien_barres_paralleles', 1, { echelle: 'dips_torse', mesure: 'temps' })
};

describe('245 F3 (a) — prise serrée et diamant dans l’échelle des pompes', () => {
  test('la marche suivante des pompes : le rang 4 (déclinées et prise serrée), puis le diamant au rang 5', () => {
    expect(Mo.marcheSuivante(INDEX, 'pompes').cible.sort()).toEqual(['pompes_declinees', 'pompes_prise_serree']);
    expect(Mo.marcheSuivante(INDEX, 'pompes_declinees').cible).toEqual(['pompes_diamant']);
  });
  test('I133 : sur tout l’index, aucune marche d’une autre mesure', () => {
    expect(Mo.verifierI133(INDEX)).toEqual([]);
  });
});

describe('245 F3 (c) — une tenue n’est jamais proposée à un exercice en reps', () => {
  test('DISCRIMINANT — depuis une aide, la marche suivante des dips assistés est la stricte (jamais le soutien)', () => {
    expect(Mo.marcheSuivante(INDEX, 'dips_assistes').cible).toEqual(['dips_torse']);
  });
  test('DISCRIMINANT — la marche d’en dessous des dips n’est pas le soutien (une tenue)', () => {
    expect(Mo.marcheDEnDessous(INDEX, 'dips_torse').slug).toBe('dips_assistes');
    const sans = Object.assign({}, INDEX); delete sans.dips_assistes;
    expect(Mo.marcheDEnDessous(sans, 'dips_torse')).toBeNull();
  });
  test('un exercice en secondes garde ses propres marches (les figures)', () => {
    const fig = { a: ex('a', 1, { echelle: 'f', mesure: 'temps' }), b: ex('b', 2, { echelle: 'f', mesure: 'temps' }) };
    expect(Mo.marcheSuivante(fig, 'a').cible).toEqual(['b']);
    expect(Mo.marcheDEnDessous(fig, 'b').slug).toBe('a');
  });
  test('I133 — sur un index SANS marche assistée, le soutien (une tenue) n’est ni suivant ni « en dessous » des dips', () => {
    const sans = Object.assign({}, INDEX); delete sans.dips_assistes;
    expect(Mo.verifierI133(sans)).toEqual([]);
    expect(Mo.marcheDEnDessous(sans, 'dips_torse')).toBeNull();
    // une tenue au-dessus d'une marche en reps : jamais la suivante
    const haut = { a: ex('a', 1, { echelle: 'e' }), t: ex('t', 2, { echelle: 'e', mesure: 'temps' }) };
    expect(Mo.marcheSuivante(haut, 'a')).toBeNull();
    expect(Mo.verifierI133(haut)).toEqual([]);
  });
  test('DISCRIMINANT — I133 FAIT ÉCHOUER un catalogue incohérent : une entrée dont la clé et le slug divergent, le slug désignant une tenue', () => {
    // La clé 'dips_x' porte une entrée en reps (le filtre de mesure la laisse passer), mais son `slug` désigne 'soutien_x',
    // que le catalogue mesure en secondes : I133 relit chaque cible par son slug, indépendamment du filtre de `marcheSuivante`.
    const forge = {
      dips_torse: ex('dips_torse', 2, { echelle: 'dips_torse' }),
      dips_x: ex('soutien_x', 3, { echelle: 'dips_torse' }),
      soutien_x: ex('soutien_x', 3, { echelle: 'autre', mesure: 'temps' })
    };
    const erreurs = Mo.verifierI133(forge);
    expect(erreurs.length).toBeGreaterThan(0);
    expect(erreurs[0]).toMatch(/^I133 — dips_torse \(reps\) : la marche suivante soutien_x est mesurée en temps/);
    expect(Mo.verifierI133(INDEX)).toEqual([]);
    expect(Mo.memeMesure(INDEX.dips_torse, INDEX.soutien_barres_paralleles)).toBe(false);
  });
});

describe('F3 (b) — 0 rep au poids du corps : la marche d’en dessous tout de suite', () => {
  const SLUG = 'tractions';
  const FIN = '2026-10-21T10:00:00+00:00';
  let n = 0;
  const bw = (reps) => ({ id: 'b' + (++n), rang: n, charge_kg: null, reps, rpe: null, ressenti: null, type_serie: 'travail', exercise_slug: SLUG });
  const OPTG = { mesure: 'reps', equipement: 'poids_du_corps', intention: 'progresser', reglage: 'franc', edition: false, salle: null };
  function planDe(premier, marches) {
    const g = [{ seance: { id: 'G0', debut: '2026-10-14T18:00:00+00:00' }, series: [bw(0), bw(0)] }];
    const c = M.consigneDExercice(g, undefined, FIN, OPTG);
    c.compteur = c.compteur || { compteur: 0, meilleur: { palier: 0, niveau: 0 }, blocages: [] };
    let q = 0;
    const id = () => 's' + (++q);
    const se = S.ajouterExercice(S.creer({ id: 'S1', userId: 'u', idSerie: id }), SLUG, id, { series: 3 });
    const e = {
      seance: { id: 'S1', debut: FIN, edition: false, exercices: se.exercices },
      consignes: { [SLUG]: c },
      catalogue: { [SLUG]: { equipement: 'poids_du_corps', nom: 'Tractions', muscles_primaires: ['dos'], muscles_secondaires: [],
        muscles_stabilisateurs: [], mesure: 'reps' } },
      reglage: 'franc', paris: [], suites: {}, phase: 'maintien', debutant: false,
      volume: { dos: { place: true, moyenne: 8, seuil: 10, fenetres: 12 } },
      escalier: { cartes: [], compteurs: [], noms: {}, seriesRoutine: { [SLUG]: 3 }, marches: marches || [], remplacants: {},
        dessous: { [SLUG]: { slug: 'tractions_assistees', nom: 'Tractions assistées' } }, aZero: premier ? { [SLUG]: (typeof premier === 'object' ? premier : { zeros: ['2026-10-14'] }) } : {} }
    };
    const p = T.planDeSeance(e);
    return { p, e, x: p.exercices[0] };
  }
  test('DISCRIMINANT — premier essai raté à 0 : la carte de la marche d’en dessous, d’emblée, et les invariants tiennent', () => {
    const { p, e, x } = planDe(true);
    expect(x.escalier).toMatchObject({ marche: M.MARCHE_DESSOUS, compteur: 0, declenchement: true, aZero: true,
      dessous: { slug: 'tractions_assistees', nom: 'Tractions assistées' } });
    expect(esp(x.escalier.carte.phrase)).toBe('Pas une rep à ta dernière séance.');
    expect(x.escalier.carte.cible).toBe('tractions_assistees');
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });
  test('sans le fait (la dernière séance n’est pas à 0) : aucune carte', () => {
    expect(planDe(false).x.escalier).toBeFalsy();
  });
  test('déjà proposée : pas de retour avant 4 séances de plus à 0, puis elle revient', () => {
    const deja = [{ exercice: SLUG, marche: M.MARCHE_DESSOUS, seance: 'AUTRE', reponse: 'refusee', jour: '2026-10-18' }];
    expect(planDe(true, deja).x.escalier).toBeFalsy();
    const quatre = { zeros: ['2026-10-19', '2026-10-20', '2026-10-21', '2026-10-22'] };
    expect(planDe(quatre, deja).x.escalier).toMatchObject({ aZero: true });
    expect(planDe({ zeros: quatre.zeros.slice(1) }, deja).x.escalier).toBeFalsy();
  });

  describe('le câblage : `faits.essaiAZero` lit le corpus et le catalogue, le plan en tire la carte', () => {
  const IDX = {
    tractions_assistees: ex('tractions_assistees', 1, { echelle: 'tractions', charge: 'assistance' }),
    tractions: ex('tractions', 2, { echelle: 'tractions' }),
    rowing: ex('rowing', 1, { echelle: 'rowing' })
  };
  // Un corpus minimal : les séances (rangées de la plus récente à la plus ancienne) et leurs séries.
  const corpus = (fait) => {
    const seances = Object.keys(fait).map((id, i) => ({ id, debut: '2026-10-' + String(10 + i).padStart(2, '0') + 'T18:00:00+00:00' })).reverse();
    return { seances, series: [], seriesDe: (id) => fait[id] || [] };
  };
  const serie = (slug, reps, type) => ({ exercise_slug: slug, reps, charge_kg: 0, type_serie: type || 'travail' });

  test('DISCRIMINANT — la dernière séance à 0 rep, sans jamais être passée par une aide : le fait est vrai', () => {
    expect(Faits.essaiAZero(corpus({ B: [serie('tractions', 0), serie('tractions', 0)] }), 'tractions', IDX)).toEqual({ zeros: ['2026-10-10'], encore: 1, jamais: true });
  });
  test('23/12/2026 — l’exercice quitté à 0 rep : sur un « Oui » de fin de séance, tant qu’aucune rep n’est passée depuis', () => {
    const c = corpus({ A: [serie('tractions', 0)], B: [serie('tractions_assistees', 8)] });
    expect(Faits.departAZero(c, 'tractions_assistees', IDX)).toBeNull();
    c.seances.find((s) => s.id === 'B').gestes = [{ geste: 'marche_routine', slug: 'tractions', vers: 'tractions_assistees' }];
    expect(Faits.departAZero(c, 'tractions_assistees', IDX)).toEqual({ depart: 'tractions', le: '2026-10-10' });
    const passe = corpus({ A: [serie('tractions', 2)], B: [] });
    passe.seances.forEach((s) => { s.gestes = [{ geste: 'marche_routine', slug: 'tractions', vers: 'tractions_assistees' }]; });
    expect(Faits.departAZero(passe, 'tractions_assistees', IDX)).toBeNull();
  });
  test('toutes les séances à 0 sont rendues ; une séance avec une rep après éteint le fait ; une chauffe ne compte pas', () => {
    const z = [serie('tractions', 0)];
    expect(Faits.essaiAZero(corpus({ A: z, B: z, C: z }), 'tractions', IDX).zeros).toHaveLength(3);
    expect(Faits.essaiAZero(corpus({ A: z, B: [serie('tractions', 1)] }), 'tractions', IDX)).toBeNull();
    expect(Faits.essaiAZero(corpus({ B: [serie('tractions', 5, 'echauffement'), serie('tractions', 0)] }), 'tractions', IDX)).not.toBeNull();
  });
  test('PR 2 (MOTEUR §9.42) — une notion « toutes à 0 rep » (`THModele.seanceAZero`) : une rep vide n’est pas un zéro', () => {
    expect(Faits.essaiAZero(corpus({ B: [serie('tractions', null), serie('tractions', null)] }), 'tractions', IDX)).toBeNull();
    expect(Faits.essaiAZero(corpus({ B: [serie('tractions', 0), serie('tractions', null)] }), 'tractions', IDX)).toBeNull();
    expect(Faits.essaiAZero(corpus({ B: [serie('tractions', 0), Object.assign(serie('tractions', 4), { hors_calcul: true })] }), 'tractions', IDX)).not.toBeNull();
  });
  test('une aide, une charge, ou sans catalogue : rien', () => {
    expect(Faits.essaiAZero(corpus({ A: [serie('tractions_assistees', 0)] }), 'tractions_assistees', IDX)).toBeNull();
    expect(Faits.essaiAZero(corpus({ A: [serie('tractions', 0)] }), 'tractions')).toBeNull();
  });
  test('DE BOUT EN BOUT — le fait des faits devient, dans le plan, la carte de la marche d’en dessous', () => {
    const fait = Faits.essaiAZero(corpus({ B: [serie('tractions', 0)] }), 'tractions', IDX);
    expect(esp(planDe(fait).x.escalier.carte.phrase)).toBe('Pas une rep à ta dernière séance.');
    const rien = Faits.essaiAZero(corpus({ B: [serie('tractions', 3)] }), 'tractions', IDX);
    expect(rien).toBeNull();
    expect(planDe(rien).x.escalier).toBeFalsy();
  });
});
});
