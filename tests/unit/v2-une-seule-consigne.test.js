/** @jest-environment node */
//
// 29/12/2026 — UNE SEULE CONSIGNE EN SÉANCE (v2-atelier/specs/deltas/2026-12-29-une-seule-consigne.md) : le titre, « Pourquoi ? », le coach et la case disent la même série, celle qui reste à
// faire. Joué série par série sur plusieurs profils ; I328 (`verifierPlan`) échoue dès que deux endroits se contredisent.

process.env.TZ = 'Europe/Paris';
['modele', 'palier', 'semaine', 'profil', 'periode', 'generateur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js'), S = require('../../v2/js/seance.js'), T = require('../../v2/js/plan.js');
const Pourquoi = require('../../v2/js/pourquoi.js'), Assistant = require('../../v2/js/assistant.js');

const sp = (t) => (t === null || t === undefined ? t : String(t).replace(/[\u00a0\u202f]/g, ' '));
const J = (i) => new Date(Date.UTC(2026, 10, 1 + i * 3, 18)).toISOString();
let nb = 0;
const passe = (hist) => hist.map((s, i) => ({ seance: { id: 'H' + i, debut: J(i) }, series: s.map((q) => ({ id: 'r' + (++nb), rang: nb, charge_kg: q[0], reps: q[1], rpe: null,
  ressenti: q[2] || null, type_serie: 'travail', exercise_slug: 'x' })) }));

// Le plan après chaque série : `faites` = `[kg, reps, ressenti]` ; `types` : le type de chaque ligne ; les paris posés à chaque série la figent, comme dans l'app.
function jouer(p, faites) {
  const H = passe(p.hist), jour = J(p.hist.length), o = Object.assign({ mesure: 'charge_reps', equipement: p.equipement || 'barre', intention: 'progresser', reglage: p.reglage || 'normal',
    edition: false, debutant: p.debutant === true, objectif: p.objectif || 'muscle' }, p.options);
  const r0 = M.consigneDExercice(H, undefined, jour, o);
  let k = 0;
  const id = () => 'q' + (++k);
  const se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: id }), 'x', id, { series: p.n || 3 });
  (p.types || []).forEach((t, i) => { if (se.exercices[0].series[i]) Object.assign(se.exercices[0].series[i], { type_serie: t, reps_visees: t === 'recul' ? 8 : null }); });
  const paris = [], vues = [];
  for (let j = 0; j <= faites.length; j++) {
    const e = { seance: { id: 'S', debut: jour, edition: false, exercices: se.exercices, gestes: p.gestes ? p.gestes(j) : [] }, consignes: { x: r0 }, paris, suites: {}, reglage: o.reglage,
      objectif: o.objectif, debutant: o.debutant, catalogue: { x: { nom: 'X', mesure: 'charge_reps', equipement: o.equipement, pas: p.pas || 2.5, muscles_primaires: ['pectoraux'], muscles_secondaires: [], muscles_stabilisateurs: [] } } };
    const plan = T.planDeSeance(e), x = plan.exercices[0];
    vues.push({ x, plan, e, ecarts: T.verifierPlan(plan, e).erreurs.filter((m) => /^I(328|26|6|163|169) /.test(m)), titre: x.demande.jaune.map(sp), donc: sp(x.pourquoi && x.pourquoi.donc) });
    if (j === faites.length) break;
    const s = se.exercices[0].series[j], q = faites[j];
    if (x.paris[j]) paris.push(Object.assign({ set_id: s.id }, x.paris[j]));
    Object.assign(s, { charge_kg: q[0], reps: q[1], ressenti: q[2] || null, validee_a: new Date(Date.parse(jour) + (j + 1) * 24e4).toISOString() });
  }
  return vues;
}
const feuille = (v) => Pourquoi.feuille({ slug: 'x', consigne: v.x.consigne, lecture: null, plan: null, pourquoi: v.x.pourquoi, exercice: v.x, reglage: 'normal', debut: v.e.seance.debut, fini: false, premierPari: null });
const DEBUTANT = { hist: [[[10, 9, 'reste_1'], [10, 9, 'reste_1']]], n: 3, equipement: 'machine', pas: 5, debutant: true };

