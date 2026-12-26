/** @jest-environment node */
//
// 23/12/2026 — LA CHARGE DU JOUR : une règle ou un choix qui change la charge de la séance (« plus léger aujourd'hui », « un cran dessous », la semaine allégée, « alléger »,
// « Tenter » après un zéro).
//   1. APRÈS UNE LONGUE COUPURE, « plus léger » rend plus léger. Le plan reposait le repli de la reprise (10 % au plus sous la charge de travail) par-dessus le choix du jour : à 45 kg
//      d'avant la coupure, 42,5 prévus, la personne choisissait 40 et recevait 45. Le repli se pose à la source (`consignePour`), une fois.
//   2. I32 (une séance raccourcie garde ses charges) juge la charge d'AVANT ces gestes : il ne sonne plus à tort, et il voit toujours une charge que la coupe aurait changée.
//   3. I15 juge le repli de la reprise, et I321 la charge qui redescend, pas le choix du jour qui part d'elles.
process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
require('../../v2/js/generateur.js');
require('../../v2/js/semaine.js');

const fiche = (slug, nom, equipement, prim, extra) => Object.assign({ slug, nom, equipement, mesure: 'charge_reps', pas: 2.5, nature: 'force',
  muscles_primaires: prim, muscles_secondaires: [], muscles_stabilisateurs: [] }, extra || {});
const CAT = {
  football: fiche('football', 'Football', 'aucun', [], { mesure: 'temps', nature: 'cardio', hors_salle: true }),
  squat_barre: fiche('squat_barre', 'Squat (Barre)', 'barre', ['quadriceps', 'fessiers']),
  rowing_machine: fiche('rowing_machine', 'Rowing (Machine)', 'machine', ['dos'])
};
const copie = (x) => JSON.parse(JSON.stringify(x));

// Une séance de trois séries de `slug`, avec ses gestes.
function seanceDe(slug, gestes) {
  let n = 0;
  const id = () => 's' + (++n);
  let se = S.creer({ id: 'S', userId: 'u', idSerie: id });
  se = S.ajouterExercice(se, slug, id, { series: 3 });
  (gestes || []).forEach((g) => { se = S.noterGeste(se, g); });
  return se;
}

