/** @jest-environment node */
//
// 31/12/2026 — UNE CHARGE RATÉE NE REVIENT PAS QUAND ON CONTINUE PLUS LÉGER, ET « ME POUSSER » NE MONTE PLUS MOINS VITE QUE « NORMAL »
// (specs/deltas/2026-12-31-me-pousser-monte-et-la-charge-ratee-ne-revient-pas.md). Séances SYNTHÉTIQUES.
process.env.TZ = 'Europe/Paris';
['modele', 'tours', 'semaine', 'palier', 'profil', 'periode', 'generateur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

const sp = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');
const jour = (i) => new Date(Date.UTC(2026, 9, 1 + i * 5, 17)).toISOString();
const passe = (kg, reps, n) => Array.from({ length: n || 3 }, (_, i) => ({ seance: { id: 'H' + i, debut: jour(i) },
  series: reps.map((r, j) => ({ id: i + '-' + j, session_id: 'H' + i, exercise_slug: 'x', rang: j + 1, type_serie: 'travail', charge_kg: kg, reps: r, rpe: null, ressenti: 'reste_1', validee_a: jour(i) })) }));

// `faites` : [charge, reps, effort] ; la consigne et son contexte viennent du moteur, comme dans l'app.
// Comme dans l'app, le pari se prend AVANT de valider, sur la ligne que l'écran montre ; ensuite cette ligne ne bouge plus.
function jouer(faites, o) {
  const c = Object.assign({ kg: 115, reps: [4, 4, 4], zone: 'lourd', reglage: 'normal', n: 4, equipement: 'barre', pas: 2.5 }, o);
  let k = 0;
  const id = () => 's' + (++k);
  let se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: id }), 'x', id, { series: c.n });
  if (c.superset) se.exercices[0].groupe_superset = 1;
  const hist = passe(c.kg, c.reps), slug = { mesure: 'charge_reps', equipement: c.equipement }, paris = [];
  const consigne = M.consigneDExercice(hist, undefined, jour(3), Object.assign({ slug: 'x', reglage: c.reglage, intention: 'progresser', edition: false, objectif: 'muscle', debutant: !!c.debutant,
    protegee: !!c.protegee, anciennete: '1_3_ans', correction: c.zone, seancesSousConsigne: hist.map((h) => h.seance.id) }, slug));
  const entrees = () => ({ seance: { id: 'S', debut: jour(3), edition: false, exercices: se.exercices, gestes: c.gestes || [] }, consignes: { x: consigne }, reglage: c.reglage, objectif: 'muscle', debutant: !!c.debutant,
    protegee: !!c.protegee, paris: paris.slice(), suites: {}, precedents: {}, reculs: {}, catalogue: { x: Object.assign({ nom: 'Exercice', pas: c.pas, muscles_primaires: ['pectoraux'], muscles_secondaires: [], muscles_stabilisateurs: [] }, slug) } });
  let i = 0;   // l'exercice que le coach suit
  const montrees = [], lue = (l) => [l.charge, l.vise];
  faites.forEach(([kg, reps, effort], j) => {
    const vue = T.planDeSeance(entrees()).exercices[i], q = (vue.paris || [])[j];
    montrees.push(lue(vue.lignes[j]));
    se = S.valider(S.modifierSerie(se, i, j, { charge_kg: kg, reps }), i, j, new Date(Date.parse(jour(3)) + j * 24e4));
    if (effort) se.exercices[i].series[j].ressenti = effort;
    if (q) paris.push(Object.assign({}, q, { id: 'p' + j, set_observe: se.exercices[i].series[j].id }));
    // `doublon` : le même exercice, ajouté puis remonté AU-DESSUS de celui qui porte déjà ses paris.
    if (c.doublon && j === 0) { se = S.deplacerVers(S.ajouterExercice(se, 'x', id, { series: 2 }), [1], 0); i = 1; expect(S.occurrenceCoachee(se, 'x', paris)).toBe(1); }
  });
  const e = entrees(), avant = JSON.stringify(e.seance);
  const p = T.planDeSeance(e), x = p.exercices[i];
  expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  expect(x.lignes.slice(0, faites.length).map(lue)).toEqual(montrees);   // une ligne faite reste celle que l'écran montrait
  expect(JSON.stringify(e.seance)).toBe(avant);   // rien n'est écrit dans la séance : l'allègement se relit
  return { x, reste: x.lignes.filter((l) => !l.validee).map((l) => l.charge), message: x.message ? sp(x.message.phrase) : null };
}
const annonce = (faites, o) => jouer(faites, o).x.rate.charge.kg;
const Z = 'reste_0';
const cause = (c, reps) => [{ geste: 'rate_cause', slug: 'x', rang: 0, serie: 's1', cause: c, reps }];

