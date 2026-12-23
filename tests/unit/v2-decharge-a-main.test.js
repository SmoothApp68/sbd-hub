/** @jest-environment node */
//
// 17/12/2026 (décision d'Aurélien, T02 Q8 A) — « DÉCHARGER CETTE SEMAINE » : un geste de la personne, sans raison demandée, qui ouvre LA MÊME
// semaine allégée que la carte du coach (même pari accepté, 7 jours, mêmes règles). « Annuler » écrit un pari d'annulation ; `cartesDesParis`
// retire la période annulée pour tous ses lecteurs. Rien d'autre n'est écrit.

process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
require('../../v2/js/bilan.js');
require('../../v2/js/generateur.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

const esp = (s) => String(s).replace(/[\u00a0\u202f]/g, ' ');
const JOUR = '2026-11-03';
// 23/12/2026 (M29) — le geste ne se propose qu'à qui a une séance récente : la veille du geste, ici.
const S1 = { derniereFaiteLe: '2026-11-02T17:00:00.000Z' };
const pari = (id, fondement) => ({ id, module: M.MODULE_ESCALIER, fondement });
const PROPOSEE = M.dechargeAMain([], [], JOUR, [], { phase: 'maintien', objectif: 'muscle', derniereFaiteLe: S1.derniereFaiteLe });
const DECIDEE = pari('p1', PROPOSEE.fondement);
const ANNULEE = pari('p2', M.dechargeAMain(M.cartesDesParis([DECIDEE]), [], '2026-11-04', [], null).annulation);
const cartes = (...paris) => M.cartesDesParis(paris);

describe('le geste « Décharger cette semaine »', () => {
  test('le pari écrit : mêmes 7 jours que la semaine allégée du coach, d’origine manuelle, sans séance ni déclencheur', () => {
    const f = PROPOSEE.fondement;
    expect(f).toMatchObject({ marche: M.MARCHE_SEMAINE_ALLEGEE, reponse: 'acceptee', debut: JOUR, fin: '2026-11-09', source: M.SOURCE_MANUELLE, seance: null, declencheur: null, phase: 'maintien', objectif: 'muscle' });
    expect(f.fin).toBe(M.finAllegee(JOUR));
  });

  test('l’état : proposer sans période, active avec la sienne, rien pendant une autre période allégée ou une décharge planifiée', () => {
    expect(PROPOSEE).toMatchObject({ etat: 'proposer', debut: JOUR, fin: '2026-11-09' });
    const active = M.dechargeAMain(cartes(DECIDEE), [], '2026-11-05', [], null);
    expect(active).toMatchObject({ etat: 'active', id: 'p1', debut: JOUR, fin: '2026-11-09' });
    expect(esp(active.bandeau)).toMatch(/^Décharge jusqu’au 9 nov\./);
    expect(active.annulation).toMatchObject({ reponse: M.REPONSE_ANNULEE, annule: 'p1', marche: M.MARCHE_SEMAINE_ALLEGEE });
    const duCoach = pari('c1', { marche: M.MARCHE_SEMAINE_ALLEGEE, reponse: 'acceptee', seance: 's', jour: JOUR, declencheur: 'x', compteur: 4, debut: JOUR, fin: '2026-11-09' });
    expect(M.dechargeAMain(cartes(duCoach), [], '2026-11-05', [], S1)).toBeNull();
    const bloc = { id: 'b', dossier: 'F', zone: 'hypertrophie', debut: '2026-10-12', semaines: 4, decharge: true, statut: 'en_cours', exercices: [] };
    expect(M.dechargeAMain([], [bloc], JOUR, [], S1)).toBeNull();
  });

  test('sans séance récente, rien à alléger : ni compte neuf, ni dernière séance à plus de 28 jours ; une décharge posée reste annulable (M29)', () => {
    const geste = (derniereFaiteLe) => M.dechargeAMain([], [], JOUR, [], { derniereFaiteLe });
    expect(geste(null)).toBeNull();
    expect(M.dechargeAMain([], [], JOUR, [], null)).toBeNull();
    expect(geste('2026-10-05T17:00:00.000Z')).toBeNull();                 // 29 jours
    expect(geste('2026-10-06T17:00:00.000Z').etat).toBe('proposer');      // 28 jours
    expect(M.dechargeAMain(cartes(DECIDEE), [], '2026-11-05', [], { derniereFaiteLe: null })).toMatchObject({ etat: 'active', id: 'p1' });
  });

  test('« Juste un carnet » : le coach se tait, aucun geste', () => {
    expect(M.dechargeAMain([], [], JOUR, [], { intention: 'entretien', derniereFaiteLe: S1.derniereFaiteLe })).toBeNull();
  });

  test('après la fin des 7 jours, le geste revient', () => {
    expect(M.dechargeAMain(cartes(DECIDEE), [], '2026-11-10', [], S1).etat).toBe('proposer');
  });

  test('« Annuler » : la période n’est plus lue par aucun lecteur, une nouvelle décision ensuite compte', () => {
    expect(cartes(DECIDEE, ANNULEE)).toEqual([]);
    expect(M.periodeAllegee(cartes(DECIDEE, ANNULEE), '2026-11-05')).toBeNull();
    expect(M.dechargeAMain(cartes(DECIDEE, ANNULEE), [], '2026-11-05', [], S1).etat).toBe('proposer');
    const nouvelle = pari('p3', M.dechargeAMain([], [], '2026-11-05', [], S1).fondement);
    expect(M.dechargeAMain(cartes(DECIDEE, ANNULEE, nouvelle), [], '2026-11-06', [], null)).toMatchObject({ etat: 'active', id: 'p3' });
  });

  test('les phrases viennent du moteur, avec les chiffres de la règle', () => {
    const t = esp(PROPOSEE.phrase);
    expect(t).toContain('environ 60 % des séries');
    expect(t).toContain('baissent de 10 %');
    expect(t).toContain('perdent 2 reps');
    expect(t).toContain('9 nov.');
  });
});

describe('la carte d’une routine pendant la décharge dit la séance allégée (M29)', () => {
  const st = [{ tr: 4, rec: 1 }, { tr: 3, rec: 0 }];
  test('seriesEnMoins : travail et reculs retirés, jamais négatif', () => {
    expect(M.seriesEnMoins(st, st)).toBe(0);
    expect(M.seriesEnMoins(st, [{ tr: 2, rec: 0 }, { tr: 2, rec: 0 }])).toBe(4);
    expect(M.seriesEnMoins([], st)).toBe(0);
  });
  test('et c’est la même structure que la durée allégée', () => {
    const series = [1, 2, 3, 4, 5].map((o) => ({ ordre: o, type_serie: 'travail', reps_visees: 8 }));
    const plein = M.structureDeRoutine([{ exercise_slug: 'a', series }], { a: { mesure: 'charge_reps', muscles_primaires: ['pectoraux'], equipement: 'barre' } });
    expect(M.seriesEnMoins(plein, M.structureAllegee(plein))).toBe(5 - M.seriesAllegees(5));
  });
});

describe('le plan lit la décharge décidée à la main comme toute semaine allégée', () => {
  const COUCHE = 'developpe_couche_barre';
  function jouer(cartesLues) {
    let k = 0;
    const id = () => 's' + (++k);
    let se = S.creer({ id: 'S1', userId: 'u', idSerie: id });
    se = S.ajouterExercice(se, COUCHE, id, { series: 4 });
    se.exercices[0].series.forEach((s) => { s.type_serie = 'travail'; s.reps_visees = 5; });
    const K = { etat: 'progression', zone: 'lourd', palier: 135, niveau: 5, n: 1, ligne: { charge: 135, vise: 5 }, haut: null,
      fondement: { date: '2026-10-26T17:00:00.000Z', reps: [5] } };
    const e = { seance: { id: 'S1', debut: '2026-11-05T10:00:00+00:00', edition: false, exercices: se.exercices },
      consignes: { [COUCHE]: { consigne: K, libelles: M.libellesConsigne(K), compteur: { compteur: 0, meilleur: null, blocages: [] }, repli: null } },
      reglage: 'franc', paris: [], suites: {}, phase: 'maintien', catalogue: { [COUCHE]: { equipement: 'barre', mesure: 'charge_reps', pas: 2.5 } },
      escalier: { cartes: cartesLues, compteurs: [], noms: { [COUCHE]: 'Développé couché (barre)' }, seriesRoutine: { [COUCHE]: 4 }, reculsRoutine: { [COUCHE]: 0 }, marches: [] },
      programme: { blocs: [], lignes: [], familles: { [COUCHE]: COUCHE } } };
    return T.planDeSeance(e);
  }

  test('décidée : bandeau « Décharge jusqu’au… », barre à −10 %, moins de séries', () => {
    const p = jouer(cartes(DECIDEE));
    expect(p.allegee).toBeTruthy();
    expect(esp(p.allegee.bandeau)).toMatch(/^Décharge jusqu’au 9 nov\./);
    const x = p.exercices[0];
    expect(x.consigne.allegee).toBeTruthy();
    expect(x.consigne.ligne.charge).toBeLessThan(135);
    expect(T.lignesARetirer(p).length).toBeGreaterThan(0);
  });

  test('annulée : la séance redevient normale', () => {
    const p = jouer(cartes(DECIDEE, ANNULEE));
    expect(p.allegee).toBeNull();
    expect(p.exercices[0].consigne.allegee).toBeFalsy();
    expect(p.exercices[0].consigne.ligne.charge).toBe(135);
  });
});
