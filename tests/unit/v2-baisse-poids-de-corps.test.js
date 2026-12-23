/** @jest-environment node */
//
// 23/12/2026 — LA BAISSE GÉNÉRALE LIT LA CHARGE EFFECTIVE, À POIDS DE CORPS ÉGAL (MOTEUR §14.11, delta du 23/12/2026).
//
//   · un lest compte avec la part du corps (de 10 à 5 kg de lest à 80 kg : −5,6 %, pas −50 %), une aide se retranche, un élastique n'est pas mesuré ;
//   · une séance sans pesée récente à sa date n'est pas mesurée pour cet exercice ;
//   · ⚠️ perdre du poids, seul, ne fait JAMAIS une baisse : toutes les séances d'un exercice sont lues au poids de la première ;
//   · le pari de la carte se relit au poids figé avec elle ; une carte d'avant ce jour se juge comme elle a été mesurée.

process.env.TZ = 'Europe/Paris';
global.self = global;
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/periode.js');
require('../../v2/js/poids.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
require('../../v2/js/semaine.js');
require('../../v2/js/bilan.js');
const Faits = require('../../v2/js/faits.js');

const BASE = Date.UTC(2026, 7, 31);                 // un lundi
const jourN = (n) => new Date(BASE + n * 86400000).toISOString().slice(0, 10);
const JOURS = [0, 1, 2, 3, 4, 5].reduce((l, w) => l.concat([jourN(w * 7 + 1), jourN(w * 7 + 4)]), []);
const J = jourN(6 * 7 + 1);
const FICHES = {
  leste: { slug: 'leste', charge: 'ajoutee', equipement: 'lest', mesure: 'charge_reps', coef_pdc: 1 },
  corps: { slug: 'corps', charge: 'aucune', equipement: 'aucun', mesure: 'reps', coef_pdc: 1 },
  pompes: { slug: 'pompes', charge: 'aucune', equipement: 'aucun', mesure: 'reps', coef_pdc: 0.64 },
  aidee: { slug: 'aidee', charge: 'assistance', equipement: 'machine', mesure: 'charge_reps', coef_pdc: 1 },
  elastique: { slug: 'elastique', charge: 'assistance', equipement: 'elastique', mesure: 'charge_reps', coef_pdc: 1 },
  curl_elastique: { slug: 'curl_elastique', charge: 'elastique', equipement: 'elastique', mesure: 'charge_reps' },
  couche: { slug: 'couche', charge: 'absolue', equipement: 'barre', mesure: 'charge_reps' }
};
const serie = (kg, reps) => ({ charge_kg: kg, reps: reps, type_serie: 'travail' });
// `quoi(i)` : [charge, reps] de la séance i (0 à 5 : les 3 semaines d'avant ; 6 à 11 : les 3 dernières).
const exo = (fiche, quoi, slug) => ({ slug: slug || fiche, nom: slug || fiche, fiche: FICHES[fiche], zones: [], blocs: [],
  seances: JOURS.map((j, i) => ({ jour: j, series: [serie.apply(null, quoi(i))] })) });
const deuxTemps = (avant, apres) => (i) => (i < 6 ? avant : apres);
const donnees = (exercices, poidsLe) => ({ jour: J, seances: JOURS.map((j) => j + 'T10:00:00+02:00'), periodesAllegees: [], exercices: exercices, poidsLe: poidsLe });
const lire = (exercices, poidsLe) => M.baisseGenerale(donnees(exercices, poidsLe));
const fixe = (kg) => () => kg;
// Une perte de poids régulière : 90 kg à la première séance, 80 à la dernière (−11 %).
const maigrit = (j) => Math.round((90 - 10 * JOURS.indexOf(j) / 11) * 10) / 10;

describe('la charge effective, pas le lest seul', () => {
  test('de 10 à 5 kg de lest à 80 kg : −5,6 % (le lest seul disait −50 %)', () => {
    const l = lire([exo('leste', deuxTemps([10, 6], [5, 6]))], fixe(80)).lignes[0];
    expect(l.baisse).toBeCloseTo(5 / 90 * 100, 6);
    expect(l.avant).toBeCloseTo(M.unRMEpley(90, 6), 8);
    expect(l.poids).toBe(80);
  });
  test('au poids du corps : les reps se mesurent (10 puis 7 tractions), les pompes à 64 % du corps', () => {
    const b = lire([exo('corps', deuxTemps([null, 10], [null, 7])), exo('pompes', deuxTemps([null, 12], [null, 12]))], fixe(80));
    expect(b.lignes.map((l) => l.slug)).toEqual(['corps', 'pompes']);
    expect(b.lignes[0].avant).toBeCloseTo(M.unRMEpley(80, 10), 8);
    expect(b.lignes[0].baisse).toBeGreaterThan(5);
    expect(b.lignes[1].avant).toBeCloseTo(M.unRMEpley(51.2, 12), 8);
  });
  test('une aide se retranche : de −20 à −30 kg à 80 kg, la charge passe de 60 à 50 kg', () => {
    const l = lire([exo('aidee', deuxTemps([-20, 8], [-30, 8]))], fixe(80)).lignes[0];
    expect(l.avant).toBeCloseTo(M.unRMEpley(60, 8), 8);
    expect(l.apres).toBeCloseTo(M.unRMEpley(50, 8), 8);
  });
  test('un élastique n’est pas mesuré, qu’il aide ou qu’il résiste', () => {
    expect(lire([exo('elastique', deuxTemps([-23, 8], [-23, 4])), exo('curl_elastique', deuxTemps([23, 8], [10, 8]))], fixe(80)).suivis).toBe(0);
  });
  test('une barre se lit comme avant, avec ou sans pesée, et ne porte pas de poids', () => {
    [fixe(80), fixe(null), undefined].forEach((p) => {
      const l = lire([exo('couche', deuxTemps([100, 5], [90, 5]))], p).lignes[0];
      expect(l.avant).toBeCloseTo(M.unRMEpley(100, 5), 8);
      expect(l.baisse).toBeCloseTo(10, 6);
      expect(l).not.toHaveProperty('poids');
    });
  });
});

describe('⚠️ perdre du poids, seul, ne fait jamais une baisse', () => {
  const quatre = (fiche, serieFaite) => ['a', 'b', 'c', 'd', 'e'].map((s) => exo(fiche, () => serieFaite, s));
  test.each([
    ['tractions au poids du corps', 'corps', [null, 8]], ['tractions lestées', 'leste', [10, 6]],
    ['pompes', 'pompes', [null, 12]], ['tractions assistées', 'aidee', [-40, 8]]
  ])('%s : les mêmes séries, de 90 à 80 kg de poids de corps : 0 %%, aucune carte', (nom, fiche, faite) => {
    // Le piège existe : au poids de chaque jour, la même série perdrait plus de 5 % entre les deux fenêtres.
    const auPoidsDuJour = (i) => M.valeurDeFatigue(serie.apply(null, faite), FICHES[fiche], maigrit(JOURS[i])).valeur;
    expect((auPoidsDuJour(2) - auPoidsDuJour(9)) / auPoidsDuJour(2) * 100).toBeGreaterThan(5);
    const b = lire(quatre(fiche, faite), maigrit);
    expect(b.suivis).toBe(5);
    b.lignes.forEach((l) => { expect(l.baisse).toBe(0); expect(l.poids).toBe(90); });
    expect(b.declenche).toBe(false);
    expect(M.constatDeBaisse(donnees(quatre(fiche, faite), maigrit))).toBeNull();
  });
  test('quel que soit le chemin du poids : la même lecture', () => {
    const chemins = [fixe(90), maigrit, (j) => (JOURS.indexOf(j) % 2 ? 84 : 90), (j) => (j < jourN(21) ? 90 : 70)];
    const vues = chemins.map((p) => lire([exo('leste', deuxTemps([10, 8], [10, 7]))], p).lignes[0]);
    vues.forEach((l) => expect(l).toEqual(vues[0]));
  });
  test('une vraie baisse se voit encore quand on maigrit (10 reps, puis 7)', () => {
    const b = lire(['a', 'b', 'c', 'd'].map((s) => exo('corps', deuxTemps([null, 10], [null, 7]), s)), maigrit);
    expect(b.declenche).toBe(true);
    expect(b.moyenne).toBe(8);
  });
});

describe('sans pesée récente, la séance n’est pas mesurée', () => {
  test('aucune pesée : l’exercice n’est pas suivi', () => {
    expect(lire([exo('corps', deuxTemps([null, 10], [null, 5])), exo('leste', deuxTemps([20, 6], [5, 6]))], fixe(null)).suivis).toBe(0);
  });
  test('une séance sans pesée sort de la fenêtre ; il en faut toujours deux de chaque côté', () => {
    // La séance 6 (la première des dernières) est la seule basse, et elle n'a pas de pesée : elle ne pèse pas dans la valeur du milieu.
    const x = exo('corps', (i) => (i === 6 ? [null, 1] : [null, 8]));
    x.seances = x.seances.filter((s, i) => i < 9);
    const l = lire([x], (j) => (j === JOURS[6] ? null : 80)).lignes[0];
    expect(l.baisse).toBe(0);
    x.seances = x.seances.filter((s, i) => i < 8);
    expect(lire([x], (j) => (j === JOURS[6] ? null : 80)).suivis).toBe(0);
  });
  test('la première séance pesée donne le poids, même si l’historique arrive à l’envers', () => {
    const x = exo('corps', () => [null, 8]);
    x.seances.reverse();
    expect(lire([x], (j) => (j === JOURS[0] ? null : maigrit(j))).lignes[0].poids).toBe(maigrit(JOURS[1]));
  });
});

describe('la matière, assemblée par les faits', () => {
  const F = Faits.creer();
  const corpus = (pesees) => {
    const seances = JOURS.map((j, i) => ({ id: 's' + i, debut: j + 'T10:00:00+02:00' }));
    return { seances: seances, seriesDe: () => [Object.assign({ exercise_slug: 'corps' }, serie(null, 8)), Object.assign({ exercise_slug: 'couche' }, serie(100, 5))],
      catalogue: () => FICHES, pesees: pesees };
  };
  test('la fiche de chaque exercice, et le poids de chaque jour (une pesée d’au plus 14 jours)', () => {
    const e = F.entreeFatigue(corpus([{ date: jourN(1), poids_kg: 90 }, { date: jourN(25), poids_kg: 80 }]), { jour: J });
    expect(e).not.toHaveProperty('pesees');
    expect(e.exercices.map((x) => x.fiche.slug).sort()).toEqual(['corps', 'couche']);
    expect(e.poidsLe(jourN(0))).toBeNull();
    expect(e.poidsLe(jourN(4))).toBe(90);
    expect(e.poidsLe(jourN(18))).toBeNull();        // 17 jours après la pesée
    expect(e.poidsLe(jourN(25))).toBe(80);
    const b = M.baisseGenerale(e);
    expect(b.lignes.map((l) => [l.slug, l.baisse])).toEqual([['corps', 0], ['couche', 0]]);
  });
});

describe('la carte, son « Pourquoi » et son pari', () => {
  const quatre = (poidsLe) => donnees(['a', 'b', 'c', 'd'].map((s) => exo('leste', deuxTemps([20, 8], [10, 6]), s)), poidsLe);
  const plan = (d) => {
    let n = 0;
    const id = () => 'f' + (++n);
    const se = S.ajouterExercice(S.creer({ id: 'S1', userId: 'u', idSerie: id }), 'couche', id, { series: 3 });
    const k = { etat: 'tenir', zone: 'hypertrophie', palier: 100, niveau: 8, n: 3, ligne: { charge: 100, vise: 8 }, haut: null, fondement: {} };
    return T.planDeSeance({ seance: { id: 'S1', debut: J + 'T10:00:00+02:00', edition: false, exercices: se.exercices },
      consignes: { couche: { consigne: k, libelles: M.libellesConsigne(k), compteur: { compteur: 1, meilleur: { palier: 100, niveau: 8 }, blocages: [] } } },
      reglage: 'normal', paris: [], suites: {}, phase: 'recomposition', intention: null, priorites: [],
      escalier: { cartes: [], compteurs: [], noms: {}, seriesRoutine: { couche: 3 }, baisse: d, serieDeMoins: { active: false }, prioritaires: [] } });
  };
  const COMPRIS = /Aux exercices où tu te soulèves, ton poids de corps est compris, le même pour toutes les séances\./;
  test('le poids est figé avec la valeur d’avant, et le « Pourquoi » dit que le corps est compris', () => {
    const c = plan(quatre(fixe(80))).carte;
    expect(c.source).toBe('baisse');
    expect(c.avant.a).toBeCloseTo(M.unRMEpley(100, 8), 8);
    expect(c.avantPoids).toEqual({ a: 80, b: 80, c: 80, d: 80 });
    expect(c.pourquoi.methode).toMatch(COMPRIS);
  });
  test('sans exercice au poids du corps : ni poids figé, ni phrase', () => {
    const c = plan(donnees(['a', 'b', 'c', 'd'].map((s) => exo('couche', deuxTemps([100, 5], [90, 5]), s)), fixe(80))).carte;
    expect(c.source).toBe('baisse');
    expect(c).not.toHaveProperty('avantPoids');
    expect(c.pourquoi.methode).not.toMatch(/poids de corps/);
  });
  // La fenêtre du pari : les 21 jours qui suivent la fin de la semaine allégée, refermée par une séance.
  const apres = [8, 12, 15, 19, 30];
  const observer = (fondement, faite, poidsLe) => {
    const carte = M.cartesDesParis([{ id: 'p', module: 'escalier', fondement: Object.assign({ marche: 'semaine_allegee', reponse: 'acceptee', source: 'baisse',
      seance: 'S1', jour: jourN(0), debut: jourN(0), fin: jourN(6), cites: ['a'] }, fondement) }])[0];
    const d = { seances: apres.map((n) => jourN(n) + 'T10:00:00+02:00'), periodesAllegees: [], poidsLe: poidsLe,
      exercices: [{ slug: 'a', nom: 'a', fiche: FICHES.leste, seances: apres.map((n) => ({ jour: jourN(n), series: [serie.apply(null, faite)] })) }] };
    return M.observationBaisse(carte, d);
  };
  test('le pari se relit au poids de la carte : le niveau d’avant est retrouvé, même avec 6 kg de moins', () => {
    const fondement = { avant: { a: M.unRMEpley(100, 8) }, avant_poids: { a: 80 } };
    expect(observer(fondement, [20, 8], fixe(74))).toMatchObject({ valeur: 1 });
    expect(observer(fondement, [10, 6], fixe(74))).toMatchObject({ valeur: 0 });
    expect(observer(fondement, [20, 8], fixe(null))).toBeNull();
  });
  test('une carte d’avant (le lest seul, sans poids figé) se juge sur le lest seul', () => {
    const fondement = { avant: { a: M.unRMEpley(20, 8) } };
    expect(observer(fondement, [20, 8], fixe(80))).toMatchObject({ valeur: 1 });
    expect(observer(fondement, [10, 8], fixe(80))).toMatchObject({ valeur: 0 });
  });
});
