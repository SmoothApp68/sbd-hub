/** @jest-environment node */
//
// 25/12/2026 — AVEC UN LEST, LE RECUL SE LIT SUR LE CORPS ET LE LEST (specs/deltas/2026-12-25-le-lest-recule-corps-compris.md).
// Quelqu'un de 80 kg avec 40 kg de lest soulève 120 kg. Raté de loin, l'ancien calcul retirait 5 % du LEST (2 kg) : 37,5 kg, soit 2 % de la charge réelle. Séances SYNTHÉTIQUES.
process.env.TZ = 'Europe/Paris';
['modele', 'palier', 'profil', 'periode', 'poids', 'reco'].forEach((f) => require('../../v2/js/' + f + '.js'));
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const Profil = require('../../v2/js/profil.js');
const Reco = require('../../v2/js/reco.js');
const M = require('../../v2/js/moteur.js');
const Seance = require('../../v2/js/seance.js');
const Plan = require('../../v2/js/plan.js');

const esp = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ');
const jour = (i) => new Date(Date.UTC(2026, 9, 1 + i * 4, 17)).toISOString();
const groupes = (seances) => seances.map((ss, i) => ({ seance: { id: 'H' + i, debut: jour(i) },
  series: ss.map(([kg, reps, res], j) => ({ id: i + '-' + j, session_id: 'H' + i, exercise_slug: 'x', rang: j + 1, type_serie: 'travail', charge_kg: kg, reps, rpe: null,
    ressenti: res || null, validee_a: new Date(Date.parse(jour(i)) + j * 18e4).toISOString() })) }));
const calcul = (seances, corps, extra) => M.consigneDExercice(groupes(seances), {}, jour(seances.length), Object.assign({ slug: 'x', mesure: 'charge_reps', equipement: 'lest', charge: 'ajoutee',
  reglage: 'franc', intention: 'progresser', edition: false, isolation: false, objectif: 'force', zone: 'lourd', debutant: false, corps, seancesSousConsigne: seances.map((_, i) => 'H' + i) }, extra || {}));
const S = (kg, reps, res, n = 3) => Array.from({ length: n }, () => [kg, reps, res]);
const charge = (seances, corps, extra) => (calcul(seances, corps, extra).consigne.ligne || {}).charge;
const BARRE = { equipement: 'barre', charge: 'absolue' };
const tenue = (P) => S(P, 5, 'reste_2');
const RATE = (P) => [tenue(P), S(P, 1, 'reste_0')];                       // une rep, à fond : raté de loin
const ZERO = (P) => [tenue(P), tenue(P), tenue(P), S(P, 0, null)];        // aucune rep, sur une charge tenue trois fois

describe('la séance d’après', () => {
  test.each([[40, 27.5], [20, 7.5], [10, 2.5], [5, 2.5]])('⚠️ DISCRIMINANT — %s kg de lest × 1 à fond, à 80 kg de corps : %s kg', (P, vers) => {
    expect(charge(RATE(P), 80)).toBe(vers);
  });
  test.each([[40, 35], [20, 15], [10, 5], [5, 2.5]])('⚠️ DISCRIMINANT — 0 rep à %s kg, une charge tenue : 5 %% de la charge réelle, %s kg', (P, vers) => {
    const k = calcul(ZERO(P), 80).consigne;
    expect(k.etat).toBe('zero_rep');
    expect(k.ligne.charge).toBe(vers);
  });
  test('120 kg réels ratés de loin donnent la même charge réelle, à la barre ou avec un lest', () => {
    expect(charge(RATE(120), 0, BARRE)).toBe(107.5);
    expect(charge(RATE(40), 80) + 80).toBe(107.5);
  });
  test('⚠️ sans pesée, la charge réelle n’est pas connue : le recul reste sur le lest, sans estimation', () => {
    expect(charge(RATE(40), null)).toBe(37.5);
    expect(charge(ZERO(40), null)).toBe(37.5);
  });
  test('⚠️ après un raté, le recul s’arrête au plus petit lest, jamais à 0 kg', () => {
    [2.5, 5, 10, 20].forEach((P) => [60, 80, 110].forEach((corps) => [RATE(P), ZERO(P), [tenue(P), S(P, 0, null), S(P, 0, null)]].forEach((h) => {
      const c = charge(h, corps);
      if (c !== undefined) expect(c).toBeGreaterThan(0);
    })));
  });
  test('hors lest, rien ne bouge : 125 kg à la barre, 0 rep, 5 % de 125', () => {
    expect(charge(ZERO(125), 0, BARRE)).toBe(120);
    expect(charge(ZERO(125), undefined, BARRE)).toBe(120);
  });
});