// ══ 1. APRÈS UNE LONGUE COUPURE ══════════════════════════════════════════════
describe('« Squat plus léger aujourd’hui » le jour d’une reprise : jamais plus lourd que prévu', () => {
  const midi = (j) => new Date(j + 'T17:00:00Z').toISOString();
  const JOUR = '2026-12-23T10:00:00Z';
  const TREIZE_SEMAINES = ['2026-08-19', '2026-08-26', '2026-09-02'], PLUS_D_UN_AN = ['2025-09-14', '2025-09-21', '2025-09-28'];
  // La consigne du retour, par le vrai moteur : trois séances avant la coupure, à `kg` × `reps`.
  function retour(kg, reps, jours, douceDepuis) {
    const h = jours.map((j, i) => ({ seance: { id: 'a' + i, debut: midi(j) }, series: [0, 1, 2].map((k) => ({ id: 'a' + i + '-' + k, session_id: 'a' + i, rang: k,
      charge_kg: kg, reps, rpe: null, ressenti: null, type_serie: 'travail', validee_a: midi(j), exercise_slug: 'squat_barre' })) }));
    const c = M.consigneDExercice(h, null, JOUR, { mesure: 'charge_reps', reglage: 'normal', equipement: 'barre', intention: 'progresser', zone: 'lourd', debutant: false,
      plancherDesChutes: true, prudence: Object.assign(M.prudenceDeMontee({ debutant: false, objectif: 'force' }), douceDepuis ? { douceDepuis } : {}),
      seancesSousConsigne: h.map((x) => x.seance.id) });
    return Object.assign(c, { pas: 2.5 });
  }
  function jouer(c, choix, plus) {
    const se = seanceDe('squat_barre');
    const e = Object.assign({ seance: { id: 'S', debut: JOUR, edition: false, exercices: se.exercices }, consignes: { squat_barre: c }, reglage: 'normal', paris: [],
      objectif: 'force', catalogue: CAT, activiteVeille: { seanceId: 'a', slug: 'football', nom: 'Football', jour: '2026-12-22' }, veilleChoix: choix,
      veilleReprise: choix ? { slug: 'squat_barre', heure: 8 } : null }, plus || {});
    const p = T.planDeSeance(e);
    return { p, e, x: p.exercices[0], charges: p.exercices[0].lignes.map((l) => l.charge), erreurs: T.verifierPlan(p, e).erreurs };
  }

  test('⚠️ DISCRIMINANT — 45 kg × 5 avant treize semaines : 42,5 prévus, 40 choisis, 40 aux trois séries (l’app rendait 45)', () => {
    const c = retour(45, 5, TREIZE_SEMAINES);
    expect(c.consigne.etat).toBe('reprise_longue');
    expect(jouer(c, null).charges).toEqual([42.5, 42.5, 42.5]);
    const r = jouer(c, 'leger');
    expect(r.charges).toEqual([40, 40, 40]);
    expect(r.x.entete.jaune.join(' ').replace(/[\u00a0\u202f]/g, ' ')).toBe('40 kg × 5');
    expect(r.erreurs).toEqual([]);
  });
  test.each([['treize semaines, « Non »', TREIZE_SEMAINES, null], ['treize semaines, « Oui »', TREIZE_SEMAINES, '2026-12-22T10:00:00Z'], ['plus d’un an', PLUS_D_UN_AN, null]])(
    '%s : de 40 à 140 kg, plus léger que prévu à chaque fois, et le plan passe tous ses contrôles', (_nom, jours, oui) => {
      [40, 42.5, 45, 50, 60, 80, 100, 140].forEach((kg) => [3, 5].forEach((reps) => {
        const c = retour(kg, reps, jours, oui), prevu = jouer(c, null), leger = jouer(c, 'leger');
        expect([kg, reps, leger.charges[0] < prevu.charges[0], leger.erreurs]).toEqual([kg, reps, true, []]);
      }));
    });
  test('I15 — la reprise elle-même trop basse sonne toujours, le choix du jour ne la cache pas', () => {
    const c = retour(45, 5, TREIZE_SEMAINES), r = jouer(c, 'leger'), p = copie(r.p);
    p.exercices[0].consigne.veilleLegere.plan.charge = 35;
    expect(T.verifierPlan(p, r.e).erreurs.join(' ')).toMatch(/I15 — .*reprend à 35, plus de 10 % sous le palier 45/);
    const q = copie(r.p);
    q.exercices[0].lignes[2].charge = 37.5;   // une ligne qui n'est ni celle de la reprise ni celle du choix
    expect(T.verifierPlan(q, r.e).erreurs.join(' ')).toMatch(/I15 — .*la série 2 reprend à 37.5/);
  });
});

