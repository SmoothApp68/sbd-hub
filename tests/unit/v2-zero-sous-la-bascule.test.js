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
