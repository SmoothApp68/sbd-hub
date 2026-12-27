/** @jest-environment node */
//
// 23/12/2026 — la recherche de charge se ROUVRE tant que la charge d'un débutant n'est pas trouvée (MOTEUR « Delta du 23/12/2026 — la charge trouvée »).
// Séances SYNTHÉTIQUES, une par cas de figure (série très au-dessus de la visée, « 3 ou + », effort à 0) ; chaque garde a sa séance qui doit la franchir.
require('../../v2/js/palier.js');
require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');

// Un 3ᵉ élément « posee » : la séance porte le geste `calage_question` de l'exercice (la question a été posée).
const groupes = (seances) => seances.map(([d, ss, posee], i) => ({
  seance: { debut: d + 'T10:00:00+00:00', id: i, gestes: posee ? [{ geste: 'calage_question', slug: 'x' }] : [] },
  series: ss.map((t, j) => {
    const [cr, re] = t.split(':'); const [c, r] = cr.split('x');
    return { charge_kg: +c, reps: +r, type_serie: 'travail', ressenti: re || null, rpe: null, validee_a: d + 'T10:' + (10 + j) + ':00+00:00', rang: j + 1 };
  })
}));
const OPT = (extra) => Object.assign({ slug: 'x', mesure: 'charge_reps', reglage: 'franc', equipement: 'machine', objectif: 'forme', debutant: true, intention: 'progresser', pas: 5 }, extra || {});
const consigne = (seances, extra, avant) => M.consigneDExercice(groupes(seances), {}, avant || '2026-12-30T09:00:00+00:00', OPT(extra)).consigne;

describe('chargeTrouvee — une seule lecture, celle du calage', () => {
  test('une séance trop légère suffit (reps très au-dessus ou « 3 ou + »)', () => {
    expect(M.chargeTrouvee([{ reps: 16, reserve: null }], 10).verdict).toBe('trop_legere');
    expect(M.chargeTrouvee([{ reps: 10, reserve: 3 }], 10).verdict).toBe('trop_legere');
  });
  test('trop lourde : deux séances de suite, jamais une (un mauvais jour fait faire moins de reps)', () => {
    expect(M.chargeTrouvee([{ reps: 5, reserve: 0 }], 10).verdict).toBe('a_confirmer');   // un seul jour sous la zone : on ne rouvre rien
    expect(M.chargeTrouvee([{ reps: 5, reserve: 0 }, { reps: 6, reserve: 0 }], 10).verdict).toBe('trop_lourde');
    expect(M.chargeTrouvee([{ reps: 5, reserve: 0 }, { reps: 9, reserve: 1 }], 10).verdict).toBe('trouvee');
  });
  test('dans la zone : trouvée avec un effort noté, « inconnue » sans (on ne conclut pas)', () => {
    expect(M.chargeTrouvee([{ reps: 9, reserve: 0 }], 10).verdict).toBe('trouvee');
    expect(M.chargeTrouvee([{ reps: 10, reserve: null }], 10).verdict).toBe('inconnue');
    expect(M.chargeTrouvee([{ reps: 10, reserve: null }, { reps: 10, reserve: null }], 10).verdict).toBe('inconnue');
  });
  test('rien à lire : inconnue', () => {
    expect(M.chargeTrouvee([], 10).verdict).toBe('inconnue');
  });
});

