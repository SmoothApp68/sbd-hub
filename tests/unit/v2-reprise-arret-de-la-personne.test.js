/** @jest-environment node */
//
// 23/12/2026 (delta `2026-12-23-reprise-des-quatre-semaines.md`, § « Trois défauts trouvés par le rejeu sur de longues suites ») — avant la fusion du premier lot, un rejeu de
// vies entières a montré trois défauts que les tests d'une seule reprise ne voyaient pas :
//   1. LA DOSE SE LIT SUR L'ARRÊT DE LA PERSONNE. Un arrêt de 38 jours donnait la dose de six semaines à 20 exercices sur 26 : faits une fois par semaine, ils étaient absents
//      depuis 39 à 45 jours. L'exercice qui se pratiquait encore au moment de l'arrêt lit l'arrêt ; celui qui était déjà laissé de côté depuis des mois lit sa propre absence.
//   2. NIVEAU SOUS LA ZONE : la dose passait devant la décision du 16/11 (viser le bas de la zone). Elle s'applique maintenant à la charge estimée au bas de la zone.
//   3. I167 (« la suite lit aujourd'hui ») sonnait à chaque retour : les séances d'une reprise en marches ne votent pas, la date du fondement reste celle d'avant la pause.
process.env.TZ = 'Europe/Paris';
require('../../v2/js/modele.js');
const Profil = require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/semaine.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

const esp = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ');
const midi = (j) => new Date(j + 'T17:00:00Z').toISOString();
const plusJours = (j, n) => new Date(Date.parse(j + 'T17:00:00Z') + n * 864e5).toISOString().slice(0, 10);

// La personne : sa dernière séance le 24/10/2026, son retour le 01/12/2026 (38 jours), « Oui » la veille du retour.
const AVANT = '2026-10-24', RETOUR = '2026-12-01', OUI = '2026-11-30';
const ARRET = { avant: AVANT, retour: RETOUR };
const groupe = (id, jour, series) => ({ seance: { id, debut: midi(jour) },
  series: series.map((s, j) => ({ id: id + '-' + j, session_id: id, rang: j, charge_kg: s[0], reps: s[1], rpe: null, ressenti: s[2] || null, type_serie: 'travail', validee_a: midi(jour), exercise_slug: 'x' })) });
const trois = (kg, reps, reste) => [[kg, reps, reste], [kg, reps, reste], [kg, reps, reste]];
// Un exercice fait une fois par semaine, dont la DERNIÈRE séance tombe le jour `fin` : trois séances à 7 jours.
const hebdo = (fin, kg, reps) => [14, 7, 0].map((d, i) => groupe('a' + i, plusJours(fin, -d), trois(kg || 100, reps || 8, null)));
const options = (arret, plus) => Object.assign({ mesure: 'charge_reps', reglage: 'normal', equipement: 'barre', intention: 'progresser', zone: 'mix', debutant: false, plancherDesChutes: true,
  prudence: Object.assign(M.prudenceDeMontee({ debutant: false, objectif: 'muscle' }), { douceDepuis: OUI }, arret === null ? {} : { douceArret: arret || ARRET }) }, plus || {});
const calcul = (h, jour, arret, plus) => M.consigneDExercice(h, null, midi(jour), Object.assign(options(arret, plus), { seancesSousConsigne: h.map((g) => g.seance.id) }));
const lu = (r) => [r.consigne.etat, r.consigne.ligne.charge, r.consigne.ligne.vise];
const faite = (k, reste) => trois(k.ligne.charge, k.ligne.vise, reste || null);

