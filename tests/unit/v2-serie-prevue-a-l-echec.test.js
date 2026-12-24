/** @jest-environment node */
//
// 24/12/2026 (REP-5) — UNE SÉRIE PRÉVUE « À L'ÉCHEC » COMPTE DANS LA ROUTINE. Deux séries de travail et une à l'échec : la carte disait 2, la fiche 3, et le jour d'une
// reprise la fiche annonçait 1 série quand la séance en créait 2, dont celle à l'échec. Une lecture : `Modele.estTravailPrevu` ; et c'est elle qui part la première.
const fs = require('fs');
const path = require('path');
['modele', 'poids', 'profil', 'palier', 'periode', 'semaine', 'moteur', 'bilan', 'routines', 'seance', 'plan', 'equilibres'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = global.THMoteur, S = global.THSeance, P = global.THPlan, Mo = global.THModele, R = global.THRoutines, Se = global.THSemaine, E = global.THEquilibres;
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');

const RETOUR = '2026-12-01';
const jour = (n) => new Date(Date.parse(RETOUR + 'T17:00:00Z') + n * 864e5).toISOString();
const CAT = { x: { slug: 'x', nom: 'X', equipement: 'machine', charge: 'machine', mesure: 'charge_reps', prim: ['biceps'], sec: [], muscles_primaires: ['biceps'], muscles_secondaires: [], muscles_stabilisateurs: [] } };
// Un bloc de quatre semaines dont `RETOUR` tombe dans la quatrième, la décharge.
const BLOC = { id: 'b1', dossier: 'D', zone: 'mix', grosse_serie: false, debut: '2026-11-09', semaines: 4, decharge: true, statut: 'en_cours', exercices: ['x'], precedent: null };
const LETTRES = { t: 'travail', e: 'echec', r: 'recul', d: 'degressive', c: 'echauffement' };
const serie = (l) => ({ type_serie: LETTRES[l], reps: null });
const nombreDansLApp = (series) => {
  const src = APP.match(/ {2}function nombreDeSeriesDeTravail\(slug\)[\s\S]*?\n {2}}\n/)[0];
  return new Function('seance', 'Modele', src + 'return nombreDeSeriesDeTravail("x");')({ exercices: [{ exercise_slug: 'x', series }] }, Mo);
};
const historique = (fin) => [-fin - 14, -fin - 7, -fin].map((j, k) => ({ seance: { id: 'h' + k, debut: jour(j) },
  series: [0, 1, 2].map((i) => ({ id: 'h' + k + i, session_id: 'h' + k, rang: i, charge_kg: 50, reps: 8, rpe: null, ressenti: null, type_serie: 'travail', validee_a: jour(j), exercise_slug: 'x' })) }));

// La séance créée depuis une routine de lignes `lettres`, le jour `cas`, puis la coupe du coach.
function creer(lettres, cas, faites) {
  let n = 0;
  const id = () => 'q' + (++n), h = historique(cas === 'reprise' ? 100 : 7);
  let se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: id }), 'x', id, { series: lettres.length });
  se = Object.assign({}, se, { exercices: se.exercices.map((x) => Object.assign({}, x, { routine_exercise_id: 're-x',
    series: x.series.map((s, i) => Object.assign({}, s, { type_serie: LETTRES[lettres[i]] }, (faites || {})[i])) })) });
  const prudence = Object.assign(M.prudenceDeMontee({ debutant: false, objectif: 'muscle' }), cas === 'reprise' ? { douceDepuis: RETOUR } : {});
  const c = M.consigneDExercice(h, null, jour(0), { mesure: 'charge_reps', reglage: 'normal', equipement: 'machine', intention: 'progresser', zone: 'mix', debutant: false, plancherDesChutes: true,
    prudence, seancesSousConsigne: h.map((g) => g.seance.id) });
  const lignes = se.exercices[0].series;
  const escalier = { cartes: [], compteurs: [], noms: { x: 'X' }, marches: [], seriesRoutine: { x: nombreDansLApp(lignes) }, reculsRoutine: { x: lignes.filter(Mo.estRecul).length } };
  if (cas === 'seche') escalier.serieDeMoins = { active: true };
  const e = { seance: { id: 'S', debut: jour(0), edition: false, exercices: se.exercices, gestes: [] }, consignes: { x: c }, precedents: {}, catalogue: CAT, paris: [], suites: {},
    reglage: 'normal', objectif: 'muscle', debutant: false, prudence, escalier, phase: cas === 'seche' ? 'seche' : null,
    programme: cas === 'decharge' ? { blocs: [BLOC], lignes: [], familles: { x: 'x' } } : undefined };
  const plan = P.planDeSeance(e);
  const partent = {};
  P.lignesARetirer(plan).concat(P.lignesAEnlever(plan)).forEach((l) => { partent[l.iSerie] = true; });
  return { plan, k: plan.exercices[0].consigne, reste: lettres.split('').filter((l, i) => !partent[i]).join(''), i19: P.verifierPlan(plan, e).erreurs.filter((t) => /^I(1|19|25|32)\b/.test(t)) };
}

