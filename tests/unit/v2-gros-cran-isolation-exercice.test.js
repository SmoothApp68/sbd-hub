/** @jest-environment node */
//
// 02/12/2026 — LE PLANCHER D'UN GROS CRAN D'ISOLATION, SUR LE CHEMIN `consigneDExercice` (MOTEUR §9.7, delta 02/12/2026).
// `consigneDExercice` passe `isolation` (l'app le lit sur le catalogue) ; la liste d'options de `consigneApresAFond` l'écartait :
// le plancher d'un gros cran d'élévations latérales valait 6 au lieu de 8 en zone Hypertrophie (8-10).

process.env.TZ = 'Europe/Paris';
global.self = global;

require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');

const SLUG = 'elevations_laterales';
const SALLE = { materiel: 'machine', charges: [7, 9, 11.5, 14, 16.5, 19] };
const brute = (() => { let n = 0; return (kg, reps) => ({ id: 'i' + (++n), rang: n, charge_kg: kg, reps: reps, rpe: null, ressenti: null, type_serie: 'travail', exercise_slug: SLUG }); })();
const groupesDe = (lignes) => lignes.map((l, i) => ({ seance: { id: 'G' + i, debut: '2026-10-' + String(1 + i * 3).padStart(2, '0') + 'T18:00:00+00:00' }, series: l.map(([kg, r]) => brute(kg, r)) }));
const hyper = [[[9, 12], [9, 11], [9, 11]], [[9, 12], [9, 11], [9, 11]], [[9, 12], [9, 11], [9, 11]]];   // 13/12/2026 : +2 reps (zones 9-12)
const FIN = '2026-10-13T10:00:00+00:00';
const OPT = { mesure: 'charge_reps', equipement: 'machine', intention: 'progresser', reglage: 'franc', edition: false, salle: SALLE };
const pour = (lignes, o) => M.consigneDExercice(groupesDe(lignes), undefined, FIN, Object.assign({}, OPT, o || {})).consigne;

describe('gros cran : le plancher d’une isolation passe par consigneDExercice', () => {
  test('isolation : plancher 8 (Hypertrophie 9-12), le test vise 8', () => {
    const c = pour(hyper, { isolation: true });
    expect(c.etat).toBe('test_propose');
    expect(c.fondement.cranGros).toMatchObject({ plancher: 8, isolation: true });
    expect(c.haut.vise).toBe(8);
  });
  test('TÉMOIN — pas une isolation : plancher 7, inchangé', () => {
    const c = pour(hyper, { isolation: false });
    expect(c.fondement.cranGros).toMatchObject({ plancher: 7, isolation: false });
    expect(c.haut.vise).toBe(7);
  });
});
