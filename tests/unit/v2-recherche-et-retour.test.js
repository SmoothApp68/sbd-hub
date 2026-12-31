/** @jest-environment node */
//
// 23/12/2026 — LA SECONDE RELECTURE DU COACH (specs/deltas/2026-12-23-recherche-et-retour.md) : d'où repart une charge ratée, ce que la recherche retient,
// ce que la séance propose quand il ne reste rien à changer. Séances SYNTHÉTIQUES.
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
const DEB = { debutant: true, anciennete: 'moins_1_an', seancesSousConsigne: [] };   // des séances faites sans consigne du coach : la recherche les lit, `chargeManquee` ne les juge pas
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
const calage = (seances, extra, faites) => seance(seances, Object.assign({}, DEB, extra || {}), faites || [], { reps_visees: 10 });
const premiere = (r) => r.x.lignes.find((l) => l.calage).prerempli.charge_kg;

describe('la recherche rouverte vers le bas part de la charge du retour', () => {
  test('⚠️ CHA-2 — 80 kg tenus, 100 kg × 1 : le débutant repart à 80 kg, pas à 95 ; la phrase ne dit pas « je pars de là »', () => {
    const r = calage([fois('80x9', 3), fois('80x9', 3), fois('100x1', 3)]);
    expect(premiere(r)).toBe(80);
    expect(sain(r.x.calage.libelles.pourquoi)).toBe('100 kg était trop lourd : je repars à 80 kg et je corrige dès la première série.');
    expect(r.erreurs).toEqual([]);
  });
  test('⚠️ CHA-3 — la même charge ratée deux fois : « trop lourd » ne repropose jamais cette charge', () => {
    const r = calage([fois('50x9', 3), fois('50x8', 3), fois('50x8', 3)], { correction: 'hypertrophie' });
    expect(r.x.calage).toBeTruthy();
    expect(premiere(r)).toBe(47.5);
    expect(r.erreurs).toEqual([]);
  });
  test('une charge plus légère tenue le jour du raté ne remonte pas la suivante : 130 kg tenus, 140 kg × 3 → 130 kg', () => {
    expect(premiere(calage([fois('130x9', 3), fois('130x9', 3), fois('140x3', 3)], { equipement: 'machine' }))).toBe(130);
  });
});

describe('la charge ratée borne la recherche, d’où qu’elle s’ouvre', () => {
  test('⚠️ CHA-4 — 7,5 kg × 3, puis 5 kg × 15 : la proposition reste sous 7,5 kg', () => {
    const r = calage([fois('5x14:1', 3), fois('7.5x3:0', 2)], { equipement: 'poulie' }, [[5, 15, '3_plus']]);
    expect(r.x.calage.suivante.charge).toBeLessThan(7.5);
    expect(r.erreurs).toEqual([]);
  });
  test('⚠️ COA-1 — la zone change après une charge restée à 0 rep : la recherche s’en souvient', () => {
    const H = [['40x12:1', '40x12:1', '50x0'], fois('40x14:1', 3)];
    expect(consigne(H, DEB).fondement.rouvert.echec).toBe(50);
    const r = calage(H, {}, [[40, 15, '3_plus']]);
    expect(r.x.calage.suivante.charge).toBeLessThan(50);
    expect(r.erreurs).toEqual([]);
  });
  test('⚠️ COA-1 — deux charges ratées le même jour : la plus légère fait la borne, une série réussie entre les deux ne la cache pas', () => {
    expect(consigne([['40x12:1', '40x12:1', '50x0', '45x0'], fois('40x14:1', 3)], DEB).fondement.rouvert.echec).toBe(45);
  });
});

