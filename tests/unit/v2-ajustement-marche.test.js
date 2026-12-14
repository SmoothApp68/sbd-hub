/** @jest-environment node */
//
// 14/12/2026 (décision d'Aurélien, MOTEUR §9.14 bis delta) — UNE SÉRIE À MOINS D'UNE MARCHE DE SA LIGNE EST UN AJUSTEMENT, PAS UN CHOIX.
// Sur du matériel à crans irréguliers (pile, poulie, machine), la charge tapée à moins d'un cran de la charge de travail veut dire « ma machine n'a pas
// cette charge » : ni élan, ni « plus léger », ni proposition ; la suite part de la charge tapée, la phrase le dit une fois.
require('../../v2/js/palier.js');
require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
const M = require('../../v2/js/moteur.js');

const nb = (t) => String(t).replace(/[\u00a0\u202f\u2009]/g, ' ');
const consigne = (marche) => ({
  etat: 'progression', zone: 'hypertrophie', palier: 60, n: 3, ligne: { charge: 60, vise: 10 }, haut: null,
  fondement: marche === undefined ? { marche: { haut: 5, bas: 5 } } : (marche === null ? {} : { marche })
});
const serie = (charge, reps) => ({ charge_kg: charge, reps, rpe: null, ressenti: null });
const apres = (c, faites) => M.reactionPour(c, faites, null, null);

describe('ajustement à moins d\'une marche', () => {
  test('62 kg sur une ligne à 60 (marche 5) : ni élan ni proposition, la suite part de 62, une phrase', () => {
    const r = apres(consigne(), [serie(62, 10)]);
    expect(r.message).toMatchObject({ type: 'ajuste', charge: 62, prevue: 60 });
    expect(r.plan.map((l) => l.charge)).toEqual([60, 62, 62]);
    expect(r.plan.map((l) => l.source)).toEqual(['consigne', 'consigne', 'consigne']);
    expect(nb(M.phraseReaction(r.message, 'hypertrophie'))).toBe('62 kg × 10 : je note que ta machine n\'a pas 60 kg. La suite part de 62 kg.');
  });
  test('58 kg : pas de « plus léger », la suite part de 58', () => {
    const r = apres(consigne(), [serie(58, 10)]);
    expect(r.message.type).toBe('ajuste');
    expect(r.plan.map((l) => l.charge)).toEqual([60, 58, 58]);
  });
  test('à une marche pleine (65) ou plus : le comportement d\'avant (élan)', () => {
    const r = apres(consigne(), [serie(65, 10)]);
    expect(r.message === null || r.message.type !== 'ajuste').toBe(true);
    expect(r.plan.map((l) => l.charge)).toEqual([60, 65, 65]);
  });
  test('60 kg tapé à 55 (une marche pleine en dessous) : « plus léger », comme avant', () => {
    const r = apres(consigne(), [serie(55, 10)]);
    expect(r.message).toMatchObject({ type: 'plus_leger' });
  });
  test('sans marche connue (barre, haltères, rien lu) : aucun ajustement', () => {
    const r = apres(consigne(null), [serie(62, 10)]);
    expect(r.message === null || r.message.type !== 'ajuste').toBe(true);
    const r2 = apres(consigne(null), [serie(58, 10)]);
    expect(r2.message).toMatchObject({ type: 'plus_leger' });
  });
  test('la série qui suit à la charge ajustée ne redit rien', () => {
    const r = apres(consigne(), [serie(62, 10), serie(62, 10)]);
    expect(r.message === null || r.message.type !== 'ajuste').toBe(true);
    expect(r.plan.map((l) => l.charge)).toEqual([60, 62, 62]);
  });
});

// Le plan complet : la phrase passe I26 (chaque chiffre est cité), les lignes passent `verifierPlan`.
describe('ajustement dans le plan de la séance', () => {
  global.self = global;
  process.env.TZ = 'Europe/Paris';
  require('../../v2/js/semaine.js');
  require('../../v2/js/periode.js');
  require('../../v2/js/generateur.js');
  require('../../v2/js/reserve.js');
  const S = require('../../v2/js/seance.js');
  const T = require('../../v2/js/plan.js');
  const CAT = { presse_machine: { slug: 'presse_machine', nom: 'Presse', equipement: 'machine', mesure: 'charge_reps', nature: 'force',
    muscles_primaires: ['quadriceps'], muscles_secondaires: [], muscles_stabilisateurs: [] } };
  let n = 0;
  const brute = (kg, reps) => ({ id: 'x' + (++n), rang: n, charge_kg: kg, reps, rpe: null, ressenti: null, type_serie: 'travail', exercise_slug: 'presse_machine' });
  // Cinq séances en crans de 5 kg (40 … 60) : le pas de la machine est exact, la marche vaut 5.
  const groupes = [40, 45, 50, 55, 60].map((kg, i) => ({ seance: { id: 'H' + i, debut: '2026-10-' + String(1 + 7 * i).padStart(2, '0') + 'T18:00:00+00:00' },
    series: [0, 1, 2].map(() => brute(kg, 10)) }));
  const consigneReelle = () => M.consigneDExercice(groupes, undefined, '2026-11-04T10:00:00+00:00',
    { mesure: 'charge_reps', equipement: 'machine', intention: 'progresser', edition: false, reglage: 'normal', famille: null }).consigne;
  const jouer = (charges) => {
    let k = 0; const id = () => 'a-s' + (++k);
    let se = S.creer({ id: 'S', userId: 'u', idSerie: id });
    se = S.ajouterExercice(se, 'presse_machine', id, { series: 3 });
    charges.forEach((ch, j) => {
      se = S.modifierSerie(se, 0, j, { charge_kg: ch, reps: 10 });
      se = S.valider(se, 0, j, new Date(Date.UTC(2026, 10, 4, 10, 0, 0) + (j + 1) * 150000));
    });
    const e = { seance: { id: 'S', debut: '2026-11-04T10:00:00Z', edition: false, exercices: se.exercices, gestes: se.gestes },
      consignes: { presse_machine: { consigne: consigneReelle(), contexte: { cran: 65, haut: null }, pas: 5 } },
      reglage: 'normal', paris: [], objectif: 'muscle', catalogue: CAT, menagerProfil: [] };
    return { e, p: T.planDeSeance(e) };
  };
  test('la consigne d\'une machine porte sa marche ; celle d\'une barre n\'en porte pas', () => {
    const k = consigneReelle();
    expect(k.fondement.marche).toMatchObject({ haut: 5 });
    const b = M.consigneDExercice(groupes, undefined, '2026-11-04T10:00:00+00:00',
      { mesure: 'charge_reps', equipement: 'barre', intention: 'progresser', edition: false, reglage: 'normal', famille: null }).consigne;
    expect(b.fondement.marche).toBeUndefined();
  });
  test('62 kg sur la charge de travail : la phrase, les lignes et les invariants', () => {
    const k = consigneReelle();
    const { e, p } = jouer([Math.round((k.ligne.charge + 2) * 10) / 10]);
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
    expect(T.verifierPhrases(p)).toEqual([]);
    expect(nb(JSON.stringify(p))).toMatch(/je note que ta machine n'a pas/);
  });
});