test('⚠️ une série ratée à fond change la suite : le titre, « Donc », la feuille et le coach disent la série à faire', () => {
  const [avant, apres] = jouer(DEBUTANT, [[10, 8, 'reste_0']]);
  expect(avant.titre).toEqual(['10 kg × 10']);
  expect(avant.x.demande.gris).toBeTruthy();
  expect(apres.x.lignes[1].vise).toBe(7);
  expect(apres.titre).toEqual(['10 kg × 7']);
  expect(apres.donc).toBe('Donc 10 kg × 7.');
  expect(apres.x.demande.gris).toBeNull();
  const f = feuille(apres);
  expect(sp(f.question)).toBe('Pourquoi 10 kg × 7 ?');
  expect(sp(f.raison)).toMatch(/la suite vise 7.* Au départ, je demandais 10 kg × 10\.$/);
  expect([f.courbe, f.suite]).toEqual([null, null]);
  const ctx = Assistant.contexteDe({ nom: 'X', x: apres.x, groupes: [] });
  expect([sp(ctx.consigne), sp(ctx.coach)]).toEqual(['10 kg × 7', 'Donc 10 kg × 7.']);
});

const H = (kg, reps) => [[kg, reps], [kg, reps], [kg, reps]];
const PROFILS = {
  'débutant à la machine': DEBUTANT,
  'débutant à la barre': { hist: [H(40, 8)], debutant: true },
  'Normal, une rep de plus': { hist: [H(60, 9), H(60, 10)] },
  'Franc, un essai en vue': { hist: [H(60, 12), H(60, 12)], reglage: 'franc' },
  'Me ménager': { hist: [H(60, 12), H(60, 12)], reglage: 'prudent' },
  'Force': { hist: [H(100, 4), H(100, 5)], objectif: 'force' },
  'des séries plus légères': { hist: [H(100, 4), H(100, 5)], objectif: 'force', types: ['travail', 'recul', 'recul'] },
  '65 ans et plus': { hist: [H(40, 9), H(40, 10)], options: { protegee: true, plus65: true } }
};
const GESTES = [['tout fait', (l) => [l.charge, l.vise]], ['à fond', (l) => [l.charge, Math.max(1, l.vise - 2), 'reste_0']], ['loin dessous', (l) => [l.charge, Math.max(0, l.vise - 5), 'reste_0']],
  ['plus lourd', (l) => [l.charge + 5, l.vise]], ['plus léger', (l) => [l.charge - 5, l.vise + 2]]];
test.each(Object.keys(PROFILS))('⚠️ %s : à chaque série, le titre dit la prochaine case', (nom) => {
  const p = PROFILS[nom];
  let changes = 0;
  GESTES.forEach(([geste, fait]) => {
    const faites = [];
    for (let i = 0; i < 2; i++) {
      const v = jouer(p, faites).pop(), l = v.x.lignes.filter((q) => !q.validee)[0], d = l.type === 'recul' && l.recul ? l.recul : l;
      if (d.charge === null || d.vise === null) return;
      faites.push(fait({ charge: d.charge, vise: d.vise }));
    }
    jouer(p, faites).forEach((v, i) => {
      expect([geste, i, v.ecarts]).toEqual([geste, i, []]);
      if (v.x.demande.nature !== 'depart') changes++;
    });
  });
  if (nom !== '65 ans et plus') expect(changes).toBeGreaterThan(0);
});

test('⚠️ la grosse série faite, le titre passe à la série plus légère, avec la charge de sa case', () => {
  const [, apres] = jouer(PROFILS['des séries plus légères'], [[102.5, 3]]);
  expect(apres.x.demande.nature).toBe('legere');
  expect(apres.titre).toEqual(['85 kg × 8']);   // sans « ≈ » : la barre à charger (30/12/2026)
  expect(apres.donc).toBe('Donc 85 kg × 8.');
  expect(apres.x.lignes[1].prerempli).toMatchObject({ charge_kg: 85, reps: 8 });
});