describe('la recherche se rouvre pour le débutant (consigneDExercice)', () => {
  const presse = [['2026-12-04', ['30x12', '40x12', '50x10']], ['2026-12-16', ['50x12:reste_3_plus', '50x12:reste_3_plus', '60x7:reste_3_plus']], ['2026-12-20', ['50x12', '50x12', '60x10:reste_3_plus']]];
  const oiseau = [['2026-12-06', ['10x12', '10x12']], ['2026-12-10', ['20x12', '20x12']], ['2026-12-18', ['20x13', '30x13:reste_2', '40x16']]];

  test('presse : « 3 ou + » à 60 kg → la recherche se rouvre, la phrase dit trop léger', () => {
    const c = consigne(presse, { equipement: 'machine' });
    expect(c.etat).toBe('silence'); expect(c.raison).toBe('premiere_fois');
    expect(c.fondement.rouvert.verdict).toBe('trop_legere');
    expect(c.fondement.rouvert.charge).toBe(60);
  });
  test('oiseau : 40 × 16 sans effort noté (le moteur proposerait seulement un test d’un cran) → la recherche se rouvre, trop léger', () => {
    const c = consigne(oiseau, { equipement: 'machine' });
    expect(c.raison).toBe('premiere_fois');
    expect(c.fondement.rouvert.verdict).toBe('trop_legere');
  });
  test('la phrase dit ce qui s’est passé, pas « première fois »', () => {
    const r = M.consigneDExercice(groupes(presse), {}, '2026-12-30T09:00:00+00:00', OPT());
    const t = JSON.stringify(r.libelles);
    expect(t).toMatch(/trop léger/);
    expect(t).toMatch(/Je cherche ta charge/);
    expect(t).not.toMatch(/Première fois/);
  });
  test('DISCRIMINANT — un autre profil que le débutant garde la consigne ordinaire', () => {
    const c = consigne(presse, { debutant: false });
    expect(c.raison).not.toBe('premiere_fois');
    expect(c.fondement.rouvert).toBeUndefined();
  });
  test('« inconnue » : reps dans la zone sans effort noté → la recherche se rouvre à la MÊME charge, la question est reposée', () => {
    const c = consigne([['2026-12-10', ['40x10', '40x10']]], {}, '2026-12-13T09:00:00+00:00');
    expect(c.raison).toBe('premiere_fois');
    expect(c.fondement.rouvert).toMatchObject({ verdict: 'inconnue', charge: 40 });
    // Déjà trouvée le 4 (dans la zone, effort noté) : l'effort oublié le 10 ne remet pas la charge en doute.
    expect(consigne([['2026-12-04', ['40x10:reste_1', '40x10:reste_1']], ['2026-12-10', ['40x10', '40x10']]], {}, '2026-12-13T09:00:00+00:00').raison).not.toBe('premiere_fois');
    expect(JSON.stringify(M.consigneDExercice(groupes([['2026-12-10', ['40x10', '40x10']]]), {}, '2026-12-13T09:00:00+00:00', OPT()).libelles)).toMatch(/je ne sais pas encore/);
  });
  test('DISCRIMINANT — deux séances où la question a été POSÉE et ignorée : la recherche s’arrête, la progression ordinaire reprend', () => {
    const c = consigne([['2026-12-04', ['40x10', '40x10'], true], ['2026-12-10', ['40x10', '40x10'], true]], {}, '2026-12-13T09:00:00+00:00');
    expect(c.raison).not.toBe('premiere_fois');
    expect(c.etat).toBe('progression');
  });
  test('DISCRIMINANT — deux séances SANS question posée (rien n’a été demandé) ne sont pas des refus : la recherche reste ouverte', () => {
    const c = consigne([['2026-12-04', ['40x10', '40x10']], ['2026-12-10', ['40x10', '40x10']]], {}, '2026-12-13T09:00:00+00:00');
    expect(c.raison).toBe('premiere_fois');
    expect(c.fondement.rouvert.verdict).toBe('inconnue');
  });
  test('une seule question ignorée ne ferme rien', () => {
    const c = consigne([['2026-12-04', ['40x10', '40x10']], ['2026-12-10', ['40x10', '40x10'], true]], {}, '2026-12-13T09:00:00+00:00');
    expect(c.raison).toBe('premiere_fois');
  });
  test('elle se rouvre dès qu’une réponse dit « 3 ou + », même après une séance sans réponse', () => {
    const c = consigne([['2026-12-04', ['40x10', '40x10']], ['2026-12-10', ['40x10:reste_3_plus', '40x10:reste_3_plus']]], {}, '2026-12-13T09:00:00+00:00');
    expect(c.fondement && c.fondement.rouvert && c.fondement.rouvert.verdict).toBe('trop_legere');
  });
  test('DISCRIMINANT — une charge NOUVELLE sous la zone (jamais tenue) n’est pas un mauvais jour : une séance suffit, et la zone ne se déplace pas', () => {
    const c = consigne([['2026-12-06', ['15x12', '25x12']], ['2026-12-10', ['25x12', '30x8']]], { equipement: 'machine' }, '2026-12-13T09:00:00+00:00');
    expect(c.raison).toBe('premiere_fois');
    expect(c.fondement.rouvert).toMatchObject({ verdict: 'trop_lourde', charge: 30, tenue: 25 });
  });
  test('DISCRIMINANT — une charge déjà tenue avant : un seul raté ne rouvre rien', () => {
    const c = consigne([['2026-12-01', ['30x12']], ['2026-12-06', ['30x12']], ['2026-12-10', ['30x8']]], { equipement: 'machine' }, '2026-12-13T09:00:00+00:00');
    expect(c.fondement && c.fondement.rouvert).toBeUndefined();
  });
  test('DISCRIMINANT — un effort noté dans la zone : la charge est trouvée, rien ne se rouvre', () => {
    const c = consigne([['2026-12-10', ['40x10:reste_1', '40x10:reste_1']]], {}, '2026-12-13T09:00:00+00:00');
    expect(c.raison).not.toBe('premiere_fois');
  });
  test('DISCRIMINANT — un seul mauvais jour (reps sous la zone) ne rouvre rien', () => {
    const c = consigne([['2026-12-04', ['40x10', '40x10']], ['2026-12-10', ['40x5:reste_0', '40x5:reste_0']]], {}, '2026-12-13T09:00:00+00:00');
    expect(c.raison).not.toBe('premiere_fois');
  });

  test('la zone vient de la consigne, jamais d’un nombre écrit ici (séries longues : 20 reps avec 1 en réserve ≠ très léger)', () => {
    const c = consigne([['2026-12-01', ['8x15:reste_1', '8x20:reste_1', '8x20:reste_1']]], { equipement: 'haltere', pas: 2 }, '2026-12-05T09:00:00+00:00');
    expect(c.raison).not.toBe('premiere_fois');
  });
});

