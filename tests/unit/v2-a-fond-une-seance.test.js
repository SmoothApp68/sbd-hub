/** @jest-environment node */
//
// 27/12/2026 — UNE SÉRIE NOTÉE « À FOND » NE GÈLE PLUS LES REPS (specs/deltas/2026-12-27-a-fond-une-seance.md, `gardeAFond`).
// La garde du §17.4 retient la rep de plus UNE séance, partout dans la zone ; jamais chez un débutant ; toujours à 65 ans et plus et en « Me ménager ». Séances SYNTHÉTIQUES.
process.env.TZ = 'Europe/Paris';
['modele', 'palier', 'profil', 'periode', 'generateur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js');

const jour = (i) => new Date(Date.UTC(2026, 9, 1 + i * 4, 17)).toISOString();
const A_FOND = '50x9:0', MARGE = '50x9:2';
const groupes = (seances) => seances.map((ss, i) => ({
  seance: { id: 'H' + i, debut: jour(i) },
  series: ss.map((t, j) => {
    const [cr, res] = t.split(':'); const [c, r] = cr.split('x');
    return { id: i + '-' + j, session_id: 'H' + i, exercise_slug: 'x', rang: j + 1, type_serie: 'travail', charge_kg: +c, reps: +r, rpe: null, ressenti: 'reste_' + res, validee_a: new Date(Date.parse(jour(i)) + j * 18e4).toISOString() };
  })
}));
const consigne = (seances, extra) => M.consigneDExercice(groupes(seances), {}, jour(seances.length), Object.assign({ slug: 'x', mesure: 'charge_reps', equipement: 'machine', reglage: 'normal', intention: 'progresser',
  edition: false, objectif: 'muscle', debutant: false, anciennete: '1_3_ans', seancesSousConsigne: seances.map((_, i) => 'H' + i) }, extra || {})).consigne;
const trois = (t) => [t, t, t];
const DEBUTANT = { debutant: true, anciennete: 'moins_1_an', prudence: M.prudenceDeMontee({ debutant: true, objectif: 'muscle' }) };

describe('« à fond » ne retient la rep de plus qu’une séance', () => {
  test('⚠️ DISCRIMINANT — intermédiaire : la fois d’après garde 50 kg × 9, la suivante demande 10', () => {
    expect(consigne([trois(MARGE), trois(A_FOND)]).ligne).toMatchObject({ charge: 50, vise: 9 });
    expect(consigne([trois(MARGE), trois(A_FOND), trois(A_FOND)]).ligne).toMatchObject({ charge: 50, vise: 10 });
  });
  test('⚠️ sept séances à fond à la même charge : jamais un gel', () => {
    for (let n = 2; n <= 7; n++) expect(consigne(Array(n).fill(trois(A_FOND))).ligne.vise).toBe(10);
  });
  test('la garde est celle d’une charge : à fond à 47,5 kg la fois d’avant ne lève rien à 50 kg', () => {
    expect(consigne([trois('47.5x9:0'), trois(A_FOND)]).ligne).toMatchObject({ charge: 50, vise: 9 });
  });
  test('⚠️ débutant : ses reps faites décident, dès la première fois', () => {
    expect(consigne([trois(MARGE), trois(A_FOND)], DEBUTANT).ligne).toMatchObject({ charge: 50, vise: 10 });
  });
  test('⚠️ 65 ans et plus et « Me ménager » : la garde reste, débutant ou non', () => {
    const quatre = Array(4).fill(trois(A_FOND));
    [{ plus65: true }, { reglage: 'prudent' }, Object.assign({}, DEBUTANT, { plus65: true }), Object.assign({}, DEBUTANT, { reglage: 'prudent' })]
      .forEach((x) => expect(consigne(quatre, x).ligne.vise).toBeLessThanOrEqual(9));
  });
});
