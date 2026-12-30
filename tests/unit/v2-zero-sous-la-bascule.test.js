/** @jest-environment node */
// R76-1 (24/12/2026) — 60 kg × 0 puis le test à 62,5 kg × 9 : jamais une ligne sans répétitions.
process.env.TZ = 'Europe/Paris';
['modele', 'palier', 'profil', 'semaine', 'periode'].forEach((f) => require('../../v2/js/' + f + '.js'));
const Moteur = require('../../v2/js/moteur.js');

const S = (id, series, jour) => ({ seance: { id, debut: jour + 'T10:00:00Z', fin: jour + 'T11:00:00Z' },
  series: series.map((x, k) => ({ id: id + k, rang: k + 1, type_serie: 'travail', charge_kg: x[0], reps: x[1], rpe: null, ressenti: x[2], hors_calcul: false })) });

test('toute ligne de la consigne suivante a ses répétitions', () => {
  const c = Moteur.consigneDExercice([S('h', [[60, 9, 'reste_2']], '2026-12-18'), S('s', [[60, 0, 'reste_0'], [62.5, 9, null]], '2026-12-23')],
    null, '2026-12-23T11:00:00Z', { mesure: 'charge_reps', equipement: 'barre', reglage: 'normal' }).consigne;
  [c.ligne, c.haut].filter(Boolean).forEach((l) => expect(l.vise).toBeGreaterThan(0));
});

// R78-1 — la série ratée à une charge plus légère n'accélère rien. 27/12/2026 : l'échelle des séries (« une de plus passe à 62,5 kg ») ne vaut plus que pour un gros cran ; la charge suivante
// est la même qu'avec une série courte au même endroit.
test('une série à 0 rep sous la bascule ne fait pas monter la suivante plus vite', () => {
  const avec = (reps) => Moteur.consigneDExercice([S('a', [[60, 3, 'reste_1'], [62.5, 5, 'reste_2'], [60, 5, null], [60, 5, 'reste_3_plus']], '2026-12-18'),
    S('b', [[60, 3, 'reste_2'], [62.5, 6, 'reste_3_plus'], [60, reps, 'reste_0'], [62.5, 6, null]], '2026-12-22')],
    null, '2026-12-24T10:00:00Z', { mesure: 'charge_reps', equipement: 'barre', reglage: 'normal' }).consigne;
  expect([avec(0).ligne.charge, avec(0).ligne.vise]).toEqual([65, 3]);
  expect(avec(0).ligne).toEqual(avec(3).ligne);
});
