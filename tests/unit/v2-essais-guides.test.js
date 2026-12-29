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
  const o = Object.assign({ n: faites.length, vise: 10, gestes: [], opt: {}, entrees: {}, passe: [], rang: 0 }, reglages || {});
  const opt = options(o.opt), debut = jour(o.rang);
  let se = S.ajouterExercice(S.creer({ id: 'S' + o.rang, userId: 'u', idSerie: id }), 'x', id, { series: o.n, reps_visees: o.vise });
  faites.forEach(([c, r, e], i) => {
    se = S.modifierSerie(se, 0, i, { charge_kg: c, reps: r });
    if (e) se = S.definirEffort(se, 0, i, { rpe: null, ressenti: 'reste_' + e });
    se = S.valider(se, 0, i, new Date(Date.parse(debut) + (i + 1) * 4 * 60000));
  });
  o.gestes.forEach((g) => { se = S.noterGeste(se, Object.assign({ slug: 'x' }, typeof g === 'function' ? g(se) : g)); });
  if (faites.length) se = S.noterGeste(se, { geste: 'calage_question', slug: 'x', vise: o.vise });   // écrit par l'app à la première validation
  const groupe = { seance: { id: 'S' + o.rang, debut, gestes: se.gestes }, series: se.exercices[0].series.filter((q) => q.validee_a)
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
    expect(r.c.barrePropose).toMatchObject({ quoi: 'lourde', titre: 'Ta salle a une barre plus légère ?' });
    expect(r.c.barrePropose.gestes.map((g) => sain(g.texte))).toEqual(['Oui, 15 kg', 'Oui, 10 kg', 'Non, pas plus légère', 'Garder la barre de 20 kg']);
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

// 24/12/2026 (specs/deltas/2026-12-24-la-charge-trouvee-est-celle-d-ou-l-on-repart.md, relecture R80-1) — la séance d'après repart de la charge que l'écran a dite trouvée.
describe('la charge trouvée est celle d’où l’on repart', () => {
  const PROFILS = [{ debutant: true, anciennete: 'moins_1_an', protegee: true }, { debutant: false, anciennete: '1_3_ans' }];
  const depart = (passe, opt, vise, rang) => {
    const s = jouer([], { n: 3, vise: vise || 10, opt: opt || PROFILS[0], passe, rang: rang || 1 }), l = s.x.lignes[0];
    expect(s.erreurs).toEqual([]);
    return l.prerempli ? l.prerempli.charge_kg : l.charge;
  };
  const R1 = [[20, 8, '6_9'], [25, 5], [22.5, 8, '2']], R2 = [[20, 10, '10_plus'], [27.5, 6, '0'], [25, 10, '1']];

  test.each(PROFILS)('⚠️ trois charges différentes, un premier essai léger, une charge ratée au milieu', (opt) => {
    [[R1, 8, 22.5], [R2, 10, 25]].forEach(([faites, vise, kg]) => {
      const r = jouer(faites, { vise, opt });
      expect(r.c.issue).toMatchObject({ etat: 'trouvee', charge: kg });
      expect(dit(r)).toMatch(/La prochaine fois, je pars de là\.$/);
      expect(depart([r.groupe], opt, vise)).toBe(kg);
    });
  });

  test.each(PROFILS)('⚠️ une série plus légère faite après ne remplace pas la charge plus lourde qui a tenu', (opt) => {
    const r = jouer([[100, 10, '1'], [100, 10, '0'], [80, 10, '1']], { opt });
    expect(titre(r)).toBe('Ta charge : 100 kg × 10');
    expect(r.c.prochaineFois).toBe(100);
    expect(depart([r.groupe], opt)).toBe(100);
  });

  test('⚠️ plus lourd déjà tenu très facilement : jamais « un essai de plus » plus léger', () => {
    const r = jouer([[30, 10, '10_plus'], [25, 10, '1']]);
    expect(titre(r)).toBe('Pas encore ta charge');
    expect(r.c.essaiPropose).toBeNull();
  });

  test.each(PROFILS)('⚠️ la recherche dure deux séances : la seconde trouve, la troisième repart de là', (opt) => {
    const a = jouer([[20, 0], [20, 0]], { opt }), b = jouer(R2, { opt, passe: [a.groupe], rang: 1 });
    expect(depart([a.groupe, b.groupe], opt, 10, 2)).toBe(25);
  });

  test('une séance sans recherche (import, visée inconnue) se lit comme avant, et la date ne compte pas', () => {
    const g = jouer(R2).groupe, sans = (gestes) => ({ seance: Object.assign({}, g.seance, { gestes }), series: g.series });
    expect(depart([sans(undefined)])).toBe(27.5);
    expect(depart([sans([{ geste: 'calage_question', slug: 'x' }])])).toBe(27.5);
    expect(depart([sans([{ geste: 'calage_question', slug: 'autre', vise: 10 }])])).toBe(27.5);
    // Une séance importée plus ancienne, ajoutée ensuite : la recherche se lit toujours par la recherche.
    const vieille = { seance: { id: 'V', debut: jour(-3) }, series: g.series.map((s, i) => Object.assign({}, s, { id: 'v' + i, session_id: 'V', charge_kg: 20, reps: 10, ressenti: null })) };
    expect(depart([vieille, g])).toBe(25);
  });

  test('la séance corrigée après coup : la lecture suit ce qui est écrit aujourd’hui', () => {
    const g = jouer(R2).groupe, avec = (i, champs) => ({ seance: g.seance, series: g.series.map((s, j) => (j === i ? Object.assign({}, s, champs) : s)) });
    expect(depart([avec(1, { reps: 10, ressenti: 'reste_1' })])).toBe(27.5);   // 27,5 kg avait tenu
    expect(depart([{ seance: g.seance, series: g.series.slice(0, 1) }], { debutant: false, anciennete: '1_3_ans' })).toBe(27.5);   // 20 kg trop léger : la recherche continue de là (27/12/2026)
    expect(depart([])).toBe(20);
  });

  test('« Sans coach cette fois » passe avant, un recul ne compte pas', () => {
    const g = jouer(R2).groupe;
    const muette = M.consigneDExercice([{ seance: g.seance, series: g.series.map((s) => Object.assign({}, s, { sans_coach: true })) }], {}, jour(1), options());
    expect(muette).toMatchObject({ consigne: { etat: 'silence', raison: 'premiere_fois' } });
    const recul = Object.assign({}, g.series[2], { id: 'r', type_serie: 'recul', charge_kg: 15, reps: 12, ressenti: 'reste_0', rang: 4 });
    expect(depart([{ seance: g.seance, series: g.series.concat([recul]) }])).toBe(25);
  });

  test('une aide, rangée en négatif : −20 kg ratés sont plus durs que −25 kg tenus', () => {
    const opt = { debutant: false, anciennete: '1_3_ans', equipement: 'machine', charge: 'assistance' };
    const g = jouer([[-30, 10, '3_5'], [-20, 6, '0'], [-25, 10, '1']], { opt }).groupe;
    const c = M.consigneDExercice([g], {}, jour(1), options(opt)).consigne;
    expect(c.ligne.charge).toBe(-25);
  });

  test('le geste garde sa visée, et l’app l’écrit', () => {
    const se = S.noterGeste({ gestes: [] }, { geste: 'calage_question', slug: 'x', vise: 10 });
    expect(se.gestes).toEqual([{ geste: 'calage_question', slug: 'x', vise: 10 }]);
    expect(require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8')).toMatch(/calage_question', slug: exo\.exercise_slug, vise: planDeLExercice\(iExo\)\.calage\.n/);
  });

  // R82-1 — une recherche rouverte : ses essais plus légers étaient pris pour des séries restées à l'ancienne charge (« Ta charge : 25 kg », puis « je pars de 20 kg »).
  test('⚠️ DISCRIMINANT — la recherche rouverte après une séance à 20 kg trouve 25 kg : la suite et la séance d’après partent de 25 kg', () => {
    const avant = { seance: { id: 'V', debut: jour(0), gestes: [] }, series: [1, 2, 3].map((r) => ({ id: 'v' + r, session_id: 'V', exercise_slug: 'x', rang: r, type_serie: 'travail',
      charge_kg: 20, reps: 10, ressenti: 'reste_3_plus', validee_a: jour(0) })) };
    [[[20, 12, '3_5'], [25, 10, '1'], [25, 9, '1']], [[20, 13, '6_9'], [22.5, 12, '3_5'], [25, 13, '1']]].forEach((faites) => {
      const r = jouer(faites, { passe: [avant], rang: 1, opt: PROFILS[0] });
      expect([r.c.issue.etat, r.c.issue.charge, r.c.prochaineFois]).toEqual(['trouvee', 25, 25]);
      expect(M.consigneDExercice([avant, r.groupe], {}, jour(2), options(PROFILS[0])).consigne.ligne.charge).toBe(25);
    });
  });

  test('⚠️ toute charge trouvée tient sa promesse', () => {
    let vues = 0; const fautes = [];
    PROFILS.forEach((profil) => ['barre', 'machine', 'lest'].forEach((equipement) => [4, 8, 10, 15].forEach((vise) => {
      for (let max = 28; max < 110; max += 9) [0, 0.05].forEach((fatigue) => {
        const opt = Object.assign({ equipement }, profil), faites = [];
        for (let i = 0; i < 4; i++) {
          const c = jouer(faites, { n: 4, vise, opt, entrees: profil.debutant ? {} : { habituelles: { x: 0 } } }).c, kg = c && c.suivante ? c.suivante.charge : null;
          if (kg === null) break;
          const cap = Math.max(0, Math.floor(30 * (max * (1 - fatigue * i) / kg - 1))), reste = cap - vise;
          faites.push([kg, Math.min(cap, vise), cap < 1 ? undefined : reste >= 10 ? '10_plus' : reste >= 6 ? '6_9' : reste >= 3 ? '3_5' : String(Math.max(0, reste))]);
        }
        if (!faites.length) return;
        const r = jouer(faites, { vise, opt });
        if (!r.c || !r.c.issue || r.c.issue.etat !== 'trouvee') return;
        vues++;
        const kg = depart([r.groupe], opt, vise);
        // 27/12/2026 : trouvée au haut de sa zone, la charge monte dès la séance d'après (`monteeDe`), et l'écran l'a annoncé.
        const m = M.monteeDe(M.consigneDExercice([r.groupe], {}, jour(1), options(opt)).consigne);
        if ((m === null ? kg : m.de) !== r.c.issue.charge || r.c.prochaineFois !== kg) fautes.push([profil.debutant, equipement, vise, faites, r.c.issue.charge, r.c.prochaineFois, kg]);
      });
    })));
    expect(vues).toBeGreaterThan(60);
    expect(fautes).toEqual([]);
  });
});
