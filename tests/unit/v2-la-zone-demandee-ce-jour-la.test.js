/** @jest-environment node */
//
// 25/12/2026 — LES DÉFAUTS TROUVÉS DANS LES VIES SIMULÉES (specs/deltas/2026-12-25-la-zone-demandee-ce-jour-la.md) : la séance où un exercice en remplace un autre, « ta zone s'étire »,
// « tu fais N reps d'habitude », la recherche relue, la place d'un test. Le VRAI chemin (`consigneDExercice`, `consigneApresAFond`), séances SYNTHÉTIQUES.
process.env.TZ = 'Europe/Paris';
['modele', 'palier', 'profil', 'periode', 'generateur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
const CONSIGNES = require('./fixtures/consigne-48b7.json');

const jour = (n) => new Date(Date.UTC(2026, 10, 1 + n * 4, 17)).toISOString();
const sain = (t) => (t === null || t === undefined ? t : String(t).replace(/[\u00a0\u202f]/g, ' '));
const seance = (i, kg, reps, routine, gestes, efforts) => ({ seance: { id: 'S' + i, debut: jour(i), routine_id: routine === undefined ? 'R' : routine, gestes: gestes || [] },
  series: reps.map((r, k) => ({ id: i + '-' + k, session_id: 'S' + i, exercise_slug: 'x', rang: k + 1, type_serie: 'travail', charge_kg: Array.isArray(kg) ? kg[k] : kg, reps: r,
    ressenti: efforts ? efforts[k] : 'reste_2', validee_a: jour(i) })) });
const RECHERCHE = [{ geste: 'calage_question', slug: 'x', vise: 10 }];
function consigne(groupes, o) {
  const opt = Object.assign({ slug: 'x', mesure: 'charge_reps', equipement: 'barre', reglage: 'normal', intention: 'progresser', edition: false, objectif: 'les_deux', debutant: false,
    anciennete: '1_3_ans', seancesSousConsigne: groupes.map((g) => g.seance.id) }, o || {});
  return M.consigneDExercice(groupes, {}, jour(groupes.length), opt);
}
const ligne = (k) => [k.consigne.ligne.charge, k.consigne.ligne.vise];
const recues = (l) => l.reduce((s, zone, i) => { s['S' + i] = [zone]; return s; }, {});

describe('une séance passée se range dans la zone demandée ce jour-là', () => {
  const REMPLACANT = [seance(0, 10, [11, 11]), seance(1, 10, [12, 12]), seance(2, 10, [13], 'Q')];
  test('⚠️ DISCRIMINANT — l’exercice mis à la place d’un autre, 13 reps en Hypertrophie : la séance est lue, la suite part de 13', () => {
    const o = { zonePlan: 'hypertrophie', zonesDeRoutine: { R: 'hypertrophie' } };
    const k = consigne(REMPLACANT, Object.assign({ zonesRecues: recues(['hypertrophie', 'hypertrophie', 'hypertrophie']) }, o));
    expect(k.consigne.fondement.date).toBe(jour(2));
    expect(ligne(k)).toEqual([10, 14]);
    expect(k.nonLues || null).toBeNull();
    // Sans la demande écrite (une séance importée), la règle d'avant : 13 reps se rangent en Séries longues, la séance n'est pas lue, et le coach le dit.
    const sans = consigne(REMPLACANT, o);
    expect(sans.consigne.fondement.date).toBe(jour(1));
    expect((sans.nonLues || []).map((n) => n.cause)).toEqual(['autre_zone']);
  });
  test('⚠️ DISCRIMINANT — « juste pour aujourd’hui » en Lourd : le jour Mix suivant ne lit pas cette séance, et la cause dite est la zone', () => {
    const k = consigne([seance(0, 100, [6, 6, 6]), seance(1, 100, [7, 7, 7]), seance(2, 115, [4, 4, 4])], { zonePlan: 'mix', zonesDeRoutine: { R: 'mix' }, zonesRecues: recues(['mix', 'mix', 'lourd']) });
    expect(ligne(k)).toEqual([100, 8]);
    expect((k.nonLues || []).map((n) => n.cause)).toEqual(['autre_zone']);
  });
  test('⚠️ DISCRIMINANT — la routine passe de Mix à Lourd : les séances d’avant gardent leur zone, la charge se convertit', () => {
    const k = consigne([seance(0, 100, [6, 6, 6]), seance(1, 100, [7, 7, 7]), seance(2, 100, [8, 8, 8])], { zonePlan: 'lourd', zonesDeRoutine: { R: 'lourd' }, zonesRecues: recues(['mix', 'mix', 'mix']) });
    expect(k.consigne.etat).toBe('nouvelle_zone');
    expect(k.consigne.ligne.charge).toBeGreaterThan(100);
  });
  test('l’ordre : la demande, puis la routine, puis les reps ; « volume », le nom d’avant, se lit Hypertrophie ; un pari sans zone connue ne dit rien', () => {
    const vue = { retenues: [4, 4, 4].map((r) => ({ reps: r, charge_kg: 100 })) }, g = { seance: { id: 'A', routine_id: 'r' } };
    ['hypertrophie', 'volume'].forEach((zone) => expect(M.zonesDeLaSeanceDePlan(vue, g, { r: 'mix' }, { A: [zone] })).toEqual(['hypertrophie']));
    [['inconnue'], [9], []].forEach((zones) => expect(M.zonesDeLaSeanceDePlan(vue, g, { r: 'mix' }, { A: zones })).toEqual(['mix']));
    expect(M.zonesDeLaSeanceDePlan(vue, g, null, { B: ['mix'] })).toEqual(['lourd']);
  });
  // R108-1 — le VRAI plan : une série ratée en Mix change la fourchette du pari suivant (3 à 5), pas la zone demandée.
  test('⚠️ DISCRIMINANT — une série ratée en Mix : ses paris disent tous Mix, et le jour Lourd suivant ne lit pas cette séance', () => {
    const passe = [seance(0, 115, [4, 4, 4], 'L'), seance(1, 100, [7, 7, 7], 'X'), seance(2, 115, [5, 5, 4], 'L')], zonesDeRoutine = { L: 'lourd', X: 'mix' };
    const d = consigne(passe, { zonePlan: 'mix', zonesDeRoutine, zonesRecues: recues(['lourd', 'mix', 'lourd']), reglage: 'franc' });
    let n = 0; const id = () => 'p' + (++n);
    let se = S.ajouterExercice(S.creer({ id: 'S3', userId: 'u', idSerie: id }), 'x', id, { series: 3 });
    const kg = d.consigne.ligne.charge;
    se = S.valider(S.modifierSerie(se, 0, 0, { charge_kg: kg, reps: 4 }), 0, 0, new Date(jour(3)));
    const plan = T.planDeSeance({ seance: { id: 'S3', debut: jour(3), edition: false, exercices: se.exercices, gestes: [] }, consignes: { x: d }, reglage: 'franc', paris: [], suites: {}, objectif: 'les_deux',
      catalogue: { x: { nom: 'Couché', equipement: 'barre', polyarticulaire: true, muscles_primaires: ['pectoraux'] } } });
    const paris = plan.exercices[0].paris.filter(Boolean);
    expect(paris.map((p) => p.borne_basse)).toContain(3);   // prémisse : la fourchette de la réaction est écrite dans le pari
    expect([...new Set(paris.map((p) => p.fondement.zone))]).toEqual(['mix']);
    const tout = passe.concat([seance(3, kg, [4, 4, 4], 'X', [], ['reste_0', 'reste_0', 'reste_0'])]);
    const o = { zonePlan: 'lourd', zonesDeRoutine, reglage: 'franc' }, k = consigne(tout, Object.assign({ zonesRecues: recues(['lourd', 'mix', 'lourd', 'mix']) }, o));
    expect(k.consigne.fondement.date).toBe(jour(2));
    // 115 kg × 5, 5, 4 le dernier jour Lourd : « Me pousser » monte d'un cran, depuis 115 kg (27/12/2026 : à toutes les séries) ; la séance de Mix, à moins de 115 kg, n'y entre pas.
    expect([k.consigne.palier, k.consigne.ligne.charge]).toEqual([115, 117.5]);
  });
});

describe('« ta zone s’étire » : au moins une rep au-dessus du haut', () => {
  // 60 kg, le cran suivant est 64 kg ; un test raté, puis une séance où une série touche 13. `test` : [séries à 60 kg du jour du test, reps du test].
  const etirer = (duJour, test) => {
    const s = [[[52, 12], [52, 12]], [[56, 12], [56, 12]], [[60, 12], [60, 12]], duJour.map((r) => [60, r]).concat([[64, test, 'exploration']]), [[60, 13], [60, 8], [60, 8]]]
      .map((l, i) => ({ debut: jour(i), palier: l[0][0], series: l.map(([kg, r, role]) => ({ charge_kg: kg, reps: r, rpe: null, role: role || 'palier', origine: role || 'travail' })) }));
    return M.consigneApresAFond(s, jour(5), { reglage: 'normal', equipement: 'haltere', correction: 'hypertrophie' });
  };
  test('⚠️ DISCRIMINANT — les séries du jour, fatiguées, ont fait autant que le test : la cible est 13, jamais le haut de la zone ou moins', () => {
    [[[12, 8], 8], [[10, 7], 7], [[10, 7], 8]].forEach(([duJour, test]) => {
      const k = etirer(duJour, test);
      expect([k.etat, k.fondement.cible]).toEqual(['etirement', 13]);
    });
  });
  test('des reps vraiment perdues au test : elles font la cible, comme avant', () => {
    expect(etirer([12, 12], 8).fondement.cible).toBe(16);
  });
});

describe('« tu fais N reps d’habitude »', () => {
  test('⚠️ DISCRIMINANT — une recherche qui n’a pas trouvé sa charge ne dit pas une habitude', () => {
    const facile = [0, 1].map((i) => seance(i, 6, [24, 24], 'R', RECHERCHE, ['reste_10_plus', 'reste_10_plus']));
    const k = consigne(facile.concat([2, 3].map((i) => seance(i, 20, [10, 10]))), {});
    expect(k.consigne.fondement.habitude).toMatchObject({ valeur: 10, seances: 2 });
    // Seules séances connues, elles restent lues : on ne peut rien dire d'autre.
    expect(consigne(facile, {}).consigne).toBeTruthy();
  });
  test('⚠️ DISCRIMINANT — la même recherche parle dans la zone cherchée, même finie dessous : une seule mauvaise séance ne fait pas glisser la zone', () => {
    const mix = [{ geste: 'calage_question', slug: 'x', vise: 7 }];
    const suite = (geste) => consigne([seance(0, 20, [7, 7, 7], 'R', geste, [null, null, null]), seance(1, 20, [6, 5, 4, 2])], {}).consigne.zone;
    expect(suite(mix)).toBe('mix');
    // 27/12/2026 — 7 reps pour 10 cherchées : trop lourd. La séance compte dans la zone cherchée, elle ne dit plus une habitude de 7 (specs/deltas/2026-12-27-une-recherche-parle-dans-sa-zone.md).
    expect(suite([{ geste: 'calage_question', slug: 'x', vise: 10 }])).toBe('hypertrophie');
  });
  test('⚠️ DISCRIMINANT — des séances d’un autre format entre celles qui comptent : « 3 de tes 5 dernières séances »', () => {
    const f = [seance(0, 100, [10, 10]), seance(1, 130, [4, 4]), seance(2, 100, [10, 10]), seance(3, 130, [4, 4]), seance(4, 100, [10, 10])];
    const h = consigne(f, {}).consigne.fondement.habitude;
    expect(h).toMatchObject({ valeur: 10, seances: 3, sur: 5 });
    expect(consigne([0, 1, 2].map((i) => seance(i, 100, [10, 10])), {}).consigne.fondement.habitude.sur).toBeUndefined();
  });
});

describe('la place d’un test est celle du nombre écrit', () => {
  test('⚠️ DISCRIMINANT — 10 reps puis 9 en Hypertrophie : « dans ta zone », et ce qu’il faut pour qu’il gagne une série', () => {
    const c = JSON.parse(JSON.stringify(CONSIGNES.find((x) => x.id === 'N8')));
    c.seances[4].series = [[28, 12, 'palier'], [32, 10, 'exploration'], [32, 9, 'exploration']].map(([kg, r, role]) => ({ charge_kg: kg, reps: r, rpe: null, role, origine: 'travail' }));
    const k = M.consigneApresAFond(c.seances, c.avant, { reglage: 'normal', equipement: 'haltere', correction: null });
    expect(k.etat).toBe('garde');
    expect(sain(M.libellesConsigne(k, c.avant).gris)).toMatch(/est dans ta zone : on le garde\.$/);
    expect(sain(M.pourquoiConsigne(k, 'normal', c.avant).etat)).toBe('Ton test à 32 kg a fait 10 reps, dans ta zone : il tient. On le garde ; quand toutes ses séries feront 10 reps, il en gagnera une.');
  });
});