describe('une lecture : prévue ou faite', () => {
  test('DISCRIMINANT — « à l’échec » aux reps vides et non validée : prévue, pas faite ; à 0 rep ou validée : ni l’une ni l’autre ; à 8 reps : les deux', () => {
    const lu = (o) => { const s = Object.assign({ type_serie: 'echec', reps: null }, o); return [Mo.estTravailPrevu(s), Mo.estTravail(s)]; };
    expect([lu({}), lu({ reps: '' }), lu({ reps: 0 }), lu({ validee_a: jour(0) }), lu({ reps: 8 }), lu({ reps: 8, validee_a: jour(0) })])
      .toEqual([[true, false], [true, false], [false, false], [false, false], [true, true], [true, true]]);
    expect(['t', 'r', 'd', 'c'].map((l) => Mo.estTravailPrevu(serie(l)))).toEqual([true, false, false, false]);
  });
  test('la carte, la séance, le programme et la durée comptent la même routine : 2 séries de travail et 1 à l’échec font 3', () => {
    const exos = [{ id: 'l', exercise_slug: 'x', series: ['c', 't', 't', 'e', 'd'].map(serie) }];
    const s = { exercices: exos.map((x) => ({ exercise_slug: 'x', series: x.series })) };
    expect(R.apercu(exos, [CAT.x]).nbSeries).toBe(3);
    expect(S.compter(s, [CAT.x]).prevues).toBe(3);
    expect(E.prevuDeLaRoutine({ exercices: exos }, CAT)).toEqual([{ slug: 'x', n: 3 }]);
    expect(M.structureDeRoutine(exos, CAT)[0].tr).toBe(3);
    expect(nombreDansLApp(exos[0].series)).toBe(3);
  });
  test('ce qui est FAIT ne change pas : une série manquée n’est jamais comptée', () => {
    const faites = [{ type_serie: 'travail', reps: 8 }, { type_serie: 'echec', reps: 0 }, { type_serie: 'echec', reps: null }].map((x) => Object.assign({ exercise_slug: 'x', validee_a: jour(0) }, x));
    expect(Se.compteSeriesTravail(faites, [CAT.x])).toBe(1);
    expect(Se.compteSeriesPrevues(faites, [CAT.x])).toBe(1);
  });
});

describe('quand le coach retire des séries, celle à l’échec part la première', () => {
  const N = (lettres) => lettres.split('').filter((l) => 'ter'.indexOf(l) >= 0).length;
  test('DISCRIMINANT — le jour d’une reprise : « tte » garde les deux séries de travail, et la séance a autant de séries que la consigne en annonce', () => {
    const r = creer('tte', 'reprise');
    expect([r.k.retourSeries, r.reste]).toEqual([{ series: 2, routine: 3 }, 'tt']);
  });
  test.each(['reprise', 'decharge'])('%s : toutes les routines de 1 à 5 lignes, le compte annoncé est le compte servi ; une série à l’échec ne reste que si le reste ne suffit pas', (cas) => {
    let vus = 0;
    const jouer = (lettres) => {
      if (lettres.indexOf('t') >= 0) {
        const r = creer(lettres, cas), garde = M.seriesAllegees(N(lettres));
        const sansEchec = N(lettres.replace(/e/g, ''));
        expect({ lettres, n: N(r.reste), i19: r.i19 }).toEqual({ lettres, n: garde, i19: [] });
        expect({ lettres, echecs: (r.reste.match(/e/g) || []).length }).toEqual({ lettres, echecs: Math.max(0, garde - sansEchec) });
        vus++;
      }
      if (lettres.length < 5) ['t', 'r', 'e'].forEach((l) => jouer(lettres + l));
    };
    ['t', 'e'].forEach(jouer);
    expect(vus).toBeGreaterThan(150);
  });
  test('une série à l’échec déjà faite ne part jamais', () => {
    expect(creer('tte', 'reprise', { 2: { reps: 9, charge_kg: 40, validee_a: jour(0) } }).reste).toMatch(/e$/);
  });
  test('en sèche, « une série de moins » retire celle à l’échec', () => {
    const r = creer('ttte', 'seche');
    if (r.k.serieDeMoins) expect(r.reste).toBe('ttt');
    expect(r.k.serieDeMoins).toEqual({ routine: 4, series: 3 });
  });
});