describe('l’arrêt auquel le « Oui » répond (`Moteur.arretDuOui`) : la coupure que la carte voyait ce jour-là, et son retour', () => {
  const a = (debuts, oui) => M.arretDuOui(debuts.map(midi), oui);
  test('« Oui » avant la séance de retour : pas encore de retour ; il vient avec la première séance d’après', () => {
    expect(a(['2026-10-17', AVANT], OUI)).toEqual({ avant: AVANT, retour: null });
    expect(a(['2026-10-17', AVANT, RETOUR, '2026-12-04'], OUI)).toEqual(ARRET);
  });
  test('« Oui » le jour du retour, ou dans les quatre semaines d’après : le même arrêt', () => {
    expect(a(['2026-10-17', AVANT, RETOUR], RETOUR)).toEqual(ARRET);
    expect(a(['2026-10-17', AVANT, RETOUR, '2026-12-04', '2026-12-08'], '2026-12-10')).toEqual(ARRET);
  });
  test('sans coupure autour du « Oui », ou sans « Oui » : rien', () => {
    expect(a(['2026-11-20', '2026-11-27'], OUI)).toBeNull();
    expect(a(['2026-10-17', AVANT], null)).toBeNull();
  });
  test('le profil le donne à la prudence avec le jour du « Oui », quand il connaît les séances ; sans elles, le jour seul', () => {
    const p = { anciennete: '3_a_5_ans', objectif: 'muscle', cartes_semaine: { reprise_douce: { r: 'oui', le: OUI } } };
    const jour = new Date(midi(RETOUR));
    expect(Profil.prudenceDuProfil(p, jour, ['2026-10-17', AVANT].map(midi)).douceArret).toEqual({ avant: AVANT, retour: null });
    expect('douceArret' in Profil.prudenceDuProfil(p, jour)).toBe(false);
    expect('douceArret' in Profil.prudenceDuProfil(Object.assign({}, p, { cartes_semaine: {} }), jour, ['2026-10-17', AVANT].map(midi))).toBe(false);
    // La prudence figée d'une séance (relue du brouillon) garde l'arrêt tel quel.
    expect(M.prudenceEffective(false, Object.assign(M.prudenceDeMontee({ debutant: false }), { douceDepuis: OUI, douceArret: ARRET })).douceArret).toEqual(ARRET);
  });
});