describe('après un raté, une série plus légère fait baisser la suite', () => {
  const X = annonce([[115, 1, Z]]);
  test('le coach dit une charge plus légère sous le raté', () => { expect(X).toBeLessThan(115); });
  test.each([['normal'], ['prudent'], ['franc']])('⚠️ DISCRIMINANT — %s : bien plus léger (60 × 15), la suite est à la charge dite, pas à la charge ratée', (reglage) => {
    const dite = annonce([[115, 1, Z]], { reglage });
    const r = jouer([[115, 1, Z], [60, 15]], { reglage });
    expect(r.reste).toEqual([dite, dite]);
    expect(r.message).toMatch(new RegExp('^60 kg × 15, plus léger que prévu\\. La suite passe à ' + String(dite).replace('.', ',') + ' kg'));
  });
  test('⚠️ DISCRIMINANT — la charge dite, tapée à la main : la suite y reste, comme après « Prendre »', () => {
    const main = jouer([[115, 1, Z], [X, 4]]), bouton = jouer([[115, 1, Z], [X, 4]], { gestes: [{ geste: 'rate_prise', slug: 'x', rang: 0, serie: 's1', bouton: 'prendre', kg: X }] });
    expect(main.reste).toEqual([X, X]);
    expect(bouton.reste).toEqual([X, X]);
    expect(main.message).toBe('102,5 kg × 4, plus léger que prévu. La suite passe à 102,5 kg × 5.');   // jamais « tape 102,5 kg si tu restes à 102,5 kg »
    // Ratée elle aussi : la ligne montrait encore 115, le coach redemande X une fois, puis baisse (limite dite dans le delta).
    expect(jouer([[115, 1, Z], [X, 1, Z]]).reste).toEqual([X, X]);
    expect(annonce([[115, 1, Z], [X, 1, Z], [X, 1, Z]])).toBeLessThan(X);
  });
  test('⚠️ DISCRIMINANT — plus lourd que la charge dite et tenu dans la zone : la suite reste là ; pas tenu : la charge dite', () => {
    expect(X).toBeLessThan(110);
    expect(jouer([[115, 1, Z], [110, 4]]).reste).toEqual([110, 110]);
    expect(jouer([[115, 1, Z], [110, 2, Z]]).reste).toEqual([X, X]);
    expect(jouer([[115, 1, Z], [60, 15], [110, 4]]).reste).toEqual([110]);
  });
  test('⚠️ DISCRIMINANT — deux ratés de suite, puis plus léger : la dernière charge dite compte, et la 2e série garde sa ligne', () => {
    const o = { kg: 45, reps: [10, 10, 10], zone: 'hypertrophie', equipement: 'machine', pas: 5, n: 5 };
    expect([annonce([[45, 2, Z]], o), annonce([[45, 2, Z], [45, 5, Z]], o)]).toEqual([35, 40]);
    expect(jouer([[45, 2, Z], [45, 5, Z], [35, 6]], o).reste).toEqual([40, 40]);
  });
  test('⚠️ DISCRIMINANT — tenu plus lourd que la charge dite après coup : la suite y passe, la ligne faite garde la sienne', () => {
    const o = { kg: 24, reps: [8, 8, 8], zone: 'mix', equipement: 'haltere', pas: 2, n: 5 };
    const r = jouer([[24, 3, Z], [24, 2, Z], [14, 1, Z], [22, 11]], o);
    expect(r.x.lignes[3].charge).toBe(20);
    expect(r.reste).toEqual([22]);
  });
  test('la question « Qu’est-ce qui t’a arrêté ? » restée sans réponse : alléger répond « plus de force »', () => {
    expect(jouer([[115, 1]]).x.rate.boutons.map((b) => b.cle)).toContain('force');
    expect(jouer([[115, 1], [60, 15]]).reste).toEqual([X, X]);
  });
  test.each([['coupe'], ['recup']])('« %s » : le coach garde la charge, la suite aussi', (c) => {
    expect(jouer([[115, 1], [60, 15]], { gestes: cause(c, 1) }).reste).toEqual([115, 115]);
  });
  test('⚠️ DISCRIMINANT — le même exercice remonté au-dessus : la lecture suit celui que le coach suit', () => {
    expect(jouer([[115, 1, Z], [60, 15]], { doublon: true }).reste).toEqual([X, X]);
  });
  test('0 rep : pareil quand le coach propose plus léger', () => {
    const zero = annonce([[115, 0]]);
    expect(jouer([[115, 0], [60, 15]]).reste).toEqual([zero, zero]);
  });
  test('débutant, 65 ans et plus, superset, Hypertrophie : la même lecture', () => {
    [{ debutant: true }, { protegee: true }, { superset: true }, { zone: 'hypertrophie', kg: 80, reps: [10, 10, 10] }].forEach((o) => {
      const kg = o.kg || 115, r = jouer([[kg, 1, Z], [40, 20]], o);
      r.reste.forEach((c) => expect([o, c < kg]).toEqual([o, true]));
    });
  });
});