describe('les mots disent que le corps compte', () => {
  const zero = (corps) => esp(M.pourquoiConsigne({ etat: 'zero_rep', zone: 'lourd', palier: 40, ligne: { charge: 35, vise: 5 },
    fondement: { zeroRep: Object.assign({ charge: 40, series: 1, vers: 35, visees: 5, bornee: false }, corps ? { corps: true } : {}) } }).etat);
  test('⚠️ DISCRIMINANT — 0 rep avec un lest : « 95 % de cette charge, ton poids de corps compris »', () => {
    expect(zero(true)).toContain('95 % de cette charge, ton poids de corps compris : 35 kg × 5.');
    expect(zero(false)).toContain('95 % de cette charge : 35 kg × 5.');
  });
  test('⚠️ DISCRIMINANT — « On allège », après un long blocage en force : les 5 % disent « ton poids de corps compris »', () => {
    const phrase = (P, corps, extra) => {
      const r = calcul(Array.from({ length: 20 }, () => S(P, 4, 'reste_0')), corps, extra);
      return esp(M.detailAlleger(M.propositionAlleger(r.consigne, r.alleger, 3), { serie: true, degressive: true }, r.consigne.palier));
    };
    expect(phrase(40, 80)).toContain('On allège : 35 kg au lieu de 40 kg, environ 5 % de moins, ton poids de corps compris, mêmes séries');
    expect(phrase(40, null)).toContain('On allège : 37,5 kg au lieu de 40 kg, environ 5 % de moins, mêmes séries');
    expect(phrase(120, 0, BARRE)).toContain('On allège : 115 kg au lieu de 120 kg, environ 5 % de moins, mêmes séries');
  });
  test('⚠️ la consigne porte ce fait seulement quand la pesée est connue', () => {
    expect(calcul(ZERO(40), 80).consigne.fondement.zeroRep.corps).toBe(true);
    expect(calcul(ZERO(40), null).consigne.fondement.zeroRep).not.toHaveProperty('corps');
    expect(calcul(ZERO(125), 0, BARRE).consigne.fondement.zeroRep).not.toHaveProperty('corps');
  });
});

describe('pendant la séance, la même charge réelle', () => {
  // Une séance entière par `Plan.planDeSeance` : une séance tenue avant, puis des séries validées aujourd'hui à la charge demandée.
  const apres = (P, corps, faites, extra, fiche) => {
    let k = 0; const id = () => 's' + (++k);
    const r = calcul([S(P, 4, 'reste_2')], corps, extra);   // 27/12/2026 : 4 reps, la charge demandée reste P (à 5, la charge nouvelle viendrait)
    let se = Seance.ajouterExercice(Seance.creer({ id: 'S', userId: 'u', idSerie: id }), 'x', id, { series: 4 });
    se.exercices[0].series.forEach((s) => { s.reps_visees = r.consigne.ligne.vise; });
    faites.forEach(([reps, res], i) => {
      se = Seance.valider(Seance.modifierSerie(se, 0, i, { charge_kg: r.consigne.ligne.charge, reps, ressenti: res }), 0, i, new Date(Date.parse(jour(1)) + (i + 1) * 24e4));
    });
    const e = { seance: { id: 'S', debut: jour(1), edition: false, exercices: se.exercices, gestes: se.gestes }, consignes: { x: Object.assign({ pas: 2.5 }, r) }, reglage: 'franc', objectif: 'force',
      paris: [], phase: null, debutant: false, catalogue: { x: Object.assign({ equipement: 'aucun', mesure: 'charge_reps', charge: 'ajoutee', coef_pdc: 1, nom: 'x' }, fiche) } };
    const p = Plan.planDeSeance(e);
    expect(Plan.verifierPlan(p, e).erreurs).toEqual([]);
    return esp(p.exercices[0].rate.phrase);
  };
  const DEUX_RATEES = [[1, 'reste_0'], [1, 'reste_0']];
  test('⚠️ DISCRIMINANT — 40 kg de lest à 80 kg de corps finit comme 120 kg à la barre : 27,5 + 80 = 107,5', () => {
    expect(apres(40, 80, DEUX_RATEES)).toContain('On passe à 27,5 kg');
    expect(apres(120, 0, DEUX_RATEES, BARRE, { equipement: 'barre', charge: 'absolue', coef_pdc: null })).toContain('On passe à 107,5 kg');
  });
  test('sans pesée : un cran sous le lest, comme avant', () => expect(apres(40, null, DEUX_RATEES)).toContain('On passe à 37,5 kg'));
  test('⚠️ une charge ratée de peu ne bouge pas plus qu’avant', () => {
    [80, null].forEach((corps) => expect(apres(40, corps, [[3, 'reste_0'], [2, 'reste_0']])).toContain('Même charge'));
  });
});

describe('la durée d’un premier bloc part du conseil affiché', () => {
  const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
  const debut = app.indexOf('  function semainesDuPremierBloc()');
  const code = app.slice(debut, app.indexOf('\n  }\n', debut) + 4);
  const semaines = (profil) => vm.runInNewContext(code + '\nsemainesDuPremierBloc();', { Reco, Profil, Moteur: M, profil });
  test.each([['moins_1_an', 6], ['1_a_3_ans', 4], ['3_a_5_ans', 4], ['plus_5_ans', 4]])('⚠️ DISCRIMINANT — %s : %s semaines, le premier conseil de la feuille', (anciennete, attendu) => {
    const profil = { objectif: 'force', anciennete };
    const conseil = Reco.pour('bloc', Profil.profilDuCoach(profil));
    expect(conseil.cles[0]).toBe(attendu);
    expect(semaines(profil)).toBe(attendu);
  });
  test('profil inconnu : la durée par défaut de l’app', () => expect(semaines(null)).toBe(M.SEMAINES_BLOC_DEFAUT));
  test('⚠️ la feuille et la carte lisent la même fonction, plus la constante', () => {
    expect(app.match(/semainesDuPremierBloc\(\)/g)).toHaveLength(3);
    expect(app.match(/Moteur\.SEMAINES_BLOC_DEFAUT/g)).toHaveLength(1);
  });
});