// 30/12/2026 (specs/deltas/2026-12-30-gros-chiffre-series-legeres.md) — le chiffre baisse, une ligne dit pourquoi, avec ce qui a été FAIT.
test('⚠️ les séries plus légères : « Série plus légère, après tes 102,5 kg × 3. », jusqu’à la dernière', () => {
  const v = jouer(PROFILS['des séries plus légères'], [[102.5, 3], [85, 8]]);
  expect(v.map((q) => sp(q.x.demande.legere || null))).toEqual([null, 'Série plus légère, après tes 102,5 kg × 3.', 'Série plus légère, après tes 102,5 kg × 3.']);
  expect(v[1].x.demande.gris).toBeNull();
  v.forEach((q) => expect(q.ecarts).toEqual([]));
  // deux séries lourdes : la plus lourde des deux ; à 0 rep, rien n'est dit de la série lourde
  const deux = jouer(Object.assign({}, PROFILS['des séries plus légères'], { n: 4, types: ['travail', 'travail', 'recul', 'recul'] }), [[102.5, 3], [100, 4]]).pop();
  expect(sp(deux.x.demande.legere)).toBe('Série plus légère, après tes 102,5 kg × 3.');
  const zero = jouer(PROFILS['des séries plus légères'], [[102.5, 0]]).pop();
  expect(sp(zero.x.demande.legere)).toBe('Série plus légère.');
  [deux, zero].forEach((q) => expect(q.ecarts).toEqual([]));
});

test('⚠️ I328 voit un chiffre qui baisse sans dire pourquoi, et une série lourde mal dite', () => {
  const dits = (legere) => {
    const v = jouer(PROFILS['des séries plus légères'], [[102.5, 3]])[1];
    v.x.demande = Object.assign({}, v.x.demande, { legere });
    return T.verifierPlan(v.plan, v.e).erreurs.filter((m) => /^I328/.test(m)).length;
  };
  expect([dits(null), dits('Série plus légère, après tes 100 kg × 3.')]).toEqual([1, 1]);
});

test('⚠️ I328 voit un titre qui ne dit plus la case, et une phrase du départ restée dessous', () => {
  const v = jouer(DEBUTANT, [[10, 8, 'reste_0']])[1];
  v.x.demande = Object.assign({}, v.x.demande, { jaune: ['10 kg × 10'], gris: 'Une rep de plus : 10 kg × 10.' });
  const dits = T.verifierPlan(v.plan, v.e).erreurs.filter((m) => /^I328/.test(m));
  expect(dits.length).toBe(3);
});

test('les écrans lisent la demande du moment, jamais celle du départ', () => {
  const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '../../v2/js');
  const lecteurs = fs.readdirSync(dir).filter((f) => /\.js$/.test(f) && /entete\.(jaune|gris|court)\b/.test(fs.readFileSync(path.join(dir, f), 'utf8')));
  expect(lecteurs.sort()).toEqual(['plan.js', 'rejeu.js']);   // le rejeu montre les deux, exprès
});

// 30/12/2026 (specs/deltas/2026-12-30-ou-se-met-le-lest.md) — la charge plus légère est proposée, pas prise : la case ne redemande pas plus que la série qu'on vient de manquer.
test('⚠️ « Prendre 85 kg » pas encore touché : la visée ne remonte pas, et la phrase du départ ne revient pas', () => {
  // 87,5 kg pris la dernière fois : 6 reps partout, 7 demandées aujourd'hui.
  const v = jouer({ hist: [H(85, 8), H(85, 8), H(87.5, 6)], n: 4, reglage: 'franc' }, [[87.5, 5], [87.5, 4]]);
  expect(v[0].x.lignes[0].vise).toBe(7);
  expect(v[1].x.lignes[1].vise).toBe(6);
  expect(sp(v[2].x.rate.phrase)).toMatch(/Pour finir aujourd’hui : 77,5 kg/);
  expect(v[2].x.lignes.slice(2).map((l) => [l.charge, l.vise])).toEqual([[87.5, 6], [87.5, 6]]);
  expect(v[2].x.demande.gris).toBeNull();
  // la même demande qu'au départ (6 reps), et plus léger proposé : le gris se tait aussi
  const w = jouer({ hist: [H(85, 8), H(85, 8)], n: 4 }, [[87.5, 5]]);
  expect(sp(w[1].x.rate.phrase)).toMatch(/Pour finir aujourd’hui : 85 kg/);
  expect([sp(w[0].x.demande.gris), w[1].x.demande.gris]).toEqual([expect.stringMatching(/Un cran de plus/), null]);
  v.concat(w).forEach((q) => expect(q.ecarts).toEqual([]));
});