describe('ce qui ne change pas', () => {
  test('sans raté, ou raté sans charge plus légère dite : la suite garde sa charge', () => {
    const P = jouer([]).x.lignes[0].charge;
    [[[P, 4], [60, 15]], [[60, 15]]].forEach((f) => { expect(jouer(f).reste.every((c) => c === P)).toBe(true); });
  });
  test('rien de plus léger fait : la charge ratée reste demandée, la baisse n’est que proposée', () => {
    expect(jouer([[115, 1, Z]]).reste).toEqual([115, 115, 115]);
  });
  test('la charge ratée refaite et tenue : elle revient', () => {
    expect(jouer([[115, 1, Z], [60, 15], [115, 4]]).reste).toEqual([115]);
  });
  test('le raté corrigé ensuite (115 × 1 était une faute de frappe pour 115 × 4) : plus rien ne baisse', () => {
    expect(jouer([[115, 4], [60, 15]]).reste.every((c) => c >= 115)).toBe(true);
  });
});

// ── « ME POUSSER » ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('« Me pousser » ne demande jamais moins que « Normal » pour la même séance', () => {
  const Zs = { lourd: [3, 5], mix: [6, 8], hypertrophie: [9, 12], series_longues: [13, 20] };
  const demande = (zone, base, reps, effort, reglage) => {
    const g = passe(85, [base, base, base], 2).concat([{ seance: { id: 'D', debut: jour(2) }, series: reps.map((r, j) => ({ id: 'd' + j, session_id: 'D', exercise_slug: 'x', rang: j + 1, type_serie: 'travail',
      charge_kg: 85, reps: r, rpe: null, ressenti: effort === 'toutes_a_fond' ? Z : j === reps.length - 1 ? effort : null, validee_a: jour(2) })) }]);
    g.forEach((h) => h.series.forEach((s) => { if (h.seance.id !== 'D') s.ressenti = null; }));
    return M.consigneDExercice(g, undefined, jour(3), { slug: 'x', mesure: 'charge_reps', equipement: 'barre', reglage, intention: 'progresser', edition: false, objectif: 'muscle', correction: zone }).consigne;
  };
  const plusLourd = (k) => { const l = M.ligneQuiEssaie(k) || k.ligne; return l.charge; };
  test('⚠️ DISCRIMINANT — le cas vu : 85 kg × 13, 12, 11 → 87,5 kg, comme en Normal', () => {
    ['normal', 'franc'].forEach((r) => expect([r, plusLourd(demande('hypertrophie', 12, [13, 12, 11], null, r))]).toEqual([r, 87.5]));
  });
  test('⚠️ DISCRIMINANT — la grille : 0 séance où « Me pousser » demande moins lourd', () => {
    const ecarts = [];
    let jouees = 0;
    Object.keys(Zs).forEach((zone) => {
      const [bas, haut] = Zs[zone];
      [bas, haut].forEach((base) => [null, 'reste_0', 'reste_2', 'toutes_a_fond'].forEach((effort) => {
        for (let a = haut - 1; a <= haut + 3; a++) for (let b = a - 2; b <= a; b++) for (let c = Math.max(1, b - 3); c <= b; c++) {
          jouees++;
          const n = plusLourd(demande(zone, base, [a, b, c], effort, 'normal')), f = plusLourd(demande(zone, base, [a, b, c], effort, 'franc'));
          if (f < n) ecarts.push([zone, base, a, b, c, effort, n, f].join(' '));
        }
      }));
    });
    expect(jouees).toBeGreaterThan(1000);
    expect(ecarts).toEqual([]);
  });
  test('⚠️ DISCRIMINANT — trois séries à fond, 8, 7, 7 en Lourd : un cran dans les deux rythmes, la charge vient avec l’état', () => {
    ['normal', 'franc'].forEach((r) => expect([r, plusLourd(demande('lourd', 3, [8, 7, 7], 'toutes_a_fond', r))]).toEqual([r, 87.5]));
  });
  test('une vraie chute retient encore la charge, quel que soit le rythme', () => {
    ['normal', 'franc'].forEach((r) => expect([r, plusLourd(demande('hypertrophie', 12, [12, 12, 6], null, r))]).toEqual([r, 85]));
  });
});
