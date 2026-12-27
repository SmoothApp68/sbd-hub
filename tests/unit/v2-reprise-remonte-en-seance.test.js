/** @jest-environment node */
//
// 24/12/2026 (delta `2026-12-24-la-reprise-remonte-en-seance.md`) — LA REPRISE REMONTE DÈS SA PREMIÈRE SÉRIE. Avant : 80 kg × 8 très facile, et les trois séries restaient à 80 kg.
// La question d'effort suit la première série ; « 3 ou + » : la marche suivante ; 2 : un cran ; moins, ou sans réponse : la charge reste. Une marche au plus par séance.

process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
require('../../v2/js/bilan.js');
require('../../v2/js/generateur.js');
const M = require('../../v2/js/moteur.js');
const R = require('../../v2/js/reserve.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

const esp = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ');
const midi = (j) => new Date(j + 'T17:00:00Z').toISOString();
const plusJours = (j, n) => new Date(Date.parse(j + 'T17:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const RETOUR = '2026-12-01', OUI = '2026-11-30';
const groupe = (id, jour, series) => ({ seance: { id, debut: midi(jour) },
  series: series.map((s, j) => ({ id: id + '-' + j, session_id: id, rang: j, charge_kg: s[0], reps: s[1], rpe: null, ressenti: s[2] || null, type_serie: 'travail', validee_a: midi(jour), exercise_slug: 'x' })) });
const avant = (fin, kg, reps) => [14, 7, 0].map((d, i) => groupe('a' + i, plusJours(RETOUR, -fin - d), [1, 2, 3].map(() => [kg, reps, null])));
const options = (o) => Object.assign({ mesure: 'charge_reps', reglage: 'normal', equipement: 'machine', intention: 'progresser', zone: 'mix', debutant: false, plancherDesChutes: true,
  prudence: Object.assign(M.prudenceDeMontee({ debutant: false, objectif: 'muscle' }), { douceDepuis: OUI }) }, o || {});
const calcul = (h, jour, o) => M.consigneDExercice(h, null, midi(jour), Object.assign(options(o), { seancesSousConsigne: h.map((g) => g.seance.id) }));
const CAT = { x: { slug: 'x', nom: 'X', equipement: 'machine', charge: 'machine', mesure: 'charge_reps', prim: ['quadriceps'], sec: ['fessiers'], muscles_primaires: ['quadriceps'], muscles_secondaires: ['fessiers'], muscles_stabilisateurs: [] } };

// La séance de retour, jouée série par série : `faites` = [[kg, reps, réserve notée]…]. Rend l'exercice du plan, la phrase de la réaction, et prouve les invariants à chaque lecture.
function jouer(h, jour, faites, o) {
  const r = calcul(h, jour, o);
  let n = 0;
  let se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: () => 's' + (++n) }), 'x', () => 's' + (++n), { series: (o && o.series) || 3 });
  let vu = null;
  for (let i = 0; i <= faites.length; i++) {
    const e = { seance: { id: 'S', debut: midi(jour), edition: false, exercices: se.exercices }, consignes: { x: r }, precedents: { x: h[h.length - 1] }, catalogue: CAT, paris: [], suites: {},
      reglage: 'normal', objectif: 'muscle', debutant: false, prudence: options(o).prudence, reserve: (o && o.reserve) || { lancement: R.LANCEMENT_RESERVE, passes: {} } };
    const p = T.planDeSeance(e);
    expect([i, T.verifierPlan(p, e).erreurs, T.verifierPhrases(p)]).toEqual([i, [], []]);
    const x = p.exercices[0];
    vu = { x, charges: x.lignes.filter((l) => l.type !== 'echauffement').map((l) => (l.validee ? null : l.charge)), dit: esp(M.phraseReaction(x.reaction && x.reaction.message, r.consigne.zone)) };
    if (i === faites.length) break;
    se = S.modifierSerie(se, 0, i, { charge_kg: faites[i][0], reps: faites[i][1] });
    se = S.valider(se, 0, i, new Date(Date.parse(midi(jour)) + (i + 1) * 180000));
    if (faites[i][2]) se = S.definirEffort(se, 0, i, { ressenti: faites[i][2] });
  }
  return vu;
}
const HUIT = avant(56, 100, 8), CINQ = avant(35, 100, 8);   // −20 % puis −10 % ; −10 %

const vue = (h, faites, o) => { const v = jouer(h, RETOUR, faites, o); return [v.charges, v.dit]; };