// Le plan : la recherche rouverte part de la dernière charge connue (jamais du plus petit cran), et le plan passe ses invariants.
describe('le gros cran : une charge faite comme demandé n’est pas trop lourde (une seule lecture, `repsAttendues`)', () => {
  // 2 → 4 kg : le double. Le coach demande 4 kg × 8 (le plancher) sous une zone 9-12.
  const petit = ['2026-12-04', ['2x12', '2x12']];
  const HALTERE = { equipement: 'haltere', isolation: true, pas: 2, seancesSousConsigne: [0, 1, 2, 3] };
  const verdict = (c) => (c.fondement && c.fondement.rouvert ? c.fondement.rouvert.verdict : null);
  test('⚠️ simulation 1107 : 4 kg × 8 demandés et faits, effort pas noté : ni « trop lourd », ni retour à 2 kg', () => {
    const c = consigne([petit, ['2026-12-08', ['4x8', '4x8']]], HALTERE, '2026-12-12T09:00:00+00:00');
    expect(verdict(c)).toBeNull();
    expect(c.ligne).toMatchObject({ charge: 4, vise: 9 });
  });
  test('la même charge deux séances de suite au plancher : toujours pas trop lourde', () => {
    const c = consigne([petit, ['2026-12-08', ['4x8', '4x8']], ['2026-12-12', ['4x8', '4x8']]], HALTERE, '2026-12-16T09:00:00+00:00');
    expect(verdict(c)).toBeNull();
    expect(c.ligne.charge).toBe(4);
  });
  test('DISCRIMINANT — 4 kg × 8 que le coach n’a PAS demandés (une séance de recherche) : la recherche garde la main', () => {
    expect(verdict(consigne([petit, ['2026-12-08', ['4x8', '4x8']]], Object.assign({}, HALTERE, { seancesSousConsigne: [] }), '2026-12-12T09:00:00+00:00'))).toBe('trop_lourde');
  });
  test('DISCRIMINANT — sous le plancher (4 kg × 5), elle l’est', () => {
    expect(verdict(consigne([petit, ['2026-12-08', ['4x5', '4x5']]], HALTERE, '2026-12-12T09:00:00+00:00'))).toBe('trop_lourde');
  });
  test('DISCRIMINANT — un cran ordinaire (60 → 62 kg) garde le bas de la zone pour seuil', () => {
    expect(verdict(consigne([['2026-12-04', ['60x12', '60x12']], ['2026-12-08', ['62x8', '62x8']]], HALTERE, '2026-12-12T09:00:00+00:00'))).toBe('trop_lourde');
  });
  test('⚠️ simulation 1107 : 10 kg × 6 puis × 7, demandés et faits : une rep gagnée, la charge n’est pas trop lourde', () => {
    const tenue = ['2026-12-01', ['10x9', '10x9']], suite = (r) => [tenue, ['2026-12-05', ['10x6', '10x6']], ['2026-12-09', ['10x' + r, '10x' + r]]];
    const lue = (r) => consigne(suite(r), { equipement: 'haltere', pas: 2, seancesSousConsigne: [0, 1, 2] }, '2026-12-13T09:00:00+00:00');
    expect(verdict(lue(7))).toBeNull();
    expect(lue(7).ligne).toMatchObject({ charge: 10, vise: 8 });
    const partielle = consigne([tenue, ['2026-12-05', ['10x8', '10x6']], ['2026-12-09', ['10x7', '10x7']]], { equipement: 'haltere', pas: 2, seancesSousConsigne: [0, 1, 2] }, '2026-12-13T09:00:00+00:00');
    expect(verdict(partielle)).toBeNull();   // 8 et 6, puis 7 et 7 (« ta cible passe à 10 kg × 7 ») : les deux premières séries tiennent plus
    expect(verdict(lue(6)) === 'trop_lourde' || lue(6).ligne.charge < 10).toBe(true);   // aucune rep gagnée : elle baisse
  });
  test('DISCRIMINANT — une fois le bas de la zone tenu à 4 kg, la charge se juge comme les autres : deux séances à 8 la font baisser', () => {
    const tenue = ['2026-12-08', ['4x10', '4x10']];
    const c = consigne([petit, tenue, ['2026-12-12', ['4x8', '4x8']], ['2026-12-16', ['4x8', '4x8']]], HALTERE, '2026-12-20T09:00:00+00:00');
    expect(verdict(c) === 'trop_lourde' || c.ligne.charge === 2).toBe(true);
  });
});

