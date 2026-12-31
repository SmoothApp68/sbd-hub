/** @jest-environment node */
//
// 23/12/2026 — UN JOUR SANS, PUIS RETOUR À TA CHARGE (specs/deltas/2026-12-23-un-jour-sans.md) : le premier raté de loin d'une charge tenue allège UNE séance ; le deuxième de suite baisse
// pour de bon ; une charge jamais tenue baisse tout de suite. 0, 1, 2 ou 3 reps : jamais plus lourd pour qui en a fait moins. Séances SYNTHÉTIQUES.
process.env.TZ = 'Europe/Paris';
['modele', 'palier', 'profil', 'periode', 'generateur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
const R = require('../../v2/js/routines.js');

const jour = (i) => new Date(Date.UTC(2026, 9, 1 + i * 4, 17)).toISOString();
const groupes = (seances) => seances.map((ss, i) => ({
  seance: { id: 'H' + i, debut: jour(i) },
  series: ss.map((t, j) => {
    const [cr, res] = t.split(':'); const [c, r] = cr.split('x');
    return { id: i + '-' + j, session_id: 'H' + i, exercise_slug: 'x', rang: j + 1, type_serie: 'travail', charge_kg: +c, reps: +r, rpe: null, ressenti: res ? 'reste_' + res : null, validee_a: new Date(Date.parse(jour(i)) + j * 18e4).toISOString() };
  })
}));
const calcul = (seances, extra) => M.consigneDExercice(groupes(seances), {}, jour(seances.length), Object.assign({ slug: 'x', mesure: 'charge_reps', equipement: 'barre', reglage: 'normal', intention: 'progresser',
  edition: false, objectif: 'muscle', debutant: false, anciennete: '1_3_ans', seancesSousConsigne: seances.map((_, i) => 'H' + i) }, extra || {}));
const consigne = (seances, extra) => calcul(seances, extra).consigne;
const fois = (t, n) => Array(n).fill(t);
const sain = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ');

// La séance du jour par le VRAI plan : `faites` = [[charge, reps, effort], …].
let k = 0; const id = () => 's' + (++k);
function seance(seances, extra, faites, o) {
  const n = seances.length, d = calcul(seances, extra);
  let se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: id }), 'x', id, Object.assign({ series: 4 }, o || {}));
  (faites || []).forEach(([c, r, e], i) => {
    se = S.modifierSerie(se, 0, i, { charge_kg: c, reps: r });
    if (e) se = S.definirEffort(se, 0, i, { rpe: null, ressenti: 'reste_' + e });
    se = S.valider(se, 0, i, new Date(Date.parse(jour(n)) + (i + 1) * 4 * 60000));
  });
  const e = { seance: { id: 'S', debut: jour(n), edition: false, exercices: se.exercices, gestes: [] }, consignes: { x: d }, reglage: 'normal', paris: [], objectif: 'muscle', suites: {},
    debutant: !!(extra && extra.debutant), catalogue: { x: { nom: 'Exercice', equipement: (extra && extra.equipement) || 'barre', polyarticulaire: true, muscles_primaires: ['pectoraux'] } } };
  const plan = T.planDeSeance(e);
  return { x: plan.exercices[0], erreurs: T.verifierPlan(plan, e).erreurs };
}

const MIX = { correction: 'mix' };
const tenue = fois('40x8:1', 3), leger = fois('37.5x8:1', 3), rate = (n) => fois('40x' + n + (n ? ':0' : ''), 3);
const recul = (c) => c.fondement.recul || {};

