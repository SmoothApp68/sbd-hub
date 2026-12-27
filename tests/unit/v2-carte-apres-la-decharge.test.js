/** @jest-environment node */
//
// 27/12/2026 — JUSTE APRÈS UNE DÉCHARGE PRÉVUE, « AUCUN N'A PROGRESSÉ » ATTEND LA REPRISE (specs/deltas/2026-12-27-la-recherche-continue-et-la-decharge.md). Le compteur est gelé pendant la
// décharge ; la séance de reprise redemande la même charge. La carte attend cette séance et une séance normale, pour chaque exercice qu'elle cite.
process.env.TZ = 'Europe/Paris';
['modele', 'profil', 'palier', 'periode'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

// Décharge du 21 au 27 septembre.
const BLOC = { id: 'b', dossier: 'F', zone: 'lourd', debut: '2026-08-24', semaines: 5, decharge: true, statut: 'termine', exercices: [] };
const C = { etat: 'test_propose', zone: 'lourd', palier: 125, niveau: 5, n: 4, ligne: { charge: 125, vise: 5 }, haut: { charge: 130, vise: 4, k: 1 }, fondement: {} };
const suivies = (slug, jours, de) => jours.map((jour, i) => ({ exercice: slug, jour, compteur: de + i, seance: slug + jour }));
const plan = (jour, compteur, compteurs, blocs, extra) => {
  let n = 0;
  const id = () => 's' + (++n);
  const se = S.ajouterExercice(S.creer({ id: 'S1', userId: 'u', idSerie: id }), 'couche', id, { series: 4 });
  const c = { consigne: C, libelles: M.libellesConsigne(C), compteur: { compteur, meilleur: { palier: 125, niveau: 5 }, blocages: [] } };
  const e = { seance: { id: 'S1', debut: jour + 'T10:00:00+00:00', edition: false, exercices: se.exercices }, consignes: { couche: c }, reglage: 'normal', paris: [], suites: {},
    programme: { blocs, lignes: [] }, escalier: Object.assign({ cartes: [], compteurs, noms: {}, seriesRoutine: { couche: 4 } }, extra || {}) };
  const p = T.planDeSeance(e);
  expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  return p;
};
const REPRIS = ['2026-09-28', '2026-10-01'];
const TOUS = suivies('rowing', REPRIS, 4).concat(suivies('squat', REPRIS, 4));

test('⚠️ DISCRIMINANT — la séance de reprise, compteur déjà à 4 : ni carte, ni étape isolée à la place ; sans décharge, la carte', () => {
  const p = plan('2026-10-02', 4, TOUS, [BLOC]);
  expect(p.carte).toBeNull();
  expect(p.exercices[0].escalier).toBeNull();
  expect(plan('2026-10-02', 4, TOUS, []).carte).not.toBeNull();
});
test('⚠️ DISCRIMINANT — la reprise et une séance normale faites, toujours rien : la carte parle à la séance suivante, compteur à 6', () => {
  const couche = suivies('couche', REPRIS, 4);
  const p = plan('2026-10-05', 6, TOUS.concat(couche), [BLOC]);
  expect(p.carte).toMatchObject({ declencheur: 'couche' });
  expect(p.carte.cites.slice().sort()).toEqual(['couche', 'rowing', 'squat']);
  // Une séance plus tard, le compteur reprend son rythme : le prochain déclenchement est à 8.
  expect(plan('2026-10-08', 7, TOUS.concat(couche, suivies('couche', ['2026-10-05'], 6)), [BLOC]).carte).toBeNull();
});
test('⚠️ DISCRIMINANT — un exercice cité encore en reprise ne compte pas parmi ceux qui calent', () => {
  const p = plan('2026-10-05', 6, suivies('couche', REPRIS, 4).concat(suivies('rowing', REPRIS, 4), suivies('squat', ['2026-10-01'], 4)), [BLOC]);
  expect(p.carte).toBeNull();
});
