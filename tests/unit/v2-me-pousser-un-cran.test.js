/** @jest-environment node */
//
// 27/12/2026 — « ME POUSSER » (specs/deltas/2026-12-27-une-recherche-parle-dans-sa-zone.md, § 4) : la sortie de la garde est d'UN cran quelle que soit l'autre preuve (I62), et une vraie chute retire
// l'essai dans tous les réglages (MOTEUR §9.2 bis).
process.env.TZ = 'Europe/Paris';
['modele', 'palier', 'profil', 'periode', 'generateur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js');
let n = 0;
const serie = (reps, e) => ({ id: 'h' + (++n), rang: n, charge_kg: 100, reps, type_serie: 'travail', exercise_slug: 'x', ressenti: e || null });
function consigne(jours, equipement, reglage) {
  const jour = (i) => new Date(Date.UTC(2026, 9, 1 + i * 4, 10)).toISOString();
  const groupes = jours.map((series, i) => ({ seance: { id: 's' + i, debut: jour(i) }, series }));
  return M.consigneDExercice(groupes.reverse(), undefined, jour(jours.length), { mesure: 'charge_reps', equipement, intention: 'progresser', reglage, famille: null, edition: false }).consigne;
}
const passe = () => [1, 2, 3, 4].map(() => [serie(10), serie(10), serie(10)]);
const D = 'reste_3_plus', Z = 'reste_0';

test('⚠️ DISCRIMINANT — deux séances de suite à fond : un seul cran, même avec une série « 3 et + » ou 15 reps au départ', () => {
  [['machine', 105], ['barre', 102.5]].forEach(([materiel, attendu]) => {
    [() => [serie(12), serie(12), serie(12, Z)], () => [serie(12, D), serie(12, D), serie(12, Z)], () => [serie(15), serie(13), serie(12, Z)]].forEach((s) => {
      expect([materiel, M.ligneQuiEssaie(consigne(passe().concat([s(), s()]), materiel, 'franc')).charge]).toEqual([materiel, attendu]);
    });
  });
});
test('⚠️ DISCRIMINANT — 12, 12, 10 puis 12, 12, 6 : aucun essai plus lourd, comme en Normal', () => {
  ['franc', 'normal'].forEach((reglage) => {
    const k = consigne(passe().concat([[12, 12, 10], [12, 12, 6]].map((l) => l.map((r) => serie(r)))), 'barre', reglage);
    expect([k.etat, k.haut || null, k.ligne.charge]).toEqual(['tenue_apres_chute', null, 100]);
  });
});
test('« Me pousser » garde ses deux crans hors de la garde (15 reps partout) ; une dernière série à − 2 ne retient plus la montée, la première fois comme la deuxième (31/12/2026)', () => {
  expect(consigne(passe().concat([[15, 15, 15]].map((l) => l.map((r) => serie(r)))), 'machine', 'franc').haut.charge).toBe(110);
  [[[12, 12, 10]], [[12, 12, 10], [12, 12, 10]]].forEach((jours) => {
    expect(M.ligneQuiEssaie(consigne(passe().concat(jours.map((l) => l.map((r) => serie(r)))), 'machine', 'franc'))).not.toBeNull();
  });
});
