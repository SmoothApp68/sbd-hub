/** @jest-environment node */
//
// 24/12/2026 (relecture de la PR « une réponse par coupure ») — LE PLAN DE CHARGES D'UNE LISTE SE LIT UNE FOIS.
// Chercher un cran, c'est demander le pas de la salle (`Moteur.pasDeSalle`) à chaque cran franchi : doser une reprise descend d'une dizaine de crans, et chaque « Oui » de
// l'année rejoue son retour. Chaque demande relisait toutes les séances des 24 derniers mois : avec trois « Oui », valider une série prenait trois fois plus de temps
// (banc de vitesse, profil `--oui`). Le résultat se garde avec la liste ; il ne sert que si la liste porte encore les mêmes séances.
// Le temps ne se teste pas ici (il dépend de la machine, le banc de vitesse le mesure) : on compte les lectures de la fenêtre de 24 mois, une par calcul.
process.env.TZ = 'Europe/Paris';
const Periode = require('../../v2/js/periode.js');
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/semaine.js');
const M = require('../../v2/js/moteur.js');

const COUPURE = '2026-06-01T10:00:00.000Z';
const ilYA = (jours) => new Date(Date.parse(COUPURE) - jours * 864e5).toISOString();
const une = (kg, jours) => ({ debut: ilYA(jours), palier: kg, retenues: [{ charge_kg: kg, reps: 5 }], votantes: [{ charge_kg: kg, reps: 5 }] });
const jeu = (...charges) => charges.map((kg, i) => une(kg, 7 * (charges.length - i)));
// Les calculs réellement faits : chacun lit une fois « il y a 24 mois ».
const calculs = (f) => {
  const cible = globalThis.THPeriode || Periode, vrai = cible.instantMoisAvant;
  let n = 0;
  cible.instantMoisAvant = function () { n++; return vrai.apply(this, arguments); };
  try { f(); } finally { cible.instantMoisAvant = vrai; }
  return n;
};

describe('le pas de la salle d’une liste : un calcul, puis la mémoire', () => {
  test('DISCRIMINANT — descendre de dix crans sur la même liste : un seul calcul (il y en avait dix)', () => {
    const liste = jeu(100, 102.5, 105, 107.5, 110, 112.5, 115, 117.5, 120, 122.5, 125);
    let charge = 125;
    const n = calculs(() => { for (let k = 0; k < 10; k++) charge = M.chargeVoisine(liste, COUPURE, charge, 'barre', -1); });
    expect(charge).toBe(100);
    expect(n).toBe(1);
  });
  test('la réponse rendue est une copie : la changer ne change pas la suivante', () => {
    const liste = jeu(115, 117.5, 120, 122.5, 125, 130);
    const p = M.pasDeSalle(liste, COUPURE);
    p.pas = 99;
    expect(M.pasDeSalle(liste, COUPURE)).toEqual({ pas: 2.5, nature: 'exact' });
  });
});

describe('la mémoire ne sert que pour la même question', () => {
  test('DISCRIMINANT — une séance remplacée EN PLACE dans la liste (une relecture) : le pas est recalculé', () => {
    const liste = jeu(100, 105, 110, 115, 120);
    expect(M.pasDeSalle(liste, COUPURE)).toEqual({ pas: 5, nature: 'exact' });
    // Les mêmes jours, d'autres charges : la liste est le même tableau, de la même longueur.
    jeu(100, 102.5, 105, 107.5, 110).forEach((se, i) => { liste[i] = se; });
    expect(M.pasDeSalle(liste, COUPURE)).toEqual({ pas: 2.5, nature: 'exact' });
  });
  test('une séance ajoutée à la liste : le pas est recalculé', () => {
    const liste = [une(100, 28), une(110, 21)];
    expect(M.pasDeSalle(liste, COUPURE)).toEqual({ pas: 10, nature: 'approche' });
    liste.push(une(120, 14), une(130, 7));
    expect(M.pasDeSalle(liste, COUPURE)).toEqual({ pas: 10, nature: 'exact' });
  });
  test('un autre jour : seules les séances d’avant ce jour comptent', () => {
    const liste = jeu(100, 105, 110, 115, 120);
    expect(M.pasDeSalle(liste, COUPURE)).toEqual({ pas: 5, nature: 'exact' });
    expect(M.pasDeSalle(liste, ilYA(30))).toBeNull();   // une seule séance avant ce jour-là : pas de plan de charges
  });
  test('aux haltères, les deux bandes du rack gardent chacune leur pas (2 kg sous 20 kg, 4 kg au-dessus)', () => {
    const liste = jeu(12, 14, 16, 18, 20, 24, 28, 32, 36);
    const bas = M.pasDeSalle(liste, COUPURE, 'haltere', 14, 1), haut = M.pasDeSalle(liste, COUPURE, 'haltere', 28, 1);
    expect([bas, haut]).toEqual([{ pas: 2, nature: 'exact' }, { pas: 4, nature: 'exact' }]);
    // Et dans l'autre ordre, sur une liste neuve : la première question posée ne décide pas de la réponse à la seconde.
    const autre = jeu(12, 14, 16, 18, 20, 24, 28, 32, 36);
    expect([M.pasDeSalle(autre, COUPURE, 'haltere', 28, 1), M.pasDeSalle(autre, COUPURE, 'haltere', 14, 1)]).toEqual([haut, bas]);
  });
  test('sans jour, rien (la garde de coupure reste devant la mémoire)', () => {
    expect(M.pasDeSalle(jeu(100, 105, 110, 115, 120), null)).toBeNull();
  });
});