describe('le premier raté de loin d’une charge tenue', () => {
  test('⚠️ 40 kg tenus deux fois, puis 40 × 3 : UN recul, une seule séance, aux reps demandées', () => {
    const r = seance([tenue, tenue, rate(3)], MIX);
    expect(r.x.consigne.ligne).toMatchObject({ charge: 37.5, vise: 8 });
    expect(recul(r.x.consigne).jourSans.retour).toBe(true);
    expect(sain(r.x.entete.gris)).toMatch(/Sous tes 6-8 : je baisse à 37,5 kg × 8 pour cette séance\.$/);
    expect(r.erreurs).toEqual([]);
  });
  test('⚠️ la séance plus légère passée, la charge de travail revient, au niveau tenu', () => {
    const r = seance([tenue, tenue, rate(3), leger], MIX);
    expect(r.x.consigne.etat).toBe('retour_jour_sans');
    expect(r.x.consigne.ligne).toMatchObject({ charge: 40, vise: 8 });
    expect(sain(r.x.entete.gris)).toBe('Je reviens à ta charge de travail : 40 kg × 8.');
    expect(sain(JSON.stringify(r.x.pourquoi))).toMatch(/tes 3 reps à 40 kg ne changent pas ta charge de travail/);
    expect(r.erreurs).toEqual([]);
  });
  test('la séance plus légère ratée sous la zone : pas de retour', () => {
    expect(consigne([tenue, tenue, rate(3), fois('37.5x4:0', 3)], MIX).etat).not.toBe('retour_jour_sans');
  });
  test('la séance plus légère faite à la charge de travail et tenue : une séance ordinaire', () => {
    const c = consigne([tenue, tenue, rate(3), tenue], MIX);
    expect(c.etat).not.toBe('retour_jour_sans');
    expect(c.ligne.charge).toBe(40);
  });
  test('⚠️ en séance : « Pour finir aujourd’hui », jamais « On passe à »', () => {
    const r = seance([tenue, tenue, tenue], MIX, [[40, 3, '0']]);
    expect(r.x.rate.pourFinir).toBe(true);
    expect(sain(r.x.rate.phrase)).toMatch(/Pour finir aujourd’hui : 35 kg/);
    expect(r.erreurs).toEqual([]);
  });
  test.each([['débutant', { debutant: true }], ['65 ans et plus, Forme', { protegee: true }]])('%s : le même recul, sans retour imposé (un cran à la fois)', (_, p) => {
    const c = consigne([tenue, tenue, rate(3)], Object.assign({}, MIX, p));
    expect(c.ligne.charge).toBe(37.5);
    expect(recul(c).jourSans.retour).toBe(false);
    expect(consigne([tenue, tenue, rate(3), leger], Object.assign({}, MIX, p)).etat).not.toBe('retour_jour_sans');
  });
});

describe('pour de bon', () => {
  test('⚠️ une charge tenue UNE fois, ou jamais : pas de jour sans, l’estimation', () => {
    const c = consigne([tenue, rate(3)], MIX);
    expect(c.ligne.charge).toBe(35);
    expect(recul(c).jourSans).toBeUndefined();
    const m = consigne([tenue, tenue, fois('50x1:0', 3)], MIX);   // une montée ratée de loin : la charge tenue reste la référence
    expect(recul(m).jourSans).toBeUndefined();
    expect(m.ligne.charge).toBe(40);
  });
  test('⚠️ deux ratés de loin de suite', () => {
    for (const h of [[rate(3), rate(3)], [rate(0), leger, rate(3)]]) {
      const c = consigne([tenue, tenue].concat(h), MIX);
      expect(c.ligne.charge).toBe(35);
      expect(recul(c).jourSans).toBeUndefined();
    }
  });
  test('⚠️ un raté de loin puis un 0 rep : pas un deuxième jour sans', () => {
    const c = consigne([tenue, tenue, rate(3), leger, rate(0)], MIX);
    expect(c.etat).toBe('zero_rep');
    expect(c.fondement.zeroRep.jourSans).toBeUndefined();
  });
  test('une charge retenue ensuite rouvre le droit à un jour sans', () => {
    expect(recul(consigne([tenue, tenue, rate(3), leger, tenue, rate(3)], MIX)).jourSans).toBeTruthy();
  });
});

describe('⚠️ plus de reps ne donne jamais une suite plus légère', () => {
  const avant = { 'tenue deux fois': [tenue, tenue], 'tenue une fois': [tenue], 'après un raté': [tenue, tenue, rate(3)], 'après un raté et la légère': [tenue, tenue, rate(3), leger], 'après un 0 et la légère': [tenue, tenue, rate(0), leger] };
  const profils = [{}, { debutant: true }, { protegee: true }];
  test.each(Object.keys(avant))('%s', (cas) => {
    for (const p of profils) for (const equipement of ['barre', 'machine', 'haltere']) {
      const suites = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => consigne(avant[cas].concat([rate(n)]), Object.assign({ equipement }, MIX, p)).ligne.charge);
      suites.forEach((c, n) => { if (n) expect([equipement, n, c >= suites[n - 1]]).toEqual([equipement, n, true]); });
    }
  });
});

test('la séance plus légère ne se compte pas : ni pari vérifié, ni stagnation', () => {
  const r = seance([tenue, tenue, rate(3)], MIX);
  expect(r.x.paris.length).toBeGreaterThan(0);
  expect(r.x.paris.every((q) => q.fondement.jourSans === true)).toBe(true);
});
