/** @jest-environment node */
//
// 23/12/2026 — « ANNULER » UN ESSAI DE MARCHE RETROUVE LE DÉPART OÙ QU'IL SOIT (perte de séance, relecture du code).
//
// LE CONSTAT. `departResteDe` cherchait le départ « juste avant la marche » (position iM − 1). Dès qu'un geste glisse entre
// les deux — « Ajouter après » le départ, ou « Plus tard » qui déplace un bloc —, le départ n'est plus trouvé : « Annuler »
// remettait alors l'origine ENTIÈRE (séries faites comprises) à la place de la marche, alors que le départ restait dans la
// séance avec les mêmes séries : séries en double (mêmes identifiants), séance bloquée.
//
// LA RACINE. Le départ ne se reconnaît pas à sa position mais à ses séries FAITES, dont l'identifiant est celui de
// l'origine copiée au moment de l'essai.

process.env.TZ = 'Europe/Paris';
const Mo = require('../../v2/js/modele.js');
const S = require('../../v2/js/seance.js');

let n = 0;
const id = () => 'l' + (++n);
const AT = new Date('2026-10-21T10:05:00Z');
const faire = (se, iExo, iSerie, reps) => S.valider(S.modifierSerie(se, iExo, iSerie, { reps: reps }), iExo, iSerie, AT);

function depart() {
  let se = S.creer({ id: 'S1', userId: 'u', idSerie: id });
  se = S.ajouterExercice(se, 'rowing_haltere', id, { series: 3 });
  se = S.ajouterExercice(se, 'tractions_elastique', id, { series: 3 });
  se = faire(se, 1, 0, 12);
  return se;
}
const ids = (se) => [].concat.apply([], se.exercices.map((x) => x.series.map((q) => q.id)));
const sansDoublon = (se) => new Set(ids(se)).size === ids(se).length;

describe('« Annuler » après un geste qui s’est glissé entre le départ et la marche', () => {
  test('⚠️ DISCRIMINANT — « Ajouter après » le départ : aucune série en double, le départ reprend ses lignes vides', () => {
    let se = S.essayerMarche(depart(), 1, 'tractions', id, { bas: 8 });
    se = S.insererExercice(se, 2, 'squat', id, {});   // entre le départ (1) et la marche (2 -> 3)
    expect(se.exercices.map((x) => x.exercise_slug)).toEqual(['rowing_haltere', 'tractions_elastique', 'squat', 'tractions']);
    const iM = 3;
    const apres = S.annulerEssaiMarche(se, iM);
    expect(sansDoublon(apres)).toBe(true);
    expect(apres.exercices.map((x) => x.exercise_slug)).toEqual(['rowing_haltere', 'tractions_elastique', 'squat']);
    const dep = apres.exercices[1];
    expect(dep.series).toHaveLength(3);
    expect(dep.series.filter((q) => q.validee_a).length).toBe(1);
    expect(ids(apres).length).toBe(3 + 3 + apres.exercices[2].series.length);   // rien de plus, rien de moins
  });

  test('« Plus tard » sur la marche (elle recule derrière le bloc suivant) : même résultat', () => {
    let se = depart();
    se = S.ajouterExercice(se, 'squat', id, { series: 3 });
    se = S.essayerMarche(se, 1, 'tractions', id, { bas: 8 });   // rowing, départ(faite), marche, squat
    se = S.deplacerExercice(se, 2, 3, true);                      // la marche passe après le squat
    expect(se.exercices.map((x) => x.exercise_slug)).toEqual(['rowing_haltere', 'tractions_elastique', 'squat', 'tractions']);
    const apres = S.annulerEssaiMarche(se, 3);
    expect(sansDoublon(apres)).toBe(true);
    expect(apres.exercices.map((x) => x.exercise_slug)).toEqual(['rowing_haltere', 'tractions_elastique', 'squat']);
    expect(apres.exercices[1].series).toHaveLength(3);
  });

  test('la marche AVANT le départ dans la séance : le départ est retrouvé quand même', () => {
    let se = S.essayerMarche(depart(), 1, 'tractions', id, { bas: 8 });
    se = S.deplacerExercice(se, 2, 0, false);   // la marche passe en tête
    const apres = S.annulerEssaiMarche(se, 0);
    expect(sansDoublon(apres)).toBe(true);
    expect(apres.exercices.map((x) => x.exercise_slug)).toEqual(['rowing_haltere', 'tractions_elastique']);
    expect(apres.exercices[1].series).toHaveLength(3);
  });

  test('sans série faite, un autre exercice du même slug juste avant n’est PAS pris pour le départ', () => {
    let se = S.creer({ id: 'S1', userId: 'u', idSerie: id });
    se = S.ajouterExercice(se, 'tractions_elastique', id, { series: 3 });    // un autre exercice, même slug
    se = S.ajouterExercice(se, 'tractions_elastique', id, { series: 3 });    // le départ de l’essai
    se = S.essayerMarche(se, 1, 'tractions', id, { bas: 8 });
    const apres = S.annulerEssaiMarche(se, 1);
    expect(sansDoublon(apres)).toBe(true);
    expect(apres.exercices.map((x) => x.exercise_slug)).toEqual(['tractions_elastique', 'tractions_elastique']);
    expect(apres.exercices[0].series).toHaveLength(3);   // le premier n’a pas reçu les lignes du second
    expect(apres.exercices[1].series).toHaveLength(3);
  });

  test('le cas simple (adjacent) ne change pas', () => {
    const se = S.essayerMarche(depart(), 1, 'tractions', id, { bas: 8 });
    const apres = S.annulerEssaiMarche(se, 2);
    expect(apres.exercices.map((x) => x.exercise_slug)).toEqual(['rowing_haltere', 'tractions_elastique']);
    expect(apres.exercices[1].series).toHaveLength(3);
    expect(sansDoublon(apres)).toBe(true);
  });

  test('le départ supprimé depuis, avec sa série faite : elle ne ressuscite pas, seules ses lignes vides reviennent', () => {
    let se = S.essayerMarche(depart(), 1, 'tractions', id, { bas: 8 });
    const faite = se.exercices[1].series[0].id;
    se = Object.assign({}, se, { exercices: [se.exercices[0], se.exercices[2]] });
    const apres = S.annulerEssaiMarche(se, 1);
    expect(apres.exercices.map((x) => x.exercise_slug)).toEqual(['rowing_haltere', 'tractions_elastique']);
    expect(ids(apres)).not.toContain(faite);
    expect(apres.exercices[1].series).toHaveLength(2);
  });
});

describe('« Remettre le départ » (repli) suit la même lecture du départ', () => {
  test('« Ajouter après » glissé entre les deux : les lignes vides vont au départ, pas à côté', () => {
    let se = S.essayerMarche(depart(), 1, 'tractions', id, { bas: 8 });
    se = S.insererExercice(se, 2, 'squat', id, {});
    const apres = S.remettreDepartApresMarche(se, 3, id);
    expect(sansDoublon(apres)).toBe(true);
    expect(apres.exercices.map((x) => x.exercise_slug)).toEqual(['rowing_haltere', 'tractions_elastique', 'squat', 'tractions']);
    expect(apres.exercices[1].series).toHaveLength(3);   // 1 faite + 2 vides rendues
  });
});
