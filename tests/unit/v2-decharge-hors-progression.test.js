/** @jest-environment node */
//
// 25/12/2026 — LA DÉCHARGE NE COMPTE PAS DANS LA PROGRESSION (décision d'Aurélien ; specs/deltas/2026-12-25-decharge-hors-progression.md).
// Le défaut : le contrat jugeait chaque séance AVANT d'écarter les décharges. Une grosse série + reculs, au retour, plus lourde que la décharge et sous
// les reps, passait pour un essai raté : le coach l'oubliait et redemandait 100 kg × 7.

process.env.TZ = 'Europe/Paris';
global.self = global;
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const Courbe = require('../../v2/js/courbe.js');

const jour = (m, d) => new Date(Date.UTC(2026, m - 1, d, 17)).toISOString();
const PERIODES = [{ debut: '2026-10-26', fin: '2026-11-01' }];
// Une grosse série, puis deux reculs.
const seance = (id, debut, charge, reps, recul) => ({ seance: { id: id, debut: debut }, series: [
  { id: id + '0', charge_kg: charge, reps: reps, type_serie: 'travail', rang: 0, validee_a: debut },
  { id: id + '1', charge_kg: recul, reps: 8, type_serie: 'recul', rang: 1, validee_a: debut },
  { id: id + '2', charge_kg: recul, reps: 8, type_serie: 'recul', rang: 2, validee_a: debut }] });
const NORMALES = [seance('A', jour(10, 5), 100, 7, 85), seance('B', jour(10, 12), 100, 7, 85), seance('C', jour(10, 19), 100, 7, 85)];
const DECHARGE = seance('D', jour(10, 26), 90, 7, 77.5);
const RATEE = seance('E', jour(11, 2), 100, 3, 85);
const AVANT = jour(11, 9);
const IDS = ['A', 'B', 'C', 'D', 'E'];
const O = { slug: 'dc', mesure: 'charge_reps', reglage: 'normal', equipement: 'barre', intention: 'progresser', seancesSousConsigne: IDS, periodesAllegees: PERIODES };
const consigne = (groupes, plus) => M.consigneDExercice(groupes, null, AVANT, Object.assign({}, O, plus || {})).consigne;

describe('la séance d’après une décharge se juge comme une séance normale', () => {
  const sansDecharge = NORMALES.concat([RATEE]);
  const avecDecharge = NORMALES.concat([DECHARGE, RATEE]);

  test('100 × 7, décharge, 100 × 3 : la séance ratée est lue, la charge baisse comme sans décharge', () => {
    const k = consigne(avecDecharge);
    expect(k.fondement.date).toBe(RATEE.seance.debut);
    expect(k.ligne.charge).toBeLessThan(100);
    expect(k.ligne.charge).toBe(consigne(sansDecharge).ligne.charge);
  });

  test('avec une zone fixée par la routine : la même chose', () => {
    const zone = { zonePlan: 'mix', zonesDeRoutine: {}, zonesRecues: { A: ['mix'], B: ['mix'], C: ['mix'], D: ['mix'], E: ['mix'] } };
    expect(consigne(avecDecharge, zone).ligne.charge).toBe(95);
    expect(consigne(sansDecharge, zone).ligne.charge).toBe(95);
    expect(consigne(avecDecharge, zone).fondement.date).toBe(RATEE.seance.debut);
  });

  test('TÉMOIN — la même séance à 90 kg hors décharge reste une vraie séance', () => {
    expect(consigne(NORMALES.concat([DECHARGE]), { periodesAllegees: [] }).fondement.date).toBe(DECHARGE.seance.debut);
    expect(consigne(NORMALES.concat([DECHARGE])).fondement.date).toBe(NORMALES[2].seance.debut);
  });

  test('le même historique, avec puis sans la décharge déclarée : le calcul suit (jamais un résultat gardé en mémoire)', () => {
    const lues = (p) => M.chargesDeTravailDe(NORMALES.concat([DECHARGE]), null, Object.assign({}, O, { periodesAllegees: p })).map((x) => x.palier);
    expect(lues([])).toEqual([100, 100, 100, 90]);
    expect(lues(PERIODES)).toEqual([100, 100, 100]);
  });
});

describe('les autres lecteurs de la progression', () => {
  test('la version lestée part de l’exercice libre sans sa décharge', () => {
    const libre = (id, debut, reps) => ({ seance: { id: id, debut: debut }, series: reps.map((r, i) => ({ id: id + i, reps: r, charge_kg: null, type_serie: 'travail', rang: i, validee_a: debut })) });
    const normales = [libre('a', jour(10, 5), [10, 10, 10, 10]), libre('b', jour(10, 12), [10, 10, 10, 10]), libre('c', jour(10, 19), [10, 10, 10, 10])];
    const depart = (groupes, periodes) => M.consigneDExercice([], undefined, jour(11, 2), { mesure: 'charge_reps', equipement: M.EQUIPEMENT_LEST, intention: 'progresser', reglage: 'normal',
      periodesAllegees: periodes, libre: () => ({ groupes: groupes, etat: undefined, options: { mesure: 'reps', equipement: null, reglage: 'normal' } }) }).consigne;
    const avec = normales.concat([libre('d', jour(10, 26), [6, 6])]);
    expect(depart(avec, PERIODES)).toEqual(depart(normales, PERIODES));
    expect(depart(avec, []).n).toBe(2);
    expect(depart(avec, PERIODES).n).toBe(4);
  });

  test('« ce que tu fais d’ordinaire » : deux séances de décharge ne font pas l’ordinaire ; le record ne change pas', () => {
    const s = (j, charge, allegee) => ({ debut: jour(10, j), allegee: allegee, series: [{ id: 's' + j, type_serie: 'travail', charge_kg: charge, reps: 5 }] });
    const lire = (allegee) => Modele.recordsDeLExercice([s(1, 140, false), s(8, 130, false), s(15, 130, false), s(19, 130, false), s(26, 117.5, allegee), s(29, 117.5, allegee)],
      new Date(jour(11, 2)), { equipement: 'barre', exo: { slug: 'squat_barre', equipement: 'barre', mesure: 'charge_reps' } });
    expect(lire(false).ordinaire.charge).toBe(117.5);
    expect(lire(true).ordinaire.charge).toBe(130);
    expect(lire(true).lourde).toEqual(lire(false).lourde);
  });

  test('le trajet d’une courbe ne finit pas sur une décharge ; rien que des décharges : il se dit quand même', () => {
    const point = (m, d, valeur) => ({ valeur: valeur, charge: valeur - 20, reps: 5, mode: 'projection', debut: jour(m, d) });
    const l = [point(9, 7, 140), point(10, 19, 145), point(10, 26, 126)];
    const maintenant = new Date(jour(11, 2));
    expect(Courbe.trajet(l, 'charge', maintenant).fin).toBe(126);
    expect(Courbe.trajet(l, 'charge', maintenant, PERIODES).fin).toBe(145);
    expect(Courbe.trajet([l[2]], 'charge', maintenant, PERIODES).fin).toBe(126);
  });
});