describe('la première série de la reprise décide de la suite de la séance', () => {
  test('la question suit la première série, sous le motif de la reprise quand aucun autre ne la pose ; jamais deux fois', () => {
    expect([jouer(HUIT, RETOUR, [[80, 8]]).x.serieReserve, jouer(HUIT, RETOUR, [[80, 8], [80, 8]]).x.serieReserve]).toEqual([0, 0]);
    // Le calage de la question est fini (la première séance a plus de six semaines). `notees` : les réponses des séances d'avant.
    const motif = (notees) => jouer(HUIT, RETOUR, [[80, 8]], { reserve: { lancement: R.LANCEMENT_RESERVE, passes: { x: notees.map((n, i) => ({ jour: plusJours('2026-10-15', 5 * i + 5), effort: n ? { ressenti: 'reste_2' } : null })) } } }).x.questionReserve;
    expect([motif([1, 1, 1]), motif([1, 1, 1, 1])]).toContain('reprise');
    // Cinq séances de suite sans réponse : le silence de l'exercice vaut aussi pour la reprise.
    expect([motif([1, 0, 0, 0, 0, 0]), motif([1, 1, 0, 0, 0, 0, 0])]).not.toContain('reprise');
  });
  test('DISCRIMINANT — « 3 ou + » : la marche suivante de la table, pas la charge d’avant', () => {
    expect(vue(HUIT, [[80, 8, 'reste_3_plus']])).toEqual([[null, 90, 80], '80 kg × 8, il t’en restait 3 ou plus : je remonte ta série 2 à 90 kg, vise 6 à 8.']);
    expect(vue(CINQ, [[90, 8, 'reste_3_plus']])[0]).toEqual([null, 100, 90]);
  });
  test('DISCRIMINANT — 3 reps de plus que visé, sans réponse : la même marche (avant : 100 kg d’un coup)', () => {
    expect(vue(HUIT, [[80, 11]])).toEqual([[null, 90, 80], '80 kg × 11, 3 de plus que visé : je passe ta série 2 à 90 kg, vise 6 à 8.']);
  });
  test('2 en réserve : un cran du matériel ; 1, 0 ou rien de noté : la charge reste', () => {
    expect(vue(HUIT, [[80, 8, 'reste_2']])[0]).toEqual([null, 85, 80]);
    [['reste_1'], ['reste_0'], []].forEach((r) => expect(vue(HUIT, [[80, 8].concat(r)])[0].slice(2)).toEqual([80]));
    expect(vue(HUIT, [[80, 8, 'reste_1']])[0]).toEqual([null, 80, 80]);
  });
  test('des reps sous la visée ne montent pas, même notées « 3 ou + »', () => {
    expect(vue(HUIT, [[80, 6, 'reste_3_plus']])[0]).toEqual([null, 80, 80]);
  });
  test('tenue, la marche vaut pour la suite et rien ne monte plus ce jour-là ; pas tenue, retour à la charge de départ ; refusée, le coach se tait', () => {
    expect(vue(HUIT, [[80, 8, 'reste_3_plus'], [90, 8, 'reste_3_plus']])[0]).toEqual([null, null, 90]);
    expect(vue(HUIT, [[80, 8, 'reste_3_plus'], [90, 4]])).toEqual([[null, null, 80], '90 kg × 4 : pas encore. On revient à 80 kg.']);
    expect(vue(HUIT, [[80, 8, 'reste_3_plus'], [80, 8]])).toEqual([[null, null, 80], '']);
  });
  test('DISCRIMINANT — en Lourd aussi la marche tenue vaut pour la suite : la charge n’est pas neuve', () => {
    expect(vue(avant(56, 100, 4), [[80, 4, 'reste_3_plus'], [90, 4]], { zone: 'lourd' })[0]).toEqual([null, null, 90]);
  });
  test('après plus de douze semaines (moins de séries) et après plus d’un an, la première série décide aussi ; aucun invariant ne casse', () => {
    [[100, 80, 90], [400, 80, 90]].forEach(([fin, de, vers]) => {
      const v = jouer(avant(fin, 100, 8), RETOUR, [[de, 8, 'reste_3_plus']]);
      expect([fin, v.charges[1]]).toEqual([fin, vers]);
    });
  });
  test('TÉMOIN — un lest ne remonte pas dans la séance, et sa phrase ne le promet pas', () => {
    const k = calcul(avant(35, 20, 8), RETOUR, { equipement: 'lest', corps: 80 }).consigne;
    expect([k.etat, k.fondement.retrouve.suivante, M.enReprise(k)]).toEqual(['reprise_longue', undefined, false]);
    expect(esp(M.pourquoiConsigne(k, 'normal', midi(RETOUR)).etat)).toMatch(/Si tes reps passent, la charge remonte à la séance suivante/);
  });
});

describe('la séance d’après', () => {
  const apres = (series) => { const k = calcul(HUIT.concat([groupe('n0', RETOUR, series)]), '2026-12-04').consigne; return [k.etat, k.ligne.charge, k.ligne.vise, k.palier]; };
  test('DISCRIMINANT — montée à 90 kg dans la séance, dans la zone (7 reps demandées de 6 à 8) : la charge d’avant suit, l’épisode n’est pas pris pour un raté', () => {
    expect(apres([[80, 8, 'reste_3_plus'], [90, 7, null], [90, 7, null]])).toEqual(['reprise_courte', 100, 8, 100]);
  });
  test('DISCRIMINANT — la marche essayée et pas tenue : la même charge une séance, et le « Pourquoi » dit la série', () => {
    const series = [[80, 8, 'reste_3_plus'], [90, 4, null], [80, 8, null]];
    expect(apres(series)).toEqual(['reprise_longue', 80, 8, 100]);
    const k = calcul(HUIT.concat([groupe('n0', RETOUR, series)]), '2026-12-04').consigne;
    expect(esp(M.pourquoiConsigne(k, 'normal', midi('2026-12-04')).etat)).toMatch(/^Reprise : 90 kg × 4 à ta dernière séance, je garde 80 kg × 8\. Ta charge d’avant : 100 kg\./);
    const h = HUIT.concat([groupe('n0', RETOUR, series)]);
    expect(jouer(h, '2026-12-04', []).charges).toEqual([80, 80, 80]);
  });
  test('la réserve notée sur la première série compte : 1 en réserve garde la charge une séance', () => {
    expect(apres([[80, 8, 'reste_1'], [80, 8, null], [80, 8, null]])).toEqual(['reprise_longue', 80, 8, 100]);
  });
  test('montée jusqu’à la charge d’avant : l’épisode est fini, la progression ordinaire reprend', () => {
    const k = calcul(CINQ.concat([groupe('n0', RETOUR, [[90, 8, 'reste_3_plus'], [100, 8, null], [100, 8, null]])]), '2026-12-04').consigne;
    expect([k.palier, k.fondement.retrouve, k.fondement.monte.de]).toEqual([100, undefined, 100]);   // 27/12/2026 : la charge nouvelle, à toutes les séries
  });
});