describe('la dose se lit sur l’arrêt de la personne, pas sur le calendrier de l’exercice', () => {
  test('la table : une ligne « sur Oui » lit l’arrêt quand il est plus court ; une ligne pour tous lit toujours l’absence de l’exercice', () => {
    const d = (absence, arret) => { const l = M.doseDeReprise(absence, true, arret); return l ? [l.part, l.remontee] : null; };
    expect([d(44, 38), d(44, null), d(44, 43), d(30, 28), d(400, 38)]).toEqual([[0.9, 'marche'], [0.8, 'marche'], [0.8, 'marche'], null, [0.8, 'cran']]);
  });
  test('DISCRIMINANT — arrêt de 38 jours, exercice hebdomadaire fait 6 jours avant l’arrêt (absent 44 jours) : −10 %, pas −20 %', () => {
    const h = hebdo(plusJours(AVANT, -6));
    expect(lu(calcul(h, RETOUR))).toEqual(['reprise_longue', 90, 8]);
    // Le retour connu ou pas encore (la séance qui s'ouvre est la première) : la même dose.
    expect(lu(calcul(h, RETOUR, { avant: AVANT, retour: null }))).toEqual(['reprise_longue', 90, 8]);
    // Sans l'arrêt (un appelant qui ne connaît pas les séances de la personne) : l'absence de l'exercice, la lecture la plus prudente.
    expect(lu(calcul(h, RETOUR, null))).toEqual(['reprise_longue', 80, 8]);
  });
  test('l’exercice revient une semaine après le retour de la personne : toujours l’arrêt (38 jours), pas 51 jours', () => {
    expect(lu(calcul(hebdo(plusJours(AVANT, -6)), plusJours(RETOUR, 7)))).toEqual(['reprise_longue', 90, 8]);
  });
  test('DISCRIMINANT — arrêt de 5 semaines, mais l’exercice n’était plus fait depuis 4 mois : sa vraie absence compte, −20 %', () => {
    expect(lu(calcul(hebdo(plusJours(AVANT, -84)), RETOUR))).toEqual(['reprise_longue', 80, 8]);
    // La borne : jusqu'à trois fois son écart habituel avant l'arrêt (21 jours pour un exercice hebdomadaire), il se pratiquait encore.
    expect(lu(calcul(hebdo(plusJours(AVANT, -21)), RETOUR))).toEqual(['reprise_longue', 90, 8]);
    expect(lu(calcul(hebdo(plusJours(AVANT, -22)), RETOUR))).toEqual(['reprise_longue', 80, 8]);
  });
  test('sans rythme connu (une seule séance) : l’arrêt seulement si l’exercice était dans la dernière séance d’avant', () => {
    const une = (jour) => [groupe('a0', jour, trois(100, 8, null))];
    expect(lu(calcul(une(AVANT), RETOUR))).toEqual(['reprise_longue', 90, 8]);
    expect(lu(calcul(une(plusJours(AVANT, -6)), RETOUR))).toEqual(['reprise_longue', 80, 8]);
  });
  test('plus d’un an sans l’exercice : 80 % et le cran par séance, quel que soit l’arrêt', () => {
    const r = calcul(hebdo(plusJours(RETOUR, -400)), RETOUR);
    expect(lu(r)).toEqual(['reprise_longue', 80, 8]);
    expect(r.consigne.fondement.retrouve.remontee).toBe('cran');
  });
  test('DISCRIMINANT — un trou de l’exercice pendant que l’entraînement continue n’est pas une reprise : aucune dose', () => {
    // La personne revient le 01/12 et refait l'exercice ce jour-là, à sa charge. « Oui » le 03/12. Elle s'entraîne ensuite sans lui, et ne le refait que 29 jours plus tard.
    const o = (arret) => { const x = options(arret); x.prudence.douceDepuis = plusJours(RETOUR, 2); return x; };
    const h = hebdo(AVANT).concat([groupe('n0', RETOUR, trois(100, 8, null))]);
    const apres = (arret) => M.consigneDExercice(h, null, midi(plusJours(RETOUR, 29)), o(arret)).consigne;
    expect([apres().ligne.charge, apres().fondement.retrouve]).toEqual([100, undefined]);
    expect([apres(null).etat, apres(null).ligne.charge]).toEqual(['reprise_longue', 90]);   // sans l'arrêt connu, l'absence de l'exercice seule : la limite de cette lecture, gardée exprès
  });
  test('la suite ne change pas quand le retour entre dans l’arrêt : 90 kg, puis 100 kg sans rep de plus, puis la progression ordinaire', () => {
    let h = hebdo(plusJours(AVANT, -6)), jour = RETOUR;
    const vus = [];
    for (let i = 0; i < 3; i++) {
      const r = calcul(h, jour, i === 0 ? { avant: AVANT, retour: null } : ARRET);
      vus.push(lu(r).concat([r.consigne.palier]));
      h = h.concat([groupe('n' + i, jour, faite(r.consigne))]);
      jour = plusJours(jour, 7);
    }
    expect(vus).toEqual([['reprise_longue', 90, 8, 100], ['reprise_courte', 100, 8, 100], ['test_propose', 100, 8, 100]]);
  });
});

// ══ LE PLAN ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const CAT = { x: { slug: 'x', nom: 'X', equipement: 'barre', charge: 'barre', mesure: 'charge_reps', prim: ['quadriceps'], sec: ['fessiers'], muscles_primaires: ['quadriceps'], muscles_secondaires: ['fessiers'], muscles_stabilisateurs: [] } };
const plan = (r, jour, derniere, mutation) => {
  let n = 0;
  const se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: () => 's' + (++n) }), 'x', () => 's' + (++n), { series: 3 });
  const rr = mutation ? Object.assign({}, r, { consigne: mutation(r.consigne) }) : r;
  const e = { seance: { id: 'S', debut: midi(jour), edition: false, exercices: se.exercices }, consignes: { x: rr }, precedents: derniere ? { x: derniere } : {}, catalogue: CAT, paris: [], suites: {},
    reglage: 'normal', objectif: 'muscle', debutant: false, prudence: options().prudence };
  const p = T.planDeSeance(e);
  return { x: p.exercices[0], erreurs: T.verifierPlan(p, e).erreurs };
};