// ══ 2. I32 ET LES GESTES DU JOUR ═════════════════════════════════════════════
describe('I32 — une séance raccourcie, et un geste du jour qui change la charge', () => {
  const COURT = (slug) => ({ complet: [{ slug, tr: 4, rec: 0, ch: 0, prim: CAT[slug].muscles_primaires, sec: [], stab: [] }],
    raccourcie: [{ slug, tr: 3, rec: 0, ch: 0, prim: CAT[slug].muscles_primaires, sec: [], stab: [] }], retires: [] });
  const consigne = (zone, charge, vise, plus) => Object.assign({ etat: 'progression', zone, palier: charge, niveau: vise, n: 3, ligne: { charge, vise }, haut: null, fondement: {} }, plus || {});
  function jouer(slug, k, plus, gestes) {
    const se = seanceDe(slug, gestes);
    const c = { consigne: k, libelles: M.libellesConsigne(k), pas: 2.5, contexte: { cran: null, haut: null }, seriesRoutine: 4, repli: null,
      alleger: { cran: k.palier - 2.5, cinq: Math.round(k.palier * 0.95 / 2.5) * 2.5 }, compteur: { compteur: 13, meilleur: { palier: k.palier, niveau: k.niveau }, blocages: [] } };
    const e = Object.assign({ seance: { id: 'S', debut: '2026-11-03T10:00:00Z', edition: false, exercices: se.exercices, gestes: se.gestes }, consignes: { [slug]: c },
      reglage: 'normal', paris: [], suites: {}, phase: 'maintien', objectif: 'force', debutant: false, intention: null, modes: {}, catalogue: CAT, raccourci: COURT(slug) }, plus || {});
    const p = T.planDeSeance(e);
    return { p, e, x: p.exercices[0] };
  }
  const i32 = (p, e) => T.verifierPlan(p, e).erreurs.filter((m) => /^I32/.test(m));
  const BLOC = { id: 'b1', dossier: 'Force', zone: 'lourd', grosse_serie: false, debut: '2026-10-12', semaines: 4, decharge: true, statut: 'en_cours', exercices: ['squat_barre'], precedent: null };
  const escalier = (slug, marches) => ({ cartes: [], compteurs: [], noms: {}, seriesRoutine: { [slug]: 4 }, marches: marches || [] });
  const OUI = (slug) => ({ seance: 'S0', jour: '2026-10-29', exercice: slug, marche: 'alleger', reponse: 'acceptee', compteur: 12, debut: '2026-10-29T10:00:00+00:00', n: 3, charge: 95, faite: false });
  const CAS = {
    'la semaine allégée d’une barre (−10 %)': () => jouer('squat_barre', consigne('lourd', 100, 5),
      { escalier: escalier('squat_barre'), programme: { blocs: [BLOC], lignes: [], familles: { squat_barre: 'squat_barre' } } }),
    '« un cran dessous » accepté': () => jouer('rowing_machine', consigne('hypertrophie', 93, 10), { parisRates: { rowing_machine: { n: 2, charge: 93, reps: 10 } } },
      [{ geste: 'paris_cran', slug: 'rowing_machine' }]),
    '« plus léger aujourd’hui »': () => jouer('squat_barre', consigne('lourd', 100, 5), { activiteVeille: { seanceId: 'a', slug: 'football', nom: 'Football', jour: '2026-11-02' }, veilleChoix: 'leger' }),
    '« alléger », la charge': () => jouer('squat_barre', consigne('lourd', 100, 5), { escalier: escalier('squat_barre', [OUI('squat_barre')]) })
  };
  const POSEE = { 'la semaine allégée d’une barre (−10 %)': [90, 'allegee'], '« un cran dessous » accepté': [90.5, 'cranChoisi'], '« plus léger aujourd’hui »': [95, 'veilleLegere'],
    '« alléger », la charge': [95, 'alleger'] };

  test.each(Object.keys(CAS))('⚠️ DISCRIMINANT — %s : la charge baisse vraiment, et I32 se tait', (nom) => {
    const { p, e, x } = CAS[nom]();
    expect([x.consigne.ligne.charge, !!x.consigne[POSEE[nom][1]]]).toEqual([POSEE[nom][0], true]);
    expect(i32(p, e)).toEqual([]);
  });
  // La semaine allégée garde la trace de la charge d'avant, pas de celle qu'elle pose : la profondeur de sa baisse est jugée par I166.
  test.each(Object.keys(CAS).filter((n) => !/semaine/.test(n)))('⚠️ DISCRIMINANT — %s : une ligne qui ne dit pas la charge du geste sonne', (nom) => {
    const { p, e } = CAS[nom](), q = copie(p);
    q.exercices[0].consigne.ligne.charge -= 5;
    expect(i32(q, e).join(' ')).toMatch(/diffère de celle que le geste du jour a posée/);
  });
  test.each(Object.keys(CAS).filter((n) => !/alléger/.test(n)))('⚠️ DISCRIMINANT — %s : une consigne que la coupe aurait changée sonne', (nom) => {
    const { p, e } = CAS[nom](), d = Object.assign({}, e, { consignes: copie(e.consignes) });
    const k = d.consignes[p.exercices[0].slug].consigne;
    k.ligne.charge += 5;
    expect(i32(p, d).join(' ')).toMatch(/diffère de la consigne de la séance complète/);
  });
  test('I321 — « un cran dessous » accepté sur une charge qui redescend : la charge du recul est celle d’avant le choix', () => {
    const k = consigne('hypertrophie', 95.5, 10, { ligne: { charge: 93, vise: 10 }, fondement: { recul: { cause: 'manquee', depuis: 95.5, vers: 93, seances: 1 } } });
    const { p, e, x } = jouer('rowing_machine', k, { parisRates: { rowing_machine: { n: 2, charge: 93, reps: 10 } } }, [{ geste: 'paris_cran', slug: 'rowing_machine' }]);
    const i321 = (q) => T.verifierPlan(q, e).erreurs.filter((m) => /^I321/.test(m));
    expect([x.consigne.ligne.charge, i321(p)]).toEqual([90.5, []]);
    const faux = copie(p);
    faux.exercices[0].consigne.fondement.recul.vers = 90.5;
    expect(i321(faux).join(' ')).toMatch(/la ligne dit 93 kg, le recul 90.5 kg/);
  });
  // 24/12/2026 (COA-2) — la carte et les lignes disent les mêmes reps. Avant : « Un cran dessous : 28 kg × 7 », puis trois lignes à 28 kg × 5.
  test('⚠️ DISCRIMINANT — « un cran dessous » : la carte et les lignes demandent la même chose, que le pari manqué ait visé plus ou moins de reps que la consigne du jour', () => {
    [[7, 5, 7], [10, 12, 12], [10, 10, 10]].forEach(([pari, vise, attendu]) => {
      const k = consigne('hypertrophie', 93, vise), faits = { parisRates: { rowing_machine: { n: 2, charge: 93, reps: pari } } };
      const avant = jouer('rowing_machine', k, faits), apres = jouer('rowing_machine', k, faits, [{ geste: 'paris_cran', slug: 'rowing_machine' }]);
      expect(avant.x.parisRates.cran).toEqual({ charge: 90.5, reps: attendu });
      expect(avant.x.parisRates.carte.phrase.replace(/[\u00a0\u202f]/g, ' ')).toContain('90,5 kg × ' + attendu);
      expect(apres.x.lignes.map((l) => [l.charge, l.vise])).toEqual([[90.5, attendu], [90.5, attendu], [90.5, attendu]]);
      const de = (q) => T.verifierPlan(q.p, q.e).erreurs.filter((m) => /^I(122|26|2|6) /.test(m));
      expect([de(avant), de(apres), T.verifierPhrases(avant.p)]).toEqual([[], [], []]);
      const faux = copie(avant.p); faux.exercices[0].parisRates.cran.reps = vise - 1;
      expect(T.verifierPlan(faux, avant.e).erreurs.join(' ')).toMatch(/I122 .*moins que la consigne du jour/);
    });
  });
  test('« Tenter » après un zéro : la consigne de la séance complète est celle d’avant le plafond', () => {
    const sans = consigne('hypertrophie', 24, 12, { ligne: { charge: 26.5, vise: 8 } });
    const k = consigne('hypertrophie', 24, 12, { etat: 'tenue_apres_zero', fondement: { plafondZero: { charge: 26.5, reste: 1, n: 1, mord: true, sans } } });
    const tenu = jouer('rowing_machine', k), tente = jouer('rowing_machine', k, null, [{ geste: 'cran_zero_tente', slug: 'rowing_machine', rang: 0 }]);
    expect([tenu.x.consigne.ligne.charge, tente.x.consigne.ligne.charge]).toEqual([24, 26.5]);
    expect([i32(tenu.p, tenu.e), i32(tente.p, tente.e)]).toEqual([[], []]);
    const faux = copie(tente.p);
    faux.exercices[0].consigne.ligne.charge = 24;
    expect(i32(faux, tente.e).join(' ')).toMatch(/la charge 24 diffère de la consigne de la séance complète \(26.5\)/);
  });
});

// ══ 3. LE « ≈ » ══════════════════════════════════════════════════════════════
test('une charge « ≈ » remplacée par le choix du jour : la phrase du « ≈ » part avec elle (I61)', () => {
  const k = { etat: 'progression', zone: 'lourd', palier: 97.5, niveau: 5, n: 3, ligne: { charge: 100, vise: 5, approchee: true }, haut: null, fondement: { approchee: true } };
  const se = seanceDe('squat_barre');
  const plan = (choix) => T.planDeSeance({ seance: { id: 'S', debut: '2026-11-03T10:00:00Z', edition: false, exercices: se.exercices }, consignes: { squat_barre: { consigne: k, pas: 2.5 } },
    reglage: 'normal', paris: [], objectif: 'force', catalogue: CAT, activiteVeille: { seanceId: 'a', slug: 'football', nom: 'Football', jour: '2026-11-02' }, veilleChoix: choix }).exercices[0];
  expect(!!plan(null).approchee).toBe(true);
  expect([plan('leger').consigne.ligne, plan('leger').approchee]).toEqual([{ charge: 95, vise: 5 }, null]);
  expect(k.fondement.approchee).toBe(true);   // la consigne figée n'est pas touchée
});