describe('ce que la recherche demande', () => {
  test('⚠️ CHA-5 — à reps égales, moins de réserve ne propose jamais plus lourd ; sans réponse, la règle d’avant', () => {
    const saut = (e, kg, eq) => M.calagePremiereFois({ debutant: true, equipement: eq, reps: 7, series: [], depart: { verdict: 'trop_legere', charge: kg, reps: 11, reserve: e, fine: e, tenue: null, echec: null } }).suivante.charge;
    [[40, 'barre'], [20, 'poulie'], [60, 'machine']].forEach(([kg, eq]) => {
      const c = [0, 1, 2].map((e) => saut(e, kg, eq));
      expect([eq, c[0] <= c[1] && c[1] <= c[2]]).toEqual([eq, true]);
      expect([eq, c[0] > kg]).toEqual([eq, true]);
    });
    expect(saut(0, 7.5, 'poulie')).toBe(7.5);   // 27/12/2026 : 7,5 → 10 kg (+33 %) est hors de portée (`v2-bloc-tenable`)
    expect(saut(0, 40, 'barre')).toBe(45);
    expect(saut(null, 40, 'barre')).toBe(50);
  });
  test('⚠️ COA-2 — la charge reprise telle quelle vise une rep de plus que la dernière fois, pas le milieu de la zone', () => {
    const c = consigne([fois('100x12:1', 3), fois('100x13:1', 3)], { equipement: 'machine' });
    expect(c.fondement.rouvert).toMatchObject({ verdict: 'inconnue', charge: 100, vise: 14 });
  });
});

describe('CHA-6 — la baisse lit ce qui a été tenu le jour du raté', () => {
  const bon = fois('100x9:1', 3), apres = (l) => consigne([bon, l])   /* UNE séance tenue : pas encore un jour sans */.ligne.charge;
  test('⚠️ 100 kg ratés, puis 90 kg tenus dans la même séance : 90 kg la fois d’après', () => {
    expect(apres(['100x6:0', '100x5:0'])).toBe(87.5);
    expect(apres(['100x6:0', '100x5:0', '90x10:1', '90x10:1'])).toBe(90);
  });
  test('⚠️ DISCRIMINANT — 90 kg faits AVANT le raté (une montée) ne disent rien de la suite', () => {
    expect(apres(['90x10:1', '100x6:0', '100x5:0'])).toBe(87.5);
  });
  test('⚠️ une charge tenue juste sous celle du raté s’arrête au premier palier de baisse', () => {
    expect(apres(['100x6:0', '100x5:0', '97.5x10:1', '97.5x10:1'])).toBe(95);
  });
});

describe('gros cran — la tolérance de quelques reps ne vaut que le temps de s’installer à la charge', () => {
  const apres = (H, eq) => consigne(H.map((q) => fois(q, 3)), { equipement: eq || 'machine' });
  test('⚠️ 40 kg tenus à 8 reps, puis 3, 3, 3 : la charge baisse dès la séance suivante, comme ailleurs', () => {
    ['machine', 'barre', 'poulie', 'haltere'].forEach((eq) => {
      const c = apres(['40x8:1', '40x8:1', '40x3:0'], eq);
      expect([eq, c.ligne.charge < 40]).toEqual([eq, true]);
      expect(c.fondement.recul).toMatchObject({ cause: 'hors_zone', depuis: 40, seances: 1, attendu: 6 });
    });
  });
  test('⚠️ DISCRIMINANT — la charge vient d’être montée d’un gros cran, jamais tenue au bas de la zone : elle reste', () => {
    expect(apres(['35x8:1', '35x8:1', '40x4:1', '40x4:1']).ligne.charge).toBe(40);
  });
  test('une ou deux reps manquantes : la même charge d’abord', () => {
    expect(apres(['40x8:1', '40x8:1', '40x5:0']).ligne.charge).toBe(40);
  });
});