describe('niveau sous la zone : la dose s’applique à la charge estimée au bas de la zone (décision du 16/11)', () => {
  // 60 kg × 4 en zone 6-8 (Mix). L'estimation au bas de la zone, avec 2 reps en réserve : 52,5 kg × 6.
  const MIX = { correction: 'mix' };
  const histoire = () => hebdo(plusJours(AVANT, -6), 60, 4);
  function suivre(n) {
    let h = histoire(), jour = RETOUR;
    const sortie = [];
    for (let i = 0; i < n; i++) {
      const r = calcul(h, jour, undefined, MIX);
      sortie.push(Object.assign(r, { derniere: h[h.length - 1], jour }));
      h = h.concat([groupe('n' + i, jour, faite(r.consigne))]);
      jour = plusJours(jour, 7);
    }
    return sortie;
  }
  test('DISCRIMINANT — le retour vise le bas de la zone, à la dose de la charge estimée : 47,5 kg × 6, pas 55 kg × 4', () => {
    const k = suivre(1)[0].consigne;
    expect([k.etat, k.ligne.charge, k.ligne.vise, k.palier, k.niveau]).toEqual(['reprise_longue', 47.5, 6, 60, 4]);
    expect(k.fondement.retrouve).toEqual({ depuis: 52.5, part: 0.9, remontee: 'marche', bas: { palier: 60, niveau: 4, reserve: null } });
  });
  test('jamais une charge au-dessus de celle d’avant l’arrêt : la charge remonte jusqu’à 52,5 kg × 6, puis la progression ordinaire repart de là', () => {
    const l = suivre(4);
    expect(l.map((r) => lu(r).concat([r.consigne.palier]))).toEqual([
      ['reprise_longue', 47.5, 6, 60], ['reprise_courte', 52.5, 6, 60], ['progression', 52.5, 7, 52.5], ['progression', 52.5, 8, 52.5]]);
    expect(l[1].consigne.fondement.retour).toEqual({ faite: 47.5, lue: midi(RETOUR), bas: { palier: 60, niveau: 4, reserve: null } });
    l.forEach((r) => expect(r.consigne.ligne.charge <= 60).toBe(true));
    // Même quand l'estimation au bas de la zone dépasse la charge de travail (une grosse réserve notée) : bornée à la charge de travail.
    const facile = hebdo(plusJours(AVANT, -6), 60, 5).map((g) => Object.assign({}, g, { series: g.series.map((s) => Object.assign({}, s, { ressenti: 'reste_3_plus' })) }));
    const k = calcul(facile, RETOUR, undefined, MIX).consigne;
    expect([k.fondement.retrouve.depuis <= 60, k.ligne.charge < k.fondement.retrouve.depuis, k.ligne.vise]).toEqual([true, true, 6]);
  });
  test('le plan : aucun invariant ne casse (I204, I15), ni au retour ni à la dernière marche', () => {
    const l = suivre(3);
    expect(l.map((r) => plan(r, r.jour, r.derniere).erreurs)).toEqual([[], [], []]);
  });
  test('I15 — au bas de la zone, une charge d’avant au-dessus de la charge de travail, une autre source ou une autre visée sont refusées', () => {
    const r = suivre(1)[0];
    const i15 = (retrouve, ligne) => plan(r, r.jour, r.derniere, (k) => Object.assign({}, k, { ligne: Object.assign({}, k.ligne, ligne || {}),
      fondement: Object.assign({}, k.fondement, { retrouve: Object.assign({}, k.fondement.retrouve, retrouve) }) })).erreurs.filter((e) => /I15/.test(e));
    expect(i15({})).toEqual([]);
    expect(i15({ depuis: 62.5 }).length).toBe(1);
    expect(i15({ bas: { palier: 55, niveau: 4, reserve: null } }).length).toBe(1);
    expect(i15({}, { vise: 4 }).length).toBe(1);
    expect(i15({}, { charge: 52.5 }).length).toBe(1);
  });
  test('les mots : « au bas de ta zone », jamais « sans rep de plus » ni « ta charge d’avant » pour une charge qui n’est pas celle d’avant', () => {
    const l = suivre(2);
    const pourquoi = (r) => esp(M.pourquoiConsigne(r.consigne, 'normal', midi(r.jour)).etat);
    expect(pourquoi(l[0])).toBe('Reprise après une pause : je pars plus léger, 47,5 kg × 6, au bas de ta zone. Si tes reps passent, la charge remonte à la séance suivante, jusqu’à 52,5 kg. En général, la force revient vite.');
    expect(pourquoi(l[1])).toBe('Reprise : tes reps sont passées à 47,5 kg, la charge remonte, 52,5 kg × 6, au bas de ta zone. La progression repart à la séance suivante. En général, la force revient vite.');
    expect(esp(M.libellesConsigne(l[1].consigne, midi(l[1].jour)).gris)).toBe('Reprise : la charge remonte au bas de ta zone.');
  });
  test('niveau dans la zone : rien ne change (la charge d’avant, sans rep de plus)', () => {
    const k = calcul(hebdo(plusJours(AVANT, -6), 60, 6), RETOUR, undefined, MIX).consigne;
    expect([k.ligne.charge, k.ligne.vise, k.fondement.retrouve]).toEqual([55, 6, { depuis: 60, part: 0.9, remontee: 'marche' }]);
  });
});

