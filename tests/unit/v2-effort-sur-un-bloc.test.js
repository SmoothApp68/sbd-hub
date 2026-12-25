/** @jest-environment node */
//
// 25/12/2026 (specs/deltas/2026-12-25-effort-sur-un-bloc.md) — L'OPTION « L'EFFORT MONTE SUR LE BLOC ». Les historiques sont inventés.
//   A  la réserve de chaque semaine et à qui l'option s'adresse ;
//   B  la consigne : la charge suit la réserve, les reps ne bougent pas, un fait la corrige ;
//   C  après la montée : la décharge, le bloc suivant, l'arrêt, la règle ordinaire ;
//   D  le bilan compare la dernière semaine à celle du bloc d'avant ;
//   E  les mots de la question ;
//   F  sans l'option, la consigne ne change pas ; l'invariant I324.
process.env.TZ = 'Europe/Paris';
global.self = global;
['modele', 'palier', 'profil', 'periode', 'bilan', 'generateur', 'seance'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js');
const P = require('../../v2/js/plan.js');

// Les espaces insécables de l'écran, lues comme des espaces.
const simple = (x) => JSON.parse(JSON.stringify(x).replace(/[\u00a0\u202f]/g, ' '));
let n = 0;
const J = (k) => new Date(Date.UTC(2026, 8, 7 + k, 17)).toISOString();   // jour 0 : lundi 7 septembre, le début du bloc
const jour = (k) => J(k).slice(0, 10);
const se = (k, kg, reps, reserve, series) => ({
  seance: { id: 'S' + k, debut: J(k), routine_id: 'R', gestes: [] },
  series: Array.from({ length: series || 3 }, (_, i) => ({ id: 'e' + (++n), session_id: 'S' + k, exercise_slug: 'dc', rang: i + 1, type_serie: 'travail', charge_kg: kg,
    reps: Array.isArray(reps) ? reps[i] : reps, rpe: reserve === null || reserve === undefined ? null : 10 - reserve, ressenti: null, validee_a: J(k) }))
});
const FORCE = { objectif: 'force', plus65: false, debutant: false, carnet: false };
const bloc = (o) => Object.assign({ id: 'b1', statut: 'en_cours', zone: 'lourd', debut: jour(0), semaines: 5, decharge: true, exercices: ['dc'], precedent: null }, o);
const B1 = bloc(), B1_FINI = bloc({ statut: 'termine' }), B2 = bloc({ id: 'b2', debut: jour(35), precedent: 'b1' });
const MONTER = { effort_b1: { r: 'monter', le: jour(0) }, effort_b2: { r: 'monter', le: jour(35) } };
const DECHARGE = [{ debut: jour(28), fin: jour(34) }];
const options = (k, blocs, reponses, plus) => {
  const liste = M.monteesDeLExercice(blocs, reponses, jour(k), (plus && plus.pop) || FORCE, 'dc');
  return Object.assign({ slug: 'dc', mesure: 'charge_reps', equipement: 'barre', intention: 'progresser', reglage: 'normal', edition: false, correction: 'lourd', objectif: 'force',
    famille: 'developpe_couche_barre', debutant: false, anciennete: '3_a_5_ans', montees: liste.length ? liste : null }, plus && plus.o);
};
const consigne = (g, k, blocs, reponses, plus) => M.consigneDExercice(g, {}, J(k), options(k, blocs || [B1], reponses || MONTER, plus)).consigne;
const lue = (c) => [c.etat, c.ligne && c.ligne.charge, c.ligne && c.ligne.vise, M.reserveDeLaMontee(c)];
// Un bloc fait comme demandé : quatre semaines, la réserve notée ou non.
function faire(g, debut, blocs, note, plus) {
  const dites = [];
  [0, 7, 14, 21].forEach((s) => {
    const c = consigne(g, debut + s, blocs, MONTER, plus);
    dites.push(lue(c).slice(1));
    g = g.concat([se(debut + s, c.ligne.charge, c.ligne.vise, note ? M.reserveDeLaMontee(c) : null)]);
  });
  return { g, dites };
}
const DEPART = [se(-7, 135, 5, 0)];

describe('A — la réserve de chaque semaine', () => {
  test('3, 2, 2, 1 sur quatre semaines ; 3, 2, 1 sur trois ; 3, 3, 2, 2, 1 sur cinq ; jamais 0', () => {
    const suite = (t) => Array.from({ length: t }, (_, i) => M.cibleDeLaMontee(i + 1, t));
    expect([3, 4, 5].map(suite)).toEqual([[3, 2, 1], [3, 2, 2, 1], [3, 3, 2, 2, 1]]);
    [2, 3, 4, 5, 6].forEach((t) => expect(Math.min.apply(null, suite(t))).toBe(1));
  });
  test('à qui : Force, Les deux et Muscle ; jamais débutant, 65 ans et plus, Forme, Calisthénie, sans objectif, « Juste un carnet »', () => {
    ['force', 'les_deux', 'muscle'].forEach((o) => expect([o, M.effortAuFilDuBlocPossible({ objectif: o })]).toEqual([o, true]));
    ['forme', 'calisthenie', null].forEach((o) => expect([o, M.effortAuFilDuBlocPossible({ objectif: o })]).toEqual([o, false]));
    ['debutant', 'plus65', 'carnet'].forEach((x) => expect([x, M.effortAuFilDuBlocPossible({ objectif: 'force', [x]: true })]).toEqual([x, false]));
  });
  test('les reps du bloc : le milieu de la zone, toujours dans la table', () => {
    expect(['lourd', 'mix', 'hypertrophie'].map((z) => M.repsDeLaMontee(z))).toEqual([4, 7, 9]);
  });
});

describe('B — la consigne de la semaine', () => {
  test('135 × 5 sans marge : 127,5 · 130 · 130 · 135, quatre reps chaque semaine', () => {
    expect(faire(DEPART, 0, [B1], true).dites).toEqual([[127.5, 4, 3], [130, 4, 2], [130, 4, 2], [135, 4, 1]]);
  });
  test('l’effort pas noté : la réserve demandée est supposée, la même suite', () => {
    expect(faire(DEPART, 0, [B1], false).dites.map((d) => d[0])).toEqual([127.5, 130, 130, 135]);
  });
  test('le soulevé de terre ne descend jamais sous 2 en réserve', () => {
    expect(faire([se(-7, 165, 5, 1)], 0, [B1], true, { o: { famille: 'souleve_de_terre_barre' } }).dites.map((d) => d[2])).toEqual([3, 2, 2, 2]);
  });
  test('des reps manquées baissent la suite, des reps gardées en plus la montent', () => {
    const s1 = consigne(DEPART.concat([se(0, 127.5, [4, 4, 3])]), 7), s2 = consigne(DEPART.concat([se(0, 127.5, 4, 3), se(7, 130, 4, 3)]), 14);
    expect(s1.ligne.charge).toBeLessThan(130);
    expect(s2.ligne.charge).toBeGreaterThan(130);
  });
  test('une semaine sautée ne compte pas : la montée reprend où elle en était', () => {
    expect(lue(consigne(DEPART.concat([se(0, 127.5, 4, 3)]), 14))).toEqual(['montee', 130, 4, 2]);
  });
  test('une première fois et un zéro passent avant la montée', () => {
    expect(consigne([], 0).etat).toBe('silence');
    expect(consigne(DEPART.concat([se(0, 127.5, 4, 3), se(7, 130, 0)]), 14).etat).toBe('zero_rep');
  });
  test('un exercice hors du bloc et un exercice lesté gardent leur consigne', () => {
    expect(consigne(DEPART, 0, [bloc({ exercices: ['squat'] })]).etat).not.toBe('montee');
    expect(consigne(DEPART, 0, [B1], MONTER, { o: { equipement: 'lest' } }).etat).not.toBe('montee');
  });
});

describe('C — après la montée', () => {
  const tenu = faire(DEPART, 0, [B1], true).g.concat([se(28, 120, 4, 3, 1)]);
  const apres = { o: { periodesAllegees: DECHARGE } };
  test('bloc tenu : le suivant repart un cran plus haut, et plus léger que la dernière semaine', () => {
    expect(faire(tenu, 35, [B1_FINI, B2], true, apres).dites.map((d) => d[0])).toEqual([130, 132.5, 132.5, 137.5]);
  });
  test('« le même effort » au bloc suivant : la règle ordinaire repart de la dernière semaine, sans crier au recul', () => {
    const r = M.consigneDExercice(tenu, {}, J(35), options(35, [B1_FINI, B2], { effort_b1: MONTER.effort_b1 }, apres));
    expect(r.consigne.etat).not.toBe('montee');
    expect(r.consigne.ligne.charge).toBe(135);
    expect(r.compteur.compteur).toBe(0);
  });
  test('arrêter en route : la consigne redevient ordinaire à la séance suivante, à la charge de la dernière semaine faite', () => {
    const g = DEPART.concat([se(0, 127.5, 4, 3), se(7, 130, 4, 2)]);
    const c = consigne(g, 14, [B1], { effort_b1: { r: 'monter', le: jour(0), arret: jour(9) } });
    expect(c.etat).not.toBe('montee');
    expect(c.ligne.charge).toBe(130);
  });
  test('devenir débutant ou passer en carnet coupe la montée', () => {
    expect(consigne(DEPART, 0, [B1], MONTER, { pop: Object.assign({}, FORCE, { carnet: true }) }).etat).not.toBe('montee');
  });
});

describe('D — le bilan du bloc', () => {
  const avant = bloc({ id: 'b0', statut: 'termine', debut: jour(-35) }), B = bloc({ precedent: 'b0' });
  const t = (k, palier, niveau, reserve, demandee) => Object.assign({ date: J(k), palier, niveau, reserve, demandee }, k >= 0 ? { montee: true } : {});
  const lire = (liste, montee) => { const b = M.bilanDuBloc(B, { dc: liste }, [], montee); return { b, carte: simple(M.carteFinDeBloc(B, b, { dc: 'Développé couché' }, null, null, 'force')) }; };
  const M0 = { avant };
  test('sa dernière semaine contre celle du bloc d’avant, jamais sa première contre sa dernière', () => {
    const { b, carte } = lire([t(-14, 132.5, 4, 1), t(0, 127.5, 4, 3), t(21, 135, 4, 1)], M0);
    expect(carte.entete).toBe('Dernière semaine, comparée à celle du bloc d’avant');
    expect(carte.lignes).toEqual([{ nom: 'Développé couché', valeur: '135 kg × 4, 1 en réserve', avant: 'bloc d’avant : 132,5 kg × 4, 1 en réserve' }]);
    expect(M.progresDuBilan(b)).toBe(1);
  });
  test('plus lourd parce que l’effort a monté n’est pas un progrès', () => {
    expect(M.progresDuBilan(lire([t(-14, 132.5, 4, 3), t(21, 135, 4, 1)], M0).b)).toBe(0);
  });
  test('sans bloc d’avant : la dernière semaine seule, aucun progrès annoncé', () => {
    const { b, carte } = lire([t(0, 127.5, 4, 3), t(21, 135, 4, null)], { avant: null });
    expect([carte.entete, carte.lignes[0].valeur, carte.lignes[0].avant, carte.tenues, M.progresDuBilan(b)]).toEqual(['Dernière semaine', '135 kg × 4', null, null, 0]);
  });
  test('un bloc ordinaire : la carte d’avant', () => {
    const { b, carte } = lire([t(0, 130, 4), t(21, 135, 4)], null);
    expect([carte.entete, carte.lignes[0].valeur, M.progresDuBilan(b)]).toEqual(['Pendant ce bloc', '130 kg × 4 → 135 kg × 4', 1]);
  });
});

describe('D bis — les cas du contradicteur (25/12/2026)', () => {
  const lignes = (blocs, reponses, g, k) => M.bilanDuBloc(blocs[blocs.length - 1], { dc: M.chargesDeTravailDe(g, {}, options(k, blocs, reponses)) }, [], { avant: blocs.length > 1 ? blocs[0] : null });
  test('une montée arrêtée en route n’annonce pas un progrès depuis sa première semaine', () => {
    const rep = { effort_b1: { r: 'monter', le: jour(0), arret: jour(16) } }, B = bloc({ precedent: 'b0' }), avant = bloc({ id: 'b0', statut: 'termine', debut: jour(-28), semaines: 4, decharge: false });
    const g = DEPART.concat([se(0, 127.5, 4, 3), se(7, 130, 4, 2), se(14, 130, 4, 2), se(21, 130, 5, 1)]);
    expect(M.blocEnMontee(B, rep)).toBe(true);
    expect(M.progresDuBilan(lignes([avant, B], rep, g, 35))).toBe(0);
  });
  test('dernière semaine manquée : sa réserve est celle de sa semaine, le progrès se voit', () => {
    const un = faire(DEPART, 0, [B1], false).g, g = un.concat([se(35, 130, 4), se(42, 132.5, 4), se(49, 132.5, 4)]);
    expect(M.progresDuBilan(lignes([B1_FINI, bloc({ id: 'b2', debut: jour(35), precedent: 'b1', statut: 'termine' })], MONTER, g, 70))).toBe(1);
  });
  test('le soulevé : la semaine d’après ne promet jamais moins que son plancher', () => {
    const c = consigne([se(-7, 165, 5, 1), se(0, 155, 4, 3), se(7, 160, 4, 2)], 14, [B1], MONTER, { o: { famille: 'souleve_de_terre_barre' } });
    expect([c.fondement.montee.suivante, c.fondement.montee.derniere]).toEqual([2, 2]);
  });
  test('un cran trop lourd pour monter (haltères de 20 kg) : la consigne ordinaire, et la question le dit', () => {
    const o = { o: { equipement: 'halteres', famille: null } }, g = [se(-14, 18, 5, 1), se(-7, 20, 5, 1)];
    expect(consigne(g, 0, [B1], MONTER, o).etat).not.toBe('montee');
    const charges = M.chargesDeLaMontee(g, {}, J(0), options(0, [], {}, o), { zone: 'lourd', semaines: 5, decharge: true });
    expect(charges).toEqual([]);
    const x = { choix: 'garder', bloc: { zone: 'lourd', semaines: 5, decharge: true } };
    expect(M.questionDEffort(Object.assign({ exercices: [{ nom: 'Haltères', charges }] }, x))).toBeNull();
    expect(simple(M.questionDEffort(Object.assign({ exercices: [{ nom: 'Haltères', charges }, { nom: 'Couché', charges: null }] }, x))).options[1].detail).toMatch(/rien ne change : Haltères\.$/);
  });
  test('la phrase suit la charge : elle ne dit pas « monte » quand la charge baisse', () => {
    const c = consigne(DEPART.concat([se(0, 127.5, 4, 0), se(7, 127.5, 4, 0)]), 14), dite = simple(M.phraseDeLaMontee(c));
    expect(c.ligne.charge).toBeLessThan(127.5);
    expect(dite).toMatch(/^La dernière fois t’a coûté plus que prévu : je baisse/);
  });
  test('la zone change d’un bloc à l’autre : la montée repart du même max, sur les reps de la nouvelle zone', () => {
    const c = consigne(faire(DEPART, 0, [B1], true).g, 35, [B1_FINI, bloc({ id: 'b2', debut: jour(35), zone: 'mix' })], MONTER, { o: { correction: 'mix' } });
    expect([c.etat, c.ligne.vise]).toEqual(['montee', 7]);
    expect(c.ligne.charge).toBeLessThan(127.5);
  });
});

describe('D ter — la relecture et le second contradicteur (25/12/2026) : Mix et Hypertrophie', () => {
  const dans = (zone, plus) => Object.assign({ correction: zone, zonePlan: zone, famille: null }, plus);
  const suivre = (g, zone, faits, plus) => { const B = [bloc({ zone })], dites = [];
    faits.forEach((f, i) => { const c = consigne(g, i * 7, B, MONTER, { o: dans(zone, plus) }); dites.push(c); g = g.concat([se(i * 7, c.ligne.charge, f[0], f[1])]); });
    return { g, dites, charges: dites.map((c) => c.ligne.charge) }; };
  test('Hypertrophie : un effort noté d’une rep à côté bouge la charge d’un cran, jamais au plafond ni à la barre vide', () => {
    const DEP = [se(-14, 100, 10, 1), se(-7, 100, 10, 1)];
    [2, 1, 0].forEach((note) => {
      const { charges } = suivre(DEP, 'hypertrophie', [[9, note], [9, 2], [9, 2], [9, 1]]);
      charges.slice(1).forEach((kg, i) => expect([note, Math.abs(kg / charges[i] - 1) < 0.06]).toEqual([note, true]));
    });
  });
  test.each([['hypertrophie', 100, 10, [8, 7, 7]], ['mix', 100, 7, [5, 5, 4]], ['lourd', 135, 5, [2, 2, 1]]])('%s : une semaine ratée sous la zone compte, la charge baisse, la montée avance', (zone, kg, reps, rate) => {
    const { dites, charges } = suivre([se(-14, kg, reps, 1), se(-7, kg, reps, 1)], zone, [[rate, 0], [rate, 0], [rate, 0]]);
    expect(dites.map((c) => [c.etat, c.fondement.montee.semaine])).toEqual([['montee', 1], ['montee', 2], ['montee', 3]]);
    expect(charges[1]).toBeLessThan(charges[0]);
    expect(charges[2]).toBeLessThan(charges[1]);
    expect(simple(M.phraseDeLaMontee(dites[1]))).toMatch(/^La dernière fois t’a coûté plus que prévu/);
  });
  test('rater plus fait baisser plus', () => {
    const s2 = (r) => suivre([se(-7, 100, 7, 1)], 'mix', [[r, 0], [7, 2]]).charges[1];
    expect(s2(6)).toBeGreaterThanOrEqual(s2(5));
    expect(s2(5)).toBeGreaterThanOrEqual(s2(4));
    expect(s2(4)).toBeLessThan(s2(7));
  });
  test('une dernière séance à 12 reps et 1 en réserve entre dans la montée', () => {
    expect(consigne([se(-7, 100, 12, 1)], 0, [bloc({ zone: 'hypertrophie' })], MONTER, { o: dans('hypertrophie') }).etat).toBe('montee');
  });
  test('de Lourd à Mix : les charges faites sont celles que la question annonçait', () => {
    const avant = faire(DEPART, 0, [B1], true).g, b2 = bloc({ id: 'b2', debut: jour(35), zone: 'mix' }), o = { o: dans('mix') };
    const annonce = M.chargesDeLaMontee(avant, {}, J(35), options(35, [B1_FINI], MONTER, o), b2).map((x) => x.charge);
    expect(faire(avant, 35, [B1_FINI, b2], true, o).dites.map((d) => d[0])).toEqual(annonce);
  });
  test('Séries longues et machine à aide : ni montée, ni compteur remis à 0, ni semaine effacée', () => {
    [[dans('series_longues'), 40, 15], [dans('mix', { charge: 'assistance', equipement: 'machine' }), 30, 7]].forEach(([o, kg, reps]) => {
      const g = [-14, -7, 0, 7, 14, 21].map((k) => se(k, kg, reps, 0)), lire = (rep, k, b) => JSON.stringify(M.consigneDExercice(g.filter((x) => x.seance.debut < J(k)), {}, J(k), options(k, [b], rep, { o })));
      const b = bloc({ zone: 'hypertrophie' });
      expect(lire(MONTER, 14, b)).toBe(lire({}, 14, b));
      expect(lire(MONTER, 35, Object.assign({}, b, { statut: 'termine' }))).toBe(lire({}, 35, Object.assign({}, b, { statut: 'termine' })));
    });
  });
  test('trop petit au début du bloc : la consigne ordinaire jusqu’au bout, et le bilan dit le progrès', () => {
    const DEP = [se(-14, 21.5, 5, 3), se(-7, 24, 5, 1)], fini = [bloc({ statut: 'termine' })];
    expect(M.chargesDeLaMontee(DEP, {}, J(0), options(0, [], {}), B1)).toEqual([]);
    let g = DEP;
    [0, 7, 14, 21].forEach((k) => { const c = consigne(g, k); expect([k, c.etat === 'montee']).toEqual([k, false]); g = g.concat([se(k, 24, 5 + k / 7, null)]); });
    const b = M.bilanDuBloc(fini[0], { dc: M.chargesDeTravailDe(g, {}, options(35, fini, MONTER)) }, [], { avant: null });
    expect([b.exercices.dc.montee, M.progresDuBilan(b)]).toEqual([undefined, 1]);
  });
  test('la première semaine ne dit pas « mêmes reps » quand elles changent', () => {
    const c = consigne([se(-7, 100, 9, 1)], 0);
    expect(c.ligne.charge).toBeGreaterThan(100);
    expect(simple(M.phraseDeLaMontee(c))).toMatch(/^Tes reps ne changent plus, et la charge monte/);
  });
  test('I324 refuse un max de référence qui n’en est pas un', () => {
    const c = JSON.parse(JSON.stringify(consigne(DEPART, 0)));
    c.fondement.montee.max = null;
    const dites = P.verifierPlan({ exercices: [{ slug: 'dc', consigne: c, lignes: [] }] }, {}) || [];
    expect(JSON.stringify(dites)).toMatch(/I324[^"]*max de référence/);
  });
});

describe('D quater — la séance entière', () => {
  test('0 noté pour 3 demandées : la charge baisse la fois suivante', () => {
    expect(consigne(DEPART.concat([se(0, 127.5, 4, 0)]), 7).ligne.charge).toBeLessThan(127.5);
  });
  test('des charges qui ne peuvent pas monter de semaine en semaine ne sont pas une montée', () => {
    const o = { o: { equipement: 'machine', famille: null, correction: 'hypertrophie' } };
    expect(M.chargesDeLaMontee([se(-7, 22, 12, 2)], {}, J(0), options(0, [], {}, o), { zone: 'hypertrophie', semaines: 5, decharge: true })).toEqual([]);
  });
});

describe('D quinquies — ce que la fin de l’exercice dit de la suite', () => {
  const S = require('../../v2/js/seance.js');
  // Le plan de la séance du jour `k`, faite comme demandé, tel que l'app le calcule (la suite lit l'historique et les séries du jour).
  function planFait(g, k) {
    const etat = {}, avant = J(k), apres = new Date(Date.parse(avant) + 7200000).toISOString();
    const avecConsigne = M.consigneDExercice(g, etat, avant, options(k, [B1], MONTER)), c = avecConsigne.consigne;
    const series = [1, 2, 3].map((r) => ({ id: 'j' + r, type_serie: 'travail', charge_kg: c.ligne.charge, reps: c.ligne.vise, rpe: null, ressenti: null, validee_a: apres, source: 'app' }));
    expect(series.every((x) => S.partEnBase(x))).toBe(true);
    const s = M.suiteDExercice(g, { seance: { debut: avant }, series }, etat, apres, options(k, [B1], MONTER));
    const entrees = { seance: { id: 'J', debut: avant, edition: false, exercices: [{ exercise_slug: 'dc', series }] }, consignes: { dc: avecConsigne }, reglage: 'normal', paris: [],
      suites: { dc: { consigne: s.apres.consigne, cranSuivant: s.cranSuivant } } };
    const plan = P.planDeSeance(entrees);
    return { plan, entrees, suite: simple(plan.exercices[0].constat.suite), fautes: P.verifierPlan(plan, entrees, null).erreurs.filter((e) => /^I(?:26|169|324)\b/.test(e)) };
  }
  const { g, dites } = faire(DEPART, 0, [B1], false);
  test('chaque semaine dit la suivante par son numéro, jamais « la semaine prochaine », et ses chiffres ont leur source (I26, I169)', () => {
    expect(dites).toHaveLength(4);
    const vus = [0, 1, 2, 3].map((r) => planFait(g.slice(0, r + 1), r * 7));
    expect(vus.map((x) => x.suite)).toEqual(['Semaine 2 : garde 2 reps en réserve.', 'Semaine 3 : garde 2 reps en réserve.', 'Semaine 4 : garde 1 rep en réserve.',
      'C’est la dernière semaine de ta montée.']);
    expect(vus.map((x) => x.fautes)).toEqual([[], [], [], []]);
  });
  test('un autre chiffre que celui de la semaine d’après est refusé par I26', () => {
    const { plan, entrees } = planFait(DEPART, 0);
    plan.exercices[0].constat.suiteLignes.montee.reserve = 3;
    expect(P.verifierPlan(plan, entrees, null).erreurs.filter((e) => /^I26/.test(e)).length).toBeGreaterThan(0);
  });
  test('une semaine sautée : aucun numéro, celui de la montée n’est plus celui du bloc', () => {
    const { suite, fautes } = planFait(g.slice(0, 2), 14);
    expect([suite, fautes]).toEqual(['La suite de ta montée : garde 2 reps en réserve.', []]);
  });
});

describe('E — la question', () => {
  const q = (o) => simple(M.questionDEffort(Object.assign({ choix: 'garder', bloc: { zone: 'lourd', semaines: 5, decharge: true }, exercices: [] }, o)));
  test('les mots de la maquette', () => {
    const x = q();
    expect(x.titre).toBe('Ton prochain bloc : quel effort ?');
    expect(x.options.map((o) => [o.titre, o.sous])).toEqual([
      ['Le même effort chaque semaine', '2 reps en réserve, puis la décharge'],
      ['Plus facile au début, plus dur à la fin', '3 reps en réserve, puis 2, 2 et 1, puis la décharge']]);
    expect(simple(M.ligneDEffort('garder'))).toBe('Effort : le même chaque semaine');
    expect(simple(M.arretDeLaMontee(B1).aide)).toBe('Dès ta prochaine séance, 2 reps en réserve jusqu’à la décharge.');
  });
  test('sans réponse, ou la montée arrêtée en route : « le même effort » est coché', () => {
    expect([M.choixDEffort(B1, {}), M.choixDEffort(B1, MONTER), M.choixDEffort(B1, { effort_b1: { r: 'monter', arret: jour(9) } })]).toEqual(['garder', 'monter', 'garder']);
  });
  test('les charges annoncées sont celles que la consigne demandera, et le soulevé dit son plancher', () => {
    const charges = M.chargesDeLaMontee(DEPART, {}, J(0), options(0, [], {}), { zone: 'lourd', semaines: 5, decharge: true });
    expect(charges.map((c) => c.charge)).toEqual([127.5, 130, 130, 135]);
    const o = q({ exercices: [{ nom: 'Couché', famille: 'developpe_couche_barre', charges }, { nom: 'Soulevé de terre', famille: 'souleve_de_terre_barre', charges: null }] }).options[1];
    expect(o.lignes).toEqual([{ nom: 'Couché', valeur: '127,5 · 130 · 130 · 135 kg × 4' }]);
    expect(o.detail).toMatch(/Jamais moins de 2 en réserve : Soulevé de terre\.$/);
  });
  test('un bloc d’une seule semaine de travail ne pose pas la question', () => { expect(q({ bloc: { zone: 'lourd', semaines: 2, decharge: true } })).toBeNull(); });
});

describe('F — la garde', () => {
  test('« le même effort » écrit ou rien d’écrit : la même consigne, octet pour octet', () => {
    const g = DEPART.concat([se(0, 135, 5, 1)]);
    expect(JSON.stringify(consigne(g, 7, [B1], { effort_b1: { r: 'garder' } }))).toBe(JSON.stringify(consigne(g, 7, [B1], {})));
  });
  test('I324 : la réserve de la semaine, les reps du bloc, aucune charge à tenter', () => {
    const c = consigne(DEPART, 0), plan = (k) => ({ exercices: [{ slug: 'dc', consigne: k, lignes: [] }] });
    const fautes = (k) => P.verifierPlan(plan(k), {}, null).erreurs.filter((e) => /^I324/.test(e)).length;
    const copie = (f) => { const k = JSON.parse(JSON.stringify(c)); f(k); return k; };
    expect(fautes(c)).toBe(0);
    expect(fautes(copie((k) => { k.fondement.montee.reserve = 0; }))).toBe(1);
    expect(fautes(copie((k) => { k.ligne.vise = 5; }))).toBe(1);
    expect(fautes(copie((k) => { k.haut = { charge: 140, vise: 3 }; }))).toBe(1);
  });
});