describe('en séance', () => {
  const H = [fois('60x7:1', 4), fois('60x7:1', 4)];   // 27/12/2026 : 7 reps, sous le haut de la zone (à 8, la charge nouvelle viendrait)
  test('⚠️ SOIR-5 — débutant, 5 reps à 0 en réserve : la phrase « à fond » parle, la réaction au raté se tait chez lui', () => {
    const r = seance(H, { debutant: true }, [[60, 5, '0']]);
    expect(r.x.message.type).toBe('a_fond_suite');
    expect(r.x.lignes[1].vise).toBe(4);
  });
  test('DISCRIMINANT — ailleurs, la réaction au raté parle seule', () => {
    const r = seance(H, {}, [[60, 5, '0']]);
    expect(r.x.message).toBeNull();
    expect(r.x.rate.charge.action).toBe('baisse');
  });
  test('⚠️ RJB-2 — il ne reste que la ligne de test, qui garde sa charge : ni « Pour finir aujourd’hui » ni « Prendre »', () => {
    const quatre = fois(fois('60x8:1', 4), 4), o = { objectif: 'force', equipement: 'machine' };
    const avec = (faites) => seance(quatre, o, faites, { reps_visees: 8 }).x;
    const fin = avec([[60, 11], [65, 8], [65, 5]]);
    expect(fin.lignes[3].role).toBe('test');
    expect(fin.rate).toBeFalsy();
    expect(avec([[60, 8], [60, 5]]).rate.boutons[0].cle).toBe('prendre');   // il reste une série de travail : le bouton sert
  });
});

describe('le constat dit les séries vraiment faites', () => {
  const dit = (avant, jourJ) => {
    const H = [avant, avant, jourJ], o = (n) => ({ seancesSousConsigne: H.slice(0, n).map((_, i) => 'H' + i), equipement: 'haltere' });
    return sain(M.constatDe(calcul(H.slice(0, 2), o(2)).consigne, calcul(H, o(3)).consigne, 'normal', null, jour(2)).verdict);
  };
  test('⚠️ une hausse : toutes les séries des deux séances', () => {
    expect(dit(['16x8:1', '16x6:1'], ['16x7:1', '16x8:1'])).toMatch(/^16 kg : 8, 6 .*, puis 7, 8 aujourd'hui/);
  });
  test('⚠️ DISCRIMINANT — 8, 6 puis 7, 7 : le total ne monte pas, aucune hausse n’est dite', () => {
    expect(dit(['16x8:1', '16x6:1'], ['16x7:1', '16x7:1'])).not.toMatch(/puis/);
  });
});

describe('SOIR-7 — « Annuler » rend les reps d’avant les séries plus légères', () => {
  const routine = (reps) => ({ id: 'r', exercices: [{ exercise_slug: 'squat', series: reps.map((r, i) => ({ id: 's' + i, rang: i + 1, type_serie: 'travail', reps: r })) }] });
  const reps = (ex) => ex[0].series.map((s) => s.reps);
  const enReculs = (rt) => Object.assign({}, rt, { exercices: R.reculsDansLaRoutine(rt, 'squat', 8) });
  test('⚠️ 5 / 8 / 10 revient en 5 / 8 / 10', () => {
    const rt = routine([5, 8, 10]), avant = R.repsDeTravail(rt, 'squat');
    const v = R.seriesEgalesDansLaRoutine(enReculs(rt), 'squat', avant);
    expect(reps(v)).toEqual([5, 8, 10]);
    expect(v[0].series.every((s) => s.type_serie === 'travail')).toBe(true);
  });
  test('⚠️ une série ajoutée depuis prend les reps de la première ; sans mémoire, les séries égales', () => {
    const rt = routine([5, 8, 10]), plus = enReculs(rt);
    plus.exercices[0].series.push({ id: 's9', rang: 4, type_serie: 'recul', reps: 8 });
    expect(reps(R.seriesEgalesDansLaRoutine(plus, 'squat', R.repsDeTravail(rt, 'squat')))).toEqual([5, 8, 10, 5]);
    expect(reps(R.seriesEgalesDansLaRoutine(enReculs(rt), 'squat'))).toEqual([5, 5, 5]);
  });
});