describe('le plan lit la recherche rouverte', () => {
  const S = require('../../v2/js/seance.js');
  const T = require('../../v2/js/plan.js');
  const DEBUT = '2026-12-23T10:00:00+01:00';
  const CAT = { presse: { equipement: 'machine', muscles_primaires: ['quadriceps'] } };
  const rouvert = (verdict, charge, reps, reserve, fine, tenue) => ({ etat: 'silence', raison: 'premiere_fois', fondement: { rouvert: { verdict, charge, reps, reserve, fine, tenue: tenue === undefined ? null : tenue } } });
  let n = 0; const id = () => 'q' + (++n);
  const seance = () => S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: id }), 'presse', id, { series: 3, reps_visees: 10 });
  const entree = (se, c) => ({ seance: { id: 'S', debut: DEBUT, edition: false, exercices: se.exercices }, consignes: { presse: { consigne: c, pas: 5 } }, catalogue: CAT, paris: [], suites: {}, debutant: true });
  const plan = (c) => T.planDeSeance(entree(seance(), c)).exercices[0];

  test('trop léger à 60 kg « 3 ou + » : la première proposition est AU-DESSUS de 60 kg, au cran, avec ses mots', () => {
    const x = plan(rouvert('trop_legere', 60, 10, 3, 3));
    const l = x.lignes.find((q) => q.calage);
    expect(l).toBeTruthy();
    expect(l.prerempli.charge_kg).toBeGreaterThan(60);
    expect((l.prerempli.charge_kg - 60) % 5).toBe(0);   // au cran du matériel, depuis la charge connue
    expect(JSON.stringify(x.calage.libelles)).toMatch(/la dernière fois/);
  });
  test('trop lourd : la première proposition est SOUS la charge connue', () => {
    const x = plan(rouvert('trop_lourde', 70, 4, 0, 0));
    expect(x.lignes.find((q) => q.calage).prerempli.charge_kg).toBeLessThan(70);
  });
  test('sans recherche rouverte, la première fois demande une charge facile (27/12/2026), sans rien proposer', () => {
    const x = plan({ etat: 'silence', raison: 'premiere_fois', fondement: {} });
    expect(x.calage.demandeFacile).toBe(true);
    expect(x.lignes.some((q) => q.calage)).toBe(false);
  });
  test('le plan passe ses invariants', () => {
    const se = seance(), c = rouvert('trop_legere', 60, 10, 3, 3);
    expect(T.verifierPlan(T.planDeSeance(entree(se, c)), entree(se, c)).erreurs).toEqual([]);
  });
  test('trop lourd : le plan passe aussi ses invariants (I73 accepte la descente d’une recherche rouverte)', () => {
    const se = seance(), c = rouvert('trop_lourde', 70, 4, 0, 0);
    expect(T.verifierPlan(T.planDeSeance(entree(se, c)), entree(se, c)).erreurs).toEqual([]);
  });
  test('« inconnue » : la première proposition est la MÊME charge (la question suit), le plan passe ses invariants', () => {
    const se = seance(), c = rouvert('inconnue', 60, 10, null, null);
    const x = T.planDeSeance(entree(se, c)).exercices[0];
    expect(x.lignes.find((q) => q.calage).prerempli.charge_kg).toBe(60);
    expect(T.verifierPlan(T.planDeSeance(entree(se, c)), entree(se, c)).erreurs).toEqual([]);
  });
  test('trop lourd sur une charge nouvelle : la première proposition redescend, jamais sous la charge qui tenait', () => {
    const x = plan(rouvert('trop_lourde', 30, 8, null, null, 25));
    const ch = x.lignes.find((q) => q.calage).prerempli.charge_kg;
    expect(ch).toBeGreaterThanOrEqual(25);
    expect(ch).toBeLessThan(30);
  });
  test('DISCRIMINANT — la direction est celle du verdict : « trop lourd » ne monte jamais, même si la visée de la routine rendrait les reps « dans »', () => {
    const se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: id }), 'presse', id, { series: 3, reps_visees: 4 });
    const x = T.planDeSeance(entree(se, rouvert('trop_lourde', 70, 4, 0, 0))).exercices[0];
    expect(x.lignes.find((q) => q.calage).prerempli.charge_kg).toBeLessThan(70);
  });
});

