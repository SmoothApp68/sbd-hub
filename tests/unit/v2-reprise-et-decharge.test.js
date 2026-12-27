/** @jest-environment node */
//
// 23/12/2026 (delta `2026-12-23-reprise-des-quatre-semaines.md`, « Une seule baisse à la fois ») — LA REPRISE ET LA SEMAINE ALLÉGÉE.
// 1. Une reprise qui n'a pas fini de remonter (la dose de la table, le repli d'une longue coupure, la reprise en douceur qui dure) est LA baisse de la semaine : la décharge
//    n'y retire que des séries. Avant : 100 kg d'avant la coupure, 90 kg à la reprise, puis 80 kg en décharge (la dose, puis 10 %).
// 2. Une séance de retour faite en décharge ne vote pas (165) : elle ne referme donc pas la reprise. Avant : la dose disparaissait après elle, et la séance suivante revenait
//    d'un coup à la charge d'avant (80 kg puis 100 kg).

process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
require('../../v2/js/bilan.js');
require('../../v2/js/generateur.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

const esp = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ');
const midi = (j) => new Date(j + 'T17:00:00Z').toISOString();
const plusJours = (j, n) => new Date(Date.parse(j + 'T17:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const RETOUR = '2026-12-01', OUI = '2026-11-30';
const groupe = (id, jour, series) => ({ seance: { id, debut: midi(jour) },
  series: series.map((s, j) => ({ id: id + '-' + j, session_id: id, rang: j, charge_kg: s[0], reps: s[1], rpe: null, ressenti: s[2] || null, type_serie: 'travail', validee_a: midi(jour), exercise_slug: 'x' })) });
const trois = (kg, reps, reste) => [[kg, reps, reste], [kg, reps, reste], [kg, reps, reste]];
// Un exercice à 100 kg × 8, trois séances à 7 jours, la dernière `fin` jours avant le retour du 01/12/2026 ; « Oui » la veille (`oui: false` : pas de réponse).
const avant = (fin) => [14, 7, 0].map((d, i) => groupe('a' + i, plusJours(RETOUR, -fin - d), trois(100, 8, null)));
const options = (o) => Object.assign({ mesure: 'charge_reps', reglage: 'normal', equipement: 'barre', intention: 'progresser', zone: 'mix', debutant: false, plancherDesChutes: true,
  prudence: Object.assign(M.prudenceDeMontee({ debutant: false, objectif: 'muscle' }), o && o.oui === false ? {} : { douceDepuis: OUI }),
  periodesAllegees: (o && o.decharge) || [] });
const consigne = (h, jour, o) => M.consigneDExercice(h, null, midi(jour), Object.assign(options(o), { seancesSousConsigne: h.map((g) => g.seance.id) })).consigne;
const enDecharge = (o, jour) => ((o && o.decharge) || []).some((p) => p.debut <= jour && jour <= p.fin);
const allegee = (k, barre) => M.consigneAllegee(k, 3, true, { semaine: 4, semaines: 4 }, barre !== false, 2.5);
// `n` séances, une tous les 3 jours : chacune fait ce que l'écran demande (en décharge : la consigne allégée, 2 séries). Rend, par séance, `[D ou -, état, charge de la consigne, charge faite, reps]`.
function suite(fin, n, o) {
  let h = avant(fin), jour = RETOUR;
  const sortie = [];
  for (let i = 0; i < n; i++) {
    const k = consigne(h, jour, o), d = enDecharge(o, jour), faite = d ? allegee(k) : k;
    sortie.push([d ? 'D' : '-', k.etat, k.ligne.charge, faite.ligne.charge, faite.ligne.vise]);
    h = h.concat([groupe('n' + i, jour, trois(faite.ligne.charge, faite.ligne.vise, (o && o.reste) || null).slice(0, d ? 2 : 3))]);
    jour = plusJours(jour, 3);
  }
  return sortie;
}
const PREMIERE = [{ debut: '2026-12-01', fin: '2026-12-03' }];   // la décharge couvre la séance de retour seule
const SEMAINE = [{ debut: '2026-12-01', fin: '2026-12-07' }];    // elle couvre les trois premières séances
const APRES = [{ debut: '2026-12-04', fin: '2026-12-10' }];      // elle tombe après la séance de retour

describe('une seule baisse à la fois (`Moteur.consigneAllegee`)', () => {
  const dose = consigne(avant(35), RETOUR);
  test('la consigne de départ : 100 kg d’avant, 90 kg à la reprise', () => {
    expect([dose.etat, dose.palier, dose.ligne.charge, dose.ligne.vise]).toEqual(['reprise_longue', 100, 90, 8]);
  });
  test('DISCRIMINANT — à la barre, la décharge garde 90 kg × 8 : jamais 80 kg (la dose, puis 10 %) ; seules les séries baissent', () => {
    const a = allegee(dose, true);
    expect(a.ligne).toMatchObject({ charge: 90, vise: 8 });
    expect([a.n, a.couvre, a.allegee.series, a.allegee.routine]).toEqual([2, 2, 2, 3]);
    expect(a.allegee.avant).toEqual({ charge: 90, vise: 8 });
  });
  test('DISCRIMINANT — hors barre, la décharge ne retire pas 2 reps non plus : 90 kg × 8', () => {
    expect(allegee(dose, false).ligne).toMatchObject({ charge: 90, vise: 8 });
  });
  test('TÉMOIN — la dernière marche (la charge d’avant, sans rep de plus) n’est pas une baisse : la décharge s’y applique entière', () => {
    let h = avant(35);
    h = h.concat([groupe('n0', RETOUR, trois(90, 8, null))]);
    const retour = consigne(h, '2026-12-04');
    expect([retour.etat, retour.ligne.charge]).toEqual(['reprise_courte', 100]);
    expect(allegee(retour, true).ligne).toEqual({ charge: 90, vise: 8 });
    expect(allegee(retour, false).ligne).toEqual({ charge: 100, vise: 6 });
  });
  test('TÉMOIN — hors reprise, la règle du 14/12 ne change pas : la barre baisse de 10 %, le reste perd 2 reps', () => {
    const k = { etat: 'progression', zone: 'mix', palier: 100, n: 3, ligne: { charge: 100, vise: 8 }, fondement: {} };
    expect(allegee(k, true).ligne).toEqual({ charge: 90, vise: 8 });
    expect(allegee(k, false).ligne).toEqual({ charge: 100, vise: 6 });
  });
  test('la reprise en douceur qui dure (plus d’un an, un cran par séance) : la décharge garde la dernière charge tenue et les reps, jamais 10 % de moins', () => {
    let h = avant(400);
    h = h.concat([groupe('n0', RETOUR, trois(80, 8, 'reste_2'))]);
    const k = consigne(h, '2026-12-04');
    expect([k.etat, k.palier, k.ligne.charge, k.fondement.repriseDouce]).toEqual(['progression', 80, 82.5, true]);
    expect(allegee(k, true).ligne).toEqual({ charge: 80, vise: 8 });
    expect(allegee(k, false).ligne).toEqual({ charge: 80, vise: 8 });
  });
  test('le « Pourquoi » dit pourquoi la charge n’est pas celle d’avant, sans pourcentage ni durée ; rien de plus quand la décharge baisse une cible', () => {
    const dit = esp(M.pourquoiConsigne(allegee(dose, true), 'normal', midi(RETOUR)).etat);
    expect(dit).toBe('Décharge, semaine 4 sur 4 : moins de séries. 2 séries au lieu de 3. Ta charge est déjà plus légère pour ta reprise : je ne la baisse pas une deuxième fois.');
    expect(dit).not.toMatch(/%|jours|mois|absen|coupure/i);
    const k = { etat: 'progression', zone: 'mix', palier: 100, n: 3, ligne: { charge: 100, vise: 8 }, fondement: {} };
    expect(esp(M.pourquoiConsigne(allegee(k, true), 'normal', midi(RETOUR)).etat)).toBe('Décharge, semaine 4 sur 4 : moins de séries, avec de la marge. 2 séries au lieu de 3. 90 kg × 8 au lieu de 100 kg × 8.');
  });
});

describe('le plan d’une séance de décharge : I166 tient, et attrape la double baisse', () => {
  const BARRE = 'developpe_couche_barre';
  const plan = (k) => {
    let n = 0;
    const id = () => 's' + (++n);
    const se = S.ajouterExercice(S.creer({ id: 'S1', userId: 'u', idSerie: id }), BARRE, id, { series: 3 });
    se.exercices[0].series.forEach((s) => { s.type_serie = 'travail'; s.reps_visees = 8; });
    const bloc = { id: 'b1', dossier: 'Force', zone: 'mix', grosse_serie: false, debut: '2026-11-09', semaines: 4, decharge: true, statut: 'en_cours', exercices: [BARRE], precedent: null };
    const e = { seance: { id: 'S1', debut: midi(RETOUR), edition: false, exercices: se.exercices },
      consignes: { [BARRE]: { consigne: k, libelles: M.libellesConsigne(k), compteur: { compteur: 0, meilleur: null, blocages: [] }, repli: null } },
      reglage: 'normal', paris: [], suites: {}, phase: 'maintien', catalogue: { [BARRE]: { equipement: 'barre', mesure: 'charge_reps', pas: 2.5 } },
      escalier: { cartes: [], compteurs: [], noms: { [BARRE]: 'Développé couché (barre)' }, seriesRoutine: { [BARRE]: 3 }, marches: [] },
      programme: { blocs: [bloc], lignes: [], familles: { [BARRE]: BARRE } } };
    const p = T.planDeSeance(e);
    return { e, p, x: p.exercices[0] };
  };
  const dose = consigne(avant(56), RETOUR);
  test('8 semaines sans séance, retour en semaine de décharge : 80 kg × 8 à l’écran (la dose), 2 séries, aucun invariant ne tombe', () => {
    const r = plan(dose);
    expect(r.p.allegee).toBeTruthy();
    expect([r.x.consigne.palier, r.x.consigne.ligne.charge, r.x.consigne.ligne.vise, r.x.consigne.n]).toEqual([100, 80, 8, 2]);
    expect(esp(r.x.entete.gris)).toBe('Décharge, semaine 4 sur 4 : 2 séries au lieu de 3.');
    expect(esp(r.x.pourquoi.etat)).toContain('Ta charge est déjà plus légère pour ta reprise');
    expect(T.verifierPlan(r.p, r.e).erreurs).toEqual([]);
  });
  test('SABOTAGE — la même consigne baissée une deuxième fois (72,5 kg) ou privée de 2 reps : I166 le dit', () => {
    const charge = plan(dose);
    charge.x.consigne.ligne.charge = 72.5;
    expect(T.verifierPlan(charge.p, charge.e).erreurs.join('\n')).toMatch(/I166 — .*une reprise déjà plus légère \(80 kg\) baisse encore en décharge, à 72\.5 kg/);
    const reps = plan(dose);
    reps.x.consigne.ligne.vise = 6;
    expect(T.verifierPlan(reps.p, reps.e).erreurs.join('\n')).toMatch(/I166 — .*perd aussi des reps en décharge \(6 au lieu de 8\)/);
  });
});

describe('une séance de retour faite en décharge ne referme pas la reprise', () => {
  test('TÉMOIN — sans décharge, 8 semaines : 80, 90, 100 kg, puis la charge nouvelle', () => {
    expect(suite(56, 4)).toEqual([['-', 'reprise_longue', 80, 80, 8], ['-', 'reprise_longue', 90, 90, 8], ['-', 'reprise_courte', 100, 100, 8], ['-', 'progression', 102.5, 102.5, 6]]);
  });
  test('DISCRIMINANT — la séance de retour en décharge : la suivante repart à 80 kg, pas à 100 kg ; puis 90, puis 100', () => {
    expect(suite(56, 5, { decharge: PREMIERE })).toEqual([['D', 'reprise_longue', 80, 80, 8], ['-', 'reprise_longue', 80, 80, 8],
      ['-', 'reprise_longue', 90, 90, 8], ['-', 'reprise_courte', 100, 100, 8], ['-', 'progression', 102.5, 102.5, 6]]);
  });
  test('toute la semaine de retour en décharge : la dose à chaque séance, jamais plus bas, et les marches commencent après', () => {
    expect(suite(56, 6, { decharge: SEMAINE }).map((l) => [l[0], l[2], l[3]])).toEqual([['D', 80, 80], ['D', 80, 80], ['D', 80, 80], ['-', 80, 80], ['-', 90, 90], ['-', 100, 100]]);
    expect(suite(35, 5, { decharge: SEMAINE }).map((l) => [l[0], l[2], l[3]])).toEqual([['D', 90, 90], ['D', 90, 90], ['D', 90, 90], ['-', 90, 90], ['-', 100, 100]]);
  });
  test('une décharge au milieu des marches : la marche se garde, sans baisse de plus, et la remontée reprend après', () => {
    expect(suite(56, 6, { decharge: APRES }).map((l) => [l[0], l[1], l[2], l[3]])).toEqual([['-', 'reprise_longue', 80, 80], ['D', 'reprise_longue', 90, 90], ['D', 'reprise_longue', 90, 90],
      ['D', 'reprise_longue', 90, 90], ['-', 'reprise_longue', 90, 90], ['-', 'reprise_courte', 100, 100]]);
  });
  test('DISCRIMINANT — plus d’un an, « Oui » : le retour en décharge à 80 kg, puis 80 kg encore, puis un cran par séance ; jamais 100 kg d’un coup', () => {
    expect(suite(400, 5, { decharge: PREMIERE, reste: 'reste_2' }).map((l) => [l[0], l[1], l[2]])).toEqual([['D', 'reprise_longue', 80], ['-', 'reprise_longue', 80],
      ['-', 'progression', 82.5], ['-', 'progression', 85], ['-', 'progression', 87.5]]);
  });
  test('DISCRIMINANT — plus d’un an, sans réponse à la carte : la dose vaut encore après un retour en décharge', () => {
    const l = suite(400, 2, { decharge: PREMIERE, oui: false });
    expect(l.map((x) => [x[0], x[1], x[2]])).toEqual([['D', 'reprise_longue', 80], ['-', 'reprise_longue', 80]]);
  });
  test('TÉMOIN — des séances neutres sans absence avant elles ne créent aucune reprise', () => {
    let h = avant(7);
    h = h.concat([groupe('d0', RETOUR, trois(100, 6, null).slice(0, 2))]);
    const k = consigne(h, '2026-12-04', { decharge: PREMIERE });
    expect(k.etat).not.toMatch(/^reprise/);
    expect(k.palier).toBe(100);
  });
});