describe('I167 — la suite d’une séance de reprise lit la séance du jour, pas celle d’avant la pause', () => {
  const serie = (id, kg, reps) => ({ id, type_serie: 'travail', charge_kg: kg, reps, rpe: null, ressenti: null, validee_a: midi(RETOUR), source: 'app', exercise_slug: 'x' });
  const joue = (mutation) => {
    const h = hebdo(plusJours(AVANT, -6));
    const o = options();
    const cons = M.consigneDExercice(h, null, midi(RETOUR), o);
    const series = [serie('t1', 90, 8), serie('t2', 90, 8), serie('t3', 90, 8)];
    const apres = new Date(Date.parse(midi(RETOUR)) + 3600e3).toISOString();
    const s = M.suiteDExercice(h, { seance: { id: 'S', debut: midi(RETOUR) }, series }, undefined, apres, o);
    const consigne = mutation ? mutation(s.apres.consigne) : s.apres.consigne;
    const entrees = { seance: { id: 'S', debut: midi(RETOUR), edition: false, exercices: [{ exercise_slug: 'x', series }] }, consignes: { x: cons }, catalogue: CAT, reglage: 'normal', paris: [],
      objectif: 'muscle', debutant: false, prudence: o.prudence,
      suites: { x: { consigne, cranSuivant: s.cranSuivant, cranSuivantApprochee: s.cranSuivantApprochee === true, testConfirme: s.testConfirme === true } } };
    const p = T.planDeSeance(entrees);
    return { constat: p.exercices[0].constat, suite: s.apres.consigne, i167: T.verifierPlan(p, entrees).erreurs.filter((e) => /^I167/.test(e)) };
  };
  test('DISCRIMINANT — la suite est la marche suivante, écrite sur la séance du jour : aucune erreur', () => {
    const v = joue();
    expect([v.suite.etat, v.suite.ligne.charge, v.suite.fondement.retour.lue]).toEqual(['reprise_courte', 100, midi(RETOUR)]);
    expect(M.jourCivil(v.suite.fondement.date) < RETOUR).toBe(true);   // la charge de travail reste celle d'avant la pause
    expect([v.constat.chargeRepetee, v.constat.suiteDate, v.constat.jourDuConstat]).toEqual([true, RETOUR, RETOUR]);
    expect(v.i167).toEqual([]);
  });
  test('la garde entend toujours : une suite qui ne dit pas avoir lu la séance du jour est refusée', () => {
    const sansLue = (k) => Object.assign({}, k, { fondement: Object.assign({}, k.fondement, { retour: { faite: 90 } }) });
    expect(joue(sansLue).i167.length).toBe(1);
  });
});
