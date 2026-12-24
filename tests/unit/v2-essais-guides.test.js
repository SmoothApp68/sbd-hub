/** @jest-environment node */
//
// 24/12/2026 — LES ESSAIS GUIDÉS (specs/deltas/2026-12-24-essais-guides.md) : la charge en titre, une vraie fin, « Un essai de plus », la barre trop lourde.
// Le VRAI chemin : la consigne, le plan, la suite de l'exercice, puis la séance d'après. Séances SYNTHÉTIQUES. Aucune charge ne change ici : elles sont tenues par v2-calage-*.
process.env.TZ = 'Europe/Paris';
['modele', 'palier', 'profil', 'periode', 'generateur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

const jour = (i) => new Date(Date.UTC(2026, 9, 1 + i * 4, 17)).toISOString();
const sain = (t) => (t === null || t === undefined ? t : String(t).replace(/[\u00a0\u202f]/g, ' '));
let k = 0; const id = () => 's' + (++k);
const options = (o) => Object.assign({ slug: 'x', mesure: 'charge_reps', equipement: 'barre', reglage: 'normal', intention: 'progresser', edition: false, objectif: 'muscle',
  debutant: true, anciennete: 'moins_1_an', seancesSousConsigne: [] }, o || {});

// Une séance `faites` = [[charge, reps, effort], …] sur `n` lignes de 10 reps ; `gestes` : notés sur elle ; `passe` : les groupes d'avant.
function jouer(faites, reglages) {
  const o = Object.assign({ n: faites.length, gestes: [], opt: {}, entrees: {}, passe: [], rang: 0 }, reglages || {});
  const opt = options(o.opt), debut = jour(o.rang);
  let se = S.ajouterExercice(S.creer({ id: 'S' + o.rang, userId: 'u', idSerie: id }), 'x', id, { series: o.n, reps_visees: 10 });
  faites.forEach(([c, r, e], i) => {
    se = S.modifierSerie(se, 0, i, { charge_kg: c, reps: r });
    if (e) se = S.definirEffort(se, 0, i, { rpe: null, ressenti: 'reste_' + e });
    se = S.valider(se, 0, i, new Date(Date.parse(debut) + (i + 1) * 4 * 60000));
  });
  o.gestes.forEach((g) => { se = S.noterGeste(se, Object.assign({ slug: 'x' }, typeof g === 'function' ? g(se) : g)); });
  const groupe = { seance: { id: 'S' + o.rang, debut }, series: se.exercices[0].series.filter((q) => q.validee_a)
    .map((q, j) => Object.assign({ session_id: 'S' + o.rang, exercise_slug: 'x' }, q, { rang: j + 1 })) };
  const d = M.consigneDExercice(o.passe, {}, debut, opt);
  const fini = faites.length === se.exercices[0].series.length;
  const suite = fini && faites.length ? M.suiteDExercice(o.passe, groupe, {}, new Date(Date.parse(debut) + 36e5).toISOString(), opt) : null;
  const e = Object.assign({ seance: { id: 'S' + o.rang, debut, edition: false, exercices: se.exercices, gestes: se.gestes }, consignes: { x: d }, reglage: 'normal', paris: [], objectif: 'muscle',
    suites: suite ? { x: { consigne: suite.apres.consigne } } : {}, debutant: opt.debutant,
    catalogue: { x: { nom: 'Exercice', equipement: opt.equipement, polyarticulaire: true, muscles_primaires: ['pectoraux'] } } }, o.entrees);
  const plan = T.planDeSeance(e), x = plan.exercices[0];
  return { x, c: x.calage, l: x.calage && x.calage.libelles, groupe, erreurs: T.verifierPlan(plan, e).erreurs };
}
const titre = (r) => sain(r.l.titre), dit = (r) => sain(r.l.pourquoi);
const FACILES = [[20, 10, '10_plus'], [27.5, 10, '10_plus'], [37.5, 10, '3_5']];

describe('la charge en titre', () => {
  test('⚠️ avant la première série : « Essai 1 », la barre vide, et la charge connue se tape', () => {
    const r = jouer([], { n: 3 });
    expect(titre(r)).toBe('Essai 1 : 20 kg × 10');
    expect(dit(r)).toBe('La barre vide, pour commencer. Tu connais déjà une charge facile ? Tape-la, je pars de là.');
    expect(r.l.consigne).toBeNull();
    expect(r.erreurs).toEqual([]);
  });
  test('⚠️ après une série : la charge suivante, et la montée dite en kilos', () => {
    const r = jouer(FACILES.slice(0, 1), { n: 3 });
    expect(titre(r)).toBe('Essai 2 : 27,5 kg × 10');
    expect(dit(r)).toBe('20 kg × 10, 10 ou + en réserve : je monte de 7,5 kg.');
  });
  test('un essai trop lourd : les reps visées le disent, jamais la réserve', () => {
    const r = jouer([[20, 10, '10_plus'], [27.5, 6, '0']], { n: 3 });
    expect(titre(r)).toBe('Essai 3 : 25 kg × 10');
    expect(dit(r)).toBe('27,5 kg × 6, pour 9 à 12 visées : je descends d’un cran.');
  });
  test('la charge trouvée avant la fin n’est plus un essai', () => {
    const r = jouer([[20, 10, '10_plus'], [27.5, 10, '1']], { n: 3 });
    expect(titre(r)).toBe('Ta charge : 27,5 kg × 10');
    expect(dit(r)).toBe('27,5 kg × 10, 1 en réserve : je garde cette charge.');
  });
  test('sans effort noté dans la fourchette : la charge tient, et la question se redit', () => {
    const r = jouer([[20, 10]], { n: 3 });
    expect(titre(r)).toBe('Essai 2 : 20 kg × 10');
    expect(dit(r)).toBe('20 kg × 10, pour 9 à 12 visées : je garde cette charge. Dis-moi combien il t’en restait.');
  });
  test('un confirmé qui a dit sa charge voit la charge de départ et sa raison', () => {
    const r = jouer([], { n: 3, opt: { debutant: false, anciennete: '1_3_ans' }, entrees: { habituelles: { x: 80 } } });
    expect(titre(r)).toBe('Essai 1 : 77,5 kg × 10');
    expect(dit(r)).toMatch(/^Tu as dit 80 kg : je pars d’un cran en dessous/);
  });
  test('un confirmé à qui l’on demande sa charge ne voit aucun essai', () => {
    expect(titre(jouer([], { n: 3, opt: { debutant: false, anciennete: '1_3_ans' } }))).toBe('On trouve ta charge');
  });
});

describe('une vraie fin', () => {
  test('⚠️ pas trouvée : dite, un essai de plus proposé, et la charge d’où l’on repart', () => {
    const r = jouer(FACILES);
    expect(titre(r)).toBe('Pas encore ta charge');
    expect(dit(r)).toBe('37,5 kg × 10, et il t’en restait 3 à 5.');
    expect(sain(r.c.essaiPropose.oui)).toBe('Un essai de plus : 42,5 kg × 10');
    expect(sain(r.c.essaiPropose.detail)).toBe('Si tu t’arrêtes, je pars de 42,5 kg la prochaine fois. Ta routine ne change pas.');
    expect(r.x.file.carte).toBe('calage');
    expect(r.erreurs).toEqual([]);
  });
  test('⚠️ trouvée : la charge, ce qu’il restait, et d’où l’on repart', () => {
    const r = jouer(FACILES.concat([[42.5, 10, '1']]));
    expect(titre(r)).toBe('Ta charge : 42,5 kg × 10');
    expect(dit(r)).toBe('Il t’en restait 1. La prochaine fois, je pars de là.');
    expect(r.c.essaiPropose).toBeNull();
    expect(r.x.file.carte).toBeNull();
  });
  test('⚠️ sans réponse d’effort, on ne dit ni « ta charge » ni « pas encore »', () => {
    const r = jouer([[20, 10, '10_plus'], [27.5, 10]]);
    expect(titre(r)).toBe('Ta dernière série : 27,5 kg × 10');
    expect(dit(r)).toMatch(/^Dis-moi combien il t’en restait : je saurai si c’est ta charge\./);
    expect(r.c.essaiPropose).toBeNull();
  });
  test('⚠️ encadrée : 30 kg tenus, 32,5 kg ratés, la charge est trouvée même si la dernière série a raté', () => {
    const r = jouer([[30, 10], [32.5, 6, '0']]);
    expect(titre(r)).toBe('Ta charge : 30 kg × 10');
    expect(r.c.essaiPropose).toBeNull();
    expect(titre(jouer([[30, 10], [32.5, 0]]))).toBe('Ta charge : 30 kg × 10');
  });
  test('un « 0 rep » ne propose pas d’essai de plus', () => {
    const r = jouer([[20, 10, '10_plus'], [40, 0]]);
    expect(titre(r)).toBe('Pas encore ta charge');
    expect(r.c.essaiPropose).toBeNull();
  });
});

describe('« Un essai de plus » se propose, une fois, jamais à qui manque de temps', () => {
  const sans = (reglages) => { const r = jouer(FACILES, reglages); expect(r.c.essaiPropose).toBeNull(); expect(titre(r)).toBe('Pas encore ta charge'); return r; };
  test('⚠️ « M’arrêter là » : la carte part, la suite reste dite', () => {
    expect(dit(sans({ gestes: [{ geste: 'essai_refus' }] }))).toBe('37,5 kg × 10, et il t’en restait 3 à 5. La prochaine fois, je pars de 42,5 kg.');
  });
  test('⚠️ peu de temps (séance raccourcie, « Moins en ce moment », « C’est mon maximum »)', () => {
    sans({ gestes: [{ geste: 'raccourci', retires: [] }] });
    sans({ entrees: { tempsReponse: 'moins' } });
    sans({ entrees: { tempsReponse: 'max' } });
    expect(jouer(FACILES, { entrees: { tempsReponse: 'ok' } }).c.essaiPropose).toBeTruthy();
  });
  test('⚠️ l’essai déjà pris ne se repropose pas ; sa série supprimée, il revient', () => {
    sans({ gestes: [(se) => ({ geste: 'essai_de_plus', serie: se.exercices[0].series[2].id })] });
    expect(jouer(FACILES, { gestes: [{ geste: 'essai_de_plus', serie: 'partie' }] }).c.essaiPropose).toBeTruthy();
  });
  test('l’essai posé est une série de travail de plus, à la charge proposée', () => {
    let r = jouer(FACILES, { n: 4 });
    expect(titre(r)).toBe('Essai 4 : 42,5 kg × 10');
    expect(r.x.lignes[3].prerempli.charge_kg).toBe(42.5);
    expect(r.x.lignes.every((l) => l.type === 'travail')).toBe(true);
  });
  test('un geste sans sa série n’est pas noté', () => {
    expect(S.noterGeste({ gestes: [] }, { geste: 'essai_de_plus', slug: 'x' }).gestes).toEqual([]);
  });
});

describe('la barre vide est trop lourde', () => {
  test('⚠️ 20 kg × 5 : dit, avec ses gestes', () => {
    const r = jouer([[20, 5, '0']], { n: 3 });
    expect(titre(r)).toBe('La barre est trop lourde pour l’instant');
    expect(dit(r)).toBe('20 kg × 5, pour 9 à 12 visées. Il n’y a pas plus léger à cette barre.');
    expect(r.c.barrePropose).toEqual({ halteres: 'Prendre des haltères', salle: 'Une barre plus légère de ma salle', garder: 'Garder cette barre' });
    expect(r.x.file.carte).toBe('calage');
    expect(r.erreurs).toEqual([]);
  });
  test('⚠️ plus aucune série à faire (ou l’exercice remplacé) : le fait et la suite, sans gestes', () => {
    const r = jouer([[20, 5, '0']], { n: 1 });
    expect(titre(r)).toBe('La barre est trop lourde pour l’instant');
    expect(dit(r)).toMatch(/^20 kg × 5, pour 9 à 12 visées\. Il n’y a pas plus léger à cette barre\. La prochaine fois, je pars de /);
    expect(r.c.barrePropose).toBeNull();
    expect(r.erreurs).toEqual([]);
  });
  test('⚠️ la barre a tenu, puis la fatigue : jamais « trop lourde », c’est la charge (R80-2)', () => {
    [[[20, 10, '1'], [20, 7]], [[20, 10], [20, 10], [20, 8]], [[20, 10, '1'], [20, 0]]].forEach((faites) => {
      [3, faites.length].forEach((n) => {
        const r = jouer(faites, { n });
        expect(r.c.barrePropose).toBeNull();
        expect(titre(r)).toBe('Ta charge : 20 kg × 10');
        expect(r.erreurs).toEqual([]);
      });
    });
  });
  test('⚠️ à 0 rep aussi', () => {
    const r = jouer([[20, 0]], { n: 3 });
    expect(titre(r)).toBe('La barre est trop lourde pour l’instant');
    expect(r.c.barrePropose).toBeTruthy();
  });
  test('« Garder cette barre » : la carte part, la charge reste', () => {
    const r = jouer([[20, 5, '0']], { n: 3, gestes: [{ geste: 'barre_gardee' }] });
    expect(r.c.barrePropose).toBeNull();
    expect(titre(r)).toBe('Essai 2 : 20 kg × 10');
    expect(dit(r)).toBe('20 kg × 5, pour 9 à 12 visées. Je n’ai pas plus léger ici : je garde cette charge.');
  });
  test('jamais hors de la barre, ni quand la barre a encore des disques à perdre', () => {
    expect(jouer([[5, 5, '0']], { n: 3, opt: { equipement: 'machine' } }).c.barrePropose).toBeNull();
    expect(jouer([[40, 5, '0']], { n: 3 }).c.barrePropose).toBeNull();
  });
});

// Ce que l'écran annonce est ce que la séance d'après propose : la même charge, sur beaucoup de premières séances.
test('⚠️ « La prochaine fois, je pars de X » : la séance d’après part bien de X', () => {
  const EFFORTS = [undefined, '0', '1', '2', '3_5', '6_9', '10_plus'], fautes = [];
  let vues = 0;
  ['barre', 'machine', 'haltere'].forEach((equipement) => [true, false].forEach((debutant) => EFFORTS.forEach((e) => [0, 4, 6, 8, 10, 12, 16].forEach((reps) => {
    const opt = { equipement, debutant, anciennete: debutant ? 'moins_1_an' : '1_3_ans' };
    const r = jouer([[30, 10, '10_plus'], [40, reps, reps ? e : undefined]], { opt });
    expect(r.erreurs).toEqual([]);
    if (!r.c || r.c.prochaineFois === null) return;
    vues++;
    const s = jouer([], { n: 3, opt, passe: [r.groupe], rang: 1 });
    const l = s.x.lignes.filter((q) => q.type === 'travail' || q.type === 'test');
    const ch = l[0].prerempli ? l[0].prerempli.charge_kg : l[0].charge;
    if (ch !== r.c.prochaineFois) fautes.push([equipement, debutant, reps, e, r.c.prochaineFois, ch]);
  }))));
  expect(vues).toBeGreaterThan(200);
  expect(fautes).toEqual([]);
});