describe('les gardes de la recherche rouverte', () => {
  test('DISCRIMINANT — un équipement sans plus petit cran (élastique) garde sa consigne ordinaire', () => {
    const presse = [['2026-12-04', ['30x12', '40x12', '50x10']], ['2026-12-16', ['50x12:reste_3_plus', '50x12:reste_3_plus', '60x7:reste_3_plus']], ['2026-12-20', ['50x12', '50x12', '60x10:reste_3_plus']]];
    const c = consigne(presse, { equipement: 'elastique' });
    expect(c.fondement && c.fondement.rouvert).toBeUndefined();
  });
  test('DISCRIMINANT — une série « test » ne décide jamais de la charge de travail', () => {
    const g = groupes([['2026-12-04', ['40x10:reste_1']], ['2026-12-10', ['40x10:reste_1', '80x1:reste_0']]]);
    g[1].series[1].type_serie = 'test';
    const c = M.consigneDExercice(g, {}, '2026-12-13T09:00:00+00:00', OPT()).consigne;
    expect(c.fondement && c.fondement.rouvert).toBeUndefined();
  });
  test('DISCRIMINANT — une dernière série ratée plus lourde ne fait pas oublier la charge qui a tenu', () => {
    const c = consigne([['2026-12-04', ['50x10:reste_1', '50x10:reste_1', '60x3:reste_0', '60x4:reste_0']], ['2026-12-10', ['50x10:reste_1', '50x10:reste_1', '60x3:reste_0', '60x4:reste_0']]], {}, '2026-12-13T09:00:00+00:00');
    expect(c.fondement && c.fondement.rouvert).toBeUndefined();
  });
});

describe('la zone se lit sur la dernière séance où la charge a tenu', () => {
  test('DISCRIMINANT — charge tenue (30 × 10) puis ratée deux fois de suite (7 puis 5) : la zone est celle de la séance tenue, la recherche se rouvre, trop lourd', () => {
    const c = consigne([['2026-12-02', ['30x10:reste_1', '30x10:reste_1']], ['2026-12-08', ['30x7:reste_0', '30x7:reste_0']], ['2026-12-14', ['30x5:reste_0', '30x5:reste_0']]], {}, '2026-12-18T09:00:00+00:00');
    expect(c.raison).toBe('premiere_fois');
    expect(c.fondement.rouvert.verdict).toBe('trop_lourde');
  });
  test('DISCRIMINANT — charge tenue puis UN seul raté : rien ne se rouvre', () => {
    const c = consigne([['2026-12-02', ['30x10:reste_1', '30x10:reste_1']], ['2026-12-14', ['30x5:reste_0', '30x5:reste_0']]], {}, '2026-12-18T09:00:00+00:00');
    expect(c.raison).not.toBe('premiere_fois');
  });
});
