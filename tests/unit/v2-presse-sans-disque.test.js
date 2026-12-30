/** @jest-environment node */
//
// 25/12/2026 — LA PREMIÈRE SÉRIE SANS DISQUE (specs/deltas/2026-12-25-presse-sans-disque.md) : à la presse inclinée, le plateau vide pèse déjà lourd. Le débutant y commence à 0,
// et 0 y est une vraie charge : elle monte d'un cran, elle se dit « Sans disque », jamais « Poids du corps ». Le VRAI chemin : la consigne, le plan, la suite, la séance d'après.
process.env.TZ = 'Europe/Paris';
['modele', 'palier', 'profil', 'periode', 'generateur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
const Mo = require('../../v2/js/modele.js');
const F = require('../../v2/js/fiches-machines.js');

const PRESSE = 'presse_a_cuisses', ASSISE = 'presse_a_cuisses_horizontal';
const jour = (i) => new Date(Date.UTC(2026, 9, 1 + i * 4, 17)).toISOString();
const sain = (t) => (t === null || t === undefined ? t : String(t).replace(/[\u00a0\u202f]/g, ' '));
let k = 0; const id = () => 's' + (++k);

// Une séance `faites` = [[charge, reps, réserve], …] sur `n` lignes de 10 reps, après `passe`. Rend l'exercice du plan, son calage, les écarts aux invariants et la séance faite.
function jouer(slug, faites, n, passe, opt) {
  const rang = passe.length, debut = jour(rang);
  const o = Object.assign({ slug, mesure: 'charge_reps', equipement: 'machine', reglage: 'normal', intention: 'progresser', edition: false, objectif: 'muscle', debutant: true,
    anciennete: 'moins_1_an', seancesSousConsigne: passe.map((g) => g.seance.id) }, opt || {});
  let se = S.ajouterExercice(S.creer({ id: 'S' + rang, userId: 'u', idSerie: id }), slug, id, { series: n, reps_visees: 10 });
  faites.forEach(([c, r, e], i) => {
    se = S.modifierSerie(se, 0, i, { charge_kg: c, reps: r });
    if (e) se = S.definirEffort(se, 0, i, { rpe: null, ressenti: 'reste_' + e });
    se = S.valider(se, 0, i, new Date(Date.parse(debut) + (i + 1) * 4 * 60000));
  });
  const d = M.consigneDExercice(passe, {}, debut, o);
  // L'app note la recherche (`calage_question`) quand le plan cherche la charge, et seulement là : une séance ordinaire notée ainsi se relirait comme une recherche.
  const cherche = !!d.consigne && d.consigne.raison === 'premiere_fois';
  if (faites.length && cherche) se = S.noterGeste(se, { geste: 'calage_question', slug, vise: 10 });
  const e = { seance: { id: 'S' + rang, debut, edition: false, exercices: se.exercices, gestes: se.gestes }, consignes: { [slug]: d }, reglage: 'normal', paris: [], objectif: 'muscle',
    suites: {}, debutant: o.debutant, catalogue: { [slug]: { nom: 'Presse', equipement: 'machine', polyarticulaire: true, muscles_primaires: ['quadriceps'] } } };
  const plan = T.planDeSeance(e), x = plan.exercices[0];
  const groupe = { seance: { id: 'S' + rang, debut, gestes: se.gestes }, series: se.exercices[0].series.filter((q) => q.validee_a)
    .map((q, j) => Object.assign({ session_id: 'S' + rang, exercise_slug: slug }, q, { rang: j + 1 })) };
  return { x, d, groupe, erreurs: T.verifierPlan(plan, e).erreurs, gris: x.lignes.map((l) => (l.prerempli ? l.prerempli.charge_kg : undefined)) };
}
// Des séances entières, l'une après l'autre ; rend la séance d'après, avant sa première série.
function apres(slug, seances, opt) {
  let passe = [];
  seances.forEach((f) => { passe = [jouer(slug, f, f.length, passe, opt).groupe].concat(passe); });
  return jouer(slug, [], 3, passe, opt);
}
const VIDE = [[0, 10, '2'], [0, 10, '2'], [0, 9, '1']], ONZE = [[0, 11, '2'], [0, 11, '2'], [0, 11, '2']], DOUZE = [[0, 12, '2'], [0, 12, '2'], [0, 12, '2']];

describe('la première séance', () => {
  test('⚠️ la presse inclinée d’un débutant commence à 0, et le dit « Sans disque »', () => {
    const r = jouer(PRESSE, [], 3, []);
    expect(r.gris[0]).toBe(0);
    expect(sain(r.x.calage.libelles.titre)).toBe('Essai 1 : Sans disque × 10');
    expect(r.erreurs).toEqual([]);
  });
  test('la presse assise (à pile) demande une charge facile (27/12/2026) ; un pratiquant qui n’est pas débutant : jamais « Sans disque »', () => {
    expect(jouer(ASSISE, [], 3, []).x.calage.demandeFacile).toBe(true);
    expect(jouer(PRESSE, [], 3, []).x.calage.demandeFacile).toBe(false);
    expect(jouer(PRESSE, [], 3, [], { debutant: false, anciennete: '1_3_ans' }).gris[0]).not.toBe(0);
  });
  test('trop facile : les disques arrivent ; trop dur à vide : elle reste à vide, rien n’est inventé de plus léger', () => {
    const facile = jouer(PRESSE, [[0, 10, '10_plus']], 3, []);
    expect(facile.gris[1]).toBe(10);
    expect(sain(facile.x.calage.libelles.pourquoi)).toBe('Sans disque × 10, 10 ou + en réserve : je monte de 10 kg.');
    const dur = jouer(PRESSE, [[0, 5, '0']], 3, []);
    expect(dur.gris[1]).toBe(0);
  });
});

describe('les séances d’après', () => {
  test('⚠️ une charge de travail à 0 se pré-remplit à 0 et monte d’un cran, elle ne reste pas aux reps du poids du corps', () => {
    const r = apres(PRESSE, [VIDE, ONZE]);
    expect(r.gris).toEqual([0, 0, 0]);
    const t = apres(PRESSE, [VIDE, ONZE, DOUZE, DOUZE]);
    expect(t.d.consigne.haut).toMatchObject({ charge: 5 });
    expect(t.gris).toEqual([0, 0, 5]);
    expect(JSON.stringify([t.d.libelles, t.x])).not.toMatch(/oids du corps/);
    expect(t.erreurs).toEqual([]);
  });
  test('⚠️ une vie à vide se lit comme la même vie à 60 kg sur une autre machine : mêmes états, un cran en face d’un cran', () => {
    const s3 = (c, r, e) => [[c, r, e], [c, r, e], [c, r, e]];
    [[12, '2'], [12, '10_plus'], [9, '1'], [5, '0'], [3, '0']].forEach(([r, e]) => {
      const vide = apres(PRESSE, [s3(0, r, e), s3(0, r, e)]).d.consigne, plein = apres(ASSISE, [s3(60, r, e), s3(60, r, e)]).d.consigne;
      expect([r, e, vide.etat, vide.raison, vide.niveau, vide.palier, !!vide.haut]).toEqual([r, e, plein.etat, plein.raison, plein.niveau, plein.palier === 60 ? 0 : plein.palier, !!plein.haut]);
    });
  });
  test('⚠️ trop facile à vide : la recherche repart de « sans disque », avec des disques ; revenir à vide après des disques s’entend', () => {
    const r = apres(PRESSE, [[[0, 12, '10_plus'], [0, 12, '10_plus'], [0, 12, '10_plus']]]);
    expect(r.gris[0]).toBeGreaterThan(0);
    expect(sain(r.x.calage.libelles.pourquoi)).toMatch(/^Sans disque la dernière fois/);
    const baisse = apres(PRESSE, [[[10, 9, '1'], [10, 9, '1'], [10, 8, '1']], VIDE, VIDE]);
    expect(baisse.d.consigne.palier).toBe(0);
  });
  test('⚠️ 0 rep à vide : rien de plus léger n’existe, le coach ne redemande pas la charge qui vient d’échouer', () => {
    const r = apres(PRESSE, [[[0, 0, null], [0, 0, null], [0, 0, null]]]);
    expect(r.gris).toEqual([null, null, null]);
    expect(r.erreurs).toEqual([]);
  });
  test('⚠️ rien sous le plateau vide : jamais une charge négative, qui se lirait « Aide 5 kg »', () => {
    const vies = [[[[0, 16, '2'], [0, 16, '2']], [[0, 2, '2'], [0, 2, '2']]], [[[0, 1, '0'], [0, 1, '0']], [[0, 0, null], [0, 2, '0']]], [[[5, 3, '0'], [5, 2, '0'], [5, 1, '0']]]];
    vies.forEach((v) => [{}, { debutant: false, anciennete: 'plus_3_ans', objectif: 'force' }].forEach((o) => {
      const r = apres(PRESSE, v, o);
      expect(sain(JSON.stringify([r.d.libelles, r.x.pourquoi]))).not.toMatch(/Aide \d|oids du corps/);
      expect(r.x.lignes.concat(r.d.consigne.ligne || []).filter((l) => l.charge < 0)).toEqual([]);
    }));
  });
  test('⚠️ la feuille « Pourquoi », récrite après une série du jour, garde les mots de la presse', () => {
    const o = { debutant: false, anciennete: 'plus_3_ans' }, passe = [jouer(PRESSE, [[0, 2, '2'], [0, 8, '2']], 2, [], o).groupe];
    const r = jouer(PRESSE, [[0, 3, '0']], 3, passe, o);
    expect(sain(JSON.stringify(r.x.pourquoi))).toMatch(/faite : Sans disque × 3/);
    expect(sain(JSON.stringify(r.x))).not.toMatch(/oids du corps/);
  });
  test('⚠️ ailleurs, une ligne à 0 sous une charge de travail plus lourde reste muette (la traction lestée)', () => {
    const k = { etat: 'progression', zone: 'mix', palier: 2.5, niveau: 7, n: 3, ligne: { charge: 0, vise: 6 }, haut: null, fondement: {} };
    const faites = [{ charge_kg: 0, reps: 12, ressenti: 'reste_10_plus' }];
    expect(M.reactionPour(k, faites, { cran: 2.5 }).message).toBeNull();
  });
  test('⚠️ un échauffement à vide noté en séries de travail ne devient pas la charge : le pratiquant avancé garde la sienne', () => {
    const avance = { debutant: false, anciennete: '3_a_5_ans' };
    [[[0, 15, null], [0, 15, null], [100, 7, '2']], [[0, 15, null], [0, 12, null], [60, 10, null], [100, 7, '2']], [[100, 7, '2'], [50, 10, null], [0, 15, null], [0, 15, null]]].forEach((s) => {
      const r = apres(PRESSE, [[[100, 7, '2'], [100, 7, '2']], s, s], avance);
      expect([r.d.consigne.palier, r.d.consigne.ligne.charge, r.gris[0]]).toEqual([100, 100, 100]);
      expect(sain(JSON.stringify([r.x.entete, r.x.donc]))).not.toMatch(/Sans disque/);
      expect(r.erreurs).toEqual([]);
    });
  });
  test('⚠️ la frontière : le plateau vide compte à côté d’un petit disque, plus à côté d’un gros', () => {
    const P = require('../../v2/js/palier.js');
    const palier = (kg) => P.analyser([0, 0, kg].map((c, i) => ({ charge_kg: c, reps: 10, rang: i + 1, type: 'normale' })), null, { mesure: 'charge_reps', charge: 'poids', zeroCompte: true }).palier;
    expect([5, 15, 20, 100].map(palier)).toEqual([0, 0, 20, 100]);
  });
  test('⚠️ 0 rep à vide partout, puis 0 × 5 : rien n’est plus léger que le plateau vide, la garde l’admet', () => {
    const passe = [jouer(PRESSE, [[0, 0, null], [0, 0, null], [0, 0, null]], 3, []).groupe];
    const r = jouer(PRESSE, [[0, 5, '1']], 3, passe);
    expect(r.gris[1]).toBe(0);
    expect(r.erreurs).toEqual([]);
  });
  test('après des disques, la charge trouvée se garde', () => {
    expect(apres(PRESSE, [VIDE, [[0, 12, '2'], [0, 12, '2'], [5, 10, '2']], [[5, 10, '2'], [5, 10, '2'], [5, 10, '2']]]).d.consigne.ligne.charge).toBe(5);
  });
  test('⚠️ le vrai poids du corps ne change pas : un autre exercice à 0 n’a ni cran, ni charge', () => {
    const r = apres('hyperextension', [VIDE, ONZE, DOUZE, DOUZE]);
    expect(r.d.consigne.haut).toBeNull();
    expect(r.gris).toEqual([null, null, null]);
  });
});

describe('ce que l’app écrit', () => {
  test('⚠️ le journal, la colonne « préc. », la médaille : « sans disque » à la presse inclinée, « poids du corps » ailleurs', () => {
    expect(sain(Mo.formatMesure({ charge_kg: 0, reps: 10, exercise_slug: PRESSE }))).toBe('sans disque × 10');
    expect(sain(Mo.formatMesure({ charge_kg: 0, reps: 10 }, PRESSE))).toBe('sans disque × 10');
    expect(sain(Mo.formatMesure({ charge_kg: 0, reps: 10, exercise_slug: 'dips' }))).toBe('poids du corps × 10');
    expect(Mo.formatPrecedent({ charge_kg: 0, reps: 10 }, 'charge_reps', null, PRESSE)).toBe('0×10');
    expect(Mo.formatPrecedent({ charge_kg: 0, reps: 10 }, 'charge_reps', null, 'dips')).toBe('PDC×10');
    const Palier = require('../../v2/js/palier.js'), exos = [{ slug: PRESSE, mesure: 'charge_reps' }];
    const meilleure = Mo.meilleureSerieDe(PRESSE, [{ exercise_slug: PRESSE, session_id: 'a', rang: 1, type: 'normale', charge_kg: 0, reps: 10 }], exos, Palier, {});
    expect(sain(Mo.texteMeilleure(meilleure))).toBe('sans disque × 10');
    const rec = [{ type: 'reps_a_charge', charge: 0, valeur: 12, ancien: 10, ancien_le: '2026-10-01' }];
    const dit = (slug) => sain(Mo.avecNoms(Mo.nomsDuZero(slug), () => Mo.phraseDeRecord(rec, 'Presse', '2026-10-05', null)));
    expect(dit(PRESSE)).toMatch(/^Record sans disque : 12 reps\./);
    expect(dit('dips')).toMatch(/^Record au poids du corps : 12 reps\./);
  });
  test('⚠️ la fiche et le coach disent la même chose, pour chaque machine', () => {
    Object.keys(F.FICHES).forEach((slug) => {
      const charge = F.etapesDe(slug, false, false).filter((q) => q.cle === 'charge')[0];
      expect([slug, /Aucun disque/.test(JSON.stringify(charge))]).toEqual([slug, Mo.plateauDejaLourd(slug)]);
    });
  });
});
