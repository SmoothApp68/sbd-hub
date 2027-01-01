/**
 * @jest-environment jsdom
 */
// Second lot de la reprise (23/12/2026, delta « la reprise : moins de séries au retour ») — après plus de douze semaines, sur « Oui », la séance où un exercice
// revient garde la part de séries d'une semaine allégée. La colonne `moinsDeSeries` de la table des doses est la seule source ; le fait se dit sur la consigne
// (`fondement.retourEnSeries`), le plan en fait un compte de séries (`consigneDuRetourEnSeries`, `Plan.lignesARetirer`), le « Pourquoi » le dit.
require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/routines.js');
require('../../v2/js/palier.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

const midi = (j) => new Date(j + 'T17:00:00Z').toISOString();
const plusJours = (j, n) => new Date(Date.parse(j + 'T17:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const OUI = '2026-11-30', RETOUR = '2026-12-01';
const groupe = (id, jour, series) => ({ seance: { id, debut: midi(jour) },
  series: series.map((s, j) => ({ id: id + '-' + j, session_id: id, rang: j, charge_kg: s[0], reps: s[1], rpe: null, ressenti: s[2] || null, type_serie: 'travail', validee_a: midi(jour), exercise_slug: 'x' })) });
const trois = (kg, reps) => [[kg, reps, null], [kg, reps, null], [kg, reps, null]];
// Trois séances à 100 kg × 8, la dernière `fin` jours avant le retour.
const avant = (fin, kg) => [14, 7, 0].map((d, i) => groupe('a' + i, plusJours(RETOUR, -fin - d), trois(kg === undefined ? 100 : kg, 8)));
const options = (o) => Object.assign({ mesure: 'charge_reps', reglage: 'normal', equipement: 'barre', intention: 'progresser', zone: 'mix', debutant: false, plancherDesChutes: true,
  prudence: Object.assign(M.prudenceDeMontee({ debutant: false, objectif: 'muscle' }), o && o.depuis === null ? {} : { douceDepuis: OUI }) }, (o && o.plus) || {});
const calcul = (h, jour, o) => M.consigneDExercice(h, null, midi(jour), Object.assign(options(o), { seancesSousConsigne: h.map((g) => g.seance.id) }));
const marque = (r) => !!(r.consigne.fondement && r.consigne.fondement.retourEnSeries);

describe('la table : une colonne de plus, sur le seuil de la reprise longue', () => {
  test('`moinsDeSeries` : rien jusqu’à 84 jours, oui au-delà (et après un an) ; le seuil est `SEUIL_REPRISE_LONGUE`, pas un second nombre', () => {
    const d = (j) => (M.doseDeReprise(j, true) || {}).moinsDeSeries === true;
    expect([d(43), d(M.SEUIL_REPRISE_LONGUE), d(M.SEUIL_REPRISE_LONGUE + 1), d(300), d(366)]).toEqual([false, false, true, true, true]);
    expect(M.DOSES_DE_REPRISE.filter((l) => l.moinsDeSeries).map((l) => l.apres)).toEqual([M.SEUIL_REPRISE_LONGUE, 365]);
  });
  test('les charges ne changent pas : au-delà de 84 jours la part reste celle d’avant (0,8), et I15 ne connaît pas de part nouvelle', () => {
    expect(M.doseDeReprise(85, true).part).toBe(M.doseDeReprise(84, true).part);
    expect(M.partsDeReprise()).toEqual([0.8, 0.9]);
  });
});

describe('le fait sur la consigne (`fondement.retourEnSeries`)', () => {
  test('DISCRIMINANT — « Oui », 100 jours : la séance où l’exercice revient le porte ; 56 jours, non ; la charge est la même avec ou sans la marque', () => {
    const long = calcul(avant(100), RETOUR), court = calcul(avant(56), RETOUR);
    expect([marque(long), marque(court)]).toEqual([true, false]);
    expect([long.consigne.etat, long.consigne.ligne.charge, long.consigne.ligne.vise]).toEqual(['reprise_longue', 80, 8]);
  });
  test('sans « Oui » : jamais, même après plus d’un an (la baisse de charge d’un an vaut pour tous, pas celle des séries)', () => {
    expect([marque(calcul(avant(100), RETOUR, { depuis: null })), marque(calcul(avant(400), RETOUR, { depuis: null }))]).toEqual([false, false]);
    expect(marque(calcul(avant(400), RETOUR))).toBe(true);
  });
  test('la première séance seulement : la séance d’après, faite ou non au bout, ne la porte plus', () => {
    const h = avant(100), r = calcul(h, RETOUR);
    const apres = h.concat([groupe('n0', RETOUR, trois(r.consigne.ligne.charge, r.consigne.ligne.vise))]);
    expect(marque(calcul(apres, plusJours(RETOUR, 3)))).toBe(false);
    // Une séance de retour ratée (aucune série au bout) reste une séance : l'exercice est revenu.
    const ratee = h.concat([groupe('n0', RETOUR, [[r.consigne.ligne.charge, 3, 'reste_0']])]);
    expect(marque(calcul(ratee, plusJours(RETOUR, 3)))).toBe(false);
  });
  test('plus lourd que la demande, raté, puis plus léger (01/01/2027) : la même demande revient, sans « moins de séries »', () => {
    const h = avant(100), r = calcul(h, RETOUR), rate = h.concat([groupe('n0', RETOUR, [[95, 2, 'reste_0'], [70, 8, null], [70, 8, null]])]), suite = calcul(rate, plusJours(RETOUR, 3));
    expect([suite.consigne.ligne.charge, suite.consigne.ligne.vise]).toEqual([r.consigne.ligne.charge, r.consigne.ligne.vise]);
    expect(suite.consigne.fondement.demandeIntacte).toMatchObject({ charge: 95, reps: 2 });
    expect(marque(suite)).toBe(false);
    expect(M.consigneDuRetourEnSeries(suite.consigne, 4).retourSeries).toBeUndefined();
  });
  test('au poids du corps aussi : c’est le volume de la séance qui baisse, pas une charge', () => {
    const corps = avant(100).map((g) => Object.assign({}, g, { series: g.series.map((q) => Object.assign({}, q, { charge_kg: null })) }));
    const r = calcul(corps, RETOUR, { plus: { mesure: 'reps', equipement: 'poids_du_corps', objectif: 'muscle', lestPossible: false, zone: undefined } });
    expect(r.consigne.etat).not.toBe('silence');
    expect(marque(r)).toBe(true);
  });
  test('un exercice absent pendant que l’entraînement continuait, puis un arrêt court : son absence entière compte (la même lecture que la dose)', () => {
    // L'exercice n'a plus été fait depuis 130 jours ; la personne, elle, s'est arrêtée 35 jours.
    const pr = Object.assign({}, options().prudence, { douceArret: { avant: plusJours(RETOUR, -35), retour: null } });
    const r = calcul(avant(130), RETOUR, { plus: { prudence: pr } });
    expect(marque(r)).toBe(true);
    // Le même arrêt, pour un exercice qui se pratiquait encore : 35 jours, pas de marque.
    expect(marque(calcul(avant(35), RETOUR, { plus: { prudence: pr } }))).toBe(false);
  });
});

describe('`Moteur.consigneDuRetourEnSeries` : la part de la semaine allégée, une seule réduction', () => {
  const c = calcul(avant(100), RETOUR).consigne;
  test('DISCRIMINANT — 1, 2, 3, 4, 5 séries prévues donnent 1, 1, 2, 2, 3 : jamais moins d’une, et ce sont les nombres de `seriesAllegees`', () => {
    const garde = (n) => { const k = M.consigneDuRetourEnSeries(c, n); return k.retourSeries ? k.retourSeries.series : n; };
    expect([1, 2, 3, 4, 5].map(garde)).toEqual([1, 1, 2, 2, 3]);
    expect([1, 2, 3, 4, 5].map(garde)).toEqual([1, 2, 3, 4, 5].map((n) => M.seriesAllegees(n)));
  });
  test('la consigne garde sa charge et ses reps, perd sa ligne haute, et ne couvre que les séries gardées', () => {
    const k = M.consigneDuRetourEnSeries(Object.assign({}, c, { haut: { charge: 82.5, vise: 6, k: 1 } }), 4);
    expect([k.ligne, k.haut, k.n, k.couvre, k.retourSeries]).toEqual([c.ligne, null, 2, 2, { series: 2, routine: 4 }]);
  });
  test('rien à retirer (une série, ou hors routine) : la consigne ne change pas', () => {
    expect(M.consigneDuRetourEnSeries(c, 1)).toBe(c);
    expect(M.consigneDuRetourEnSeries(c, null)).toBe(c);
  });
  test('sans la marque, en semaine allégée ou sous « alléger » : la fonction ne touche à rien', () => {
    const sans = calcul(avant(56), RETOUR).consigne;
    expect(M.consigneDuRetourEnSeries(sans, 4)).toBe(sans);
    const allegee = M.consigneAllegee(c, 4, false, null, true, 2.5);
    expect(M.consigneDuRetourEnSeries(allegee, 4)).toBe(allegee);
    expect(allegee.allegee.series).toBe(2);   // la semaine allégée garde déjà 2 séries sur 4 : pas 60 % de 60 %
    const alleger = Object.assign({}, c, { alleger: { mode: 'serie', routine: 4, series: 3 }, n: 3, couvre: 3 });
    expect(M.consigneDuRetourEnSeries(alleger, 4)).toBe(alleger);
  });
});

describe('le plan : les lignes en trop partent à la création, les invariants tiennent, le « Pourquoi » le dit', () => {
  const CAT = { x: { slug: 'x', nom: 'X', equipement: 'barre', charge: 'barre', mesure: 'charge_reps', prim: ['pectoraux'], sec: [], muscles_primaires: ['pectoraux'], muscles_secondaires: [], muscles_stabilisateurs: [] } };
  const plan = (r, o) => {
    let n = 0;
    const id = () => 's' + (++n);
    let se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: id }), 'x', id, { series: (o && o.series) || 4 });
    se = Object.assign({}, se, { exercices: se.exercices.map((x) => Object.assign({}, x, { routine_exercise_id: 're-x' })) });
    const e = { seance: { id: 'S', debut: midi(RETOUR), edition: false, exercices: se.exercices }, consignes: { x: r }, precedents: {}, catalogue: CAT, paris: [], suites: {},
      reglage: 'normal', objectif: 'muscle', debutant: false, prudence: options().prudence,
      escalier: Object.assign({ cartes: [], compteurs: [], noms: { x: 'X' }, seriesRoutine: { x: (o && o.series) || 4 }, marches: [] }, (o && o.escalier) || {}) };
    const p = T.planDeSeance(e);
    return { p, x: p.exercices[0], erreurs: T.verifierPlan(p, e).erreurs, se, e };
  };
  test('DISCRIMINANT — 4 séries dans la routine : la consigne en couvre 2, les 2 autres sont à retirer, aucun invariant ne casse', () => {
    const v = plan(calcul(avant(100), RETOUR));
    expect(v.erreurs).toEqual([]);
    expect([v.x.consigne.n, v.x.consigne.couvre, v.x.consigne.retourSeries]).toEqual([2, 2, { series: 2, routine: 4 }]);
    // Les lignes parties pour une reprise le disent : l'app note le geste du coach (`reprise_series`).
    expect(T.lignesARetirer(v.p)).toEqual([{ iExo: 0, iSerie: 3, reprise: true }, { iExo: 0, iSerie: 2, reprise: true }]);
  });
  test('I19 amendé : une seconde règle de séries sur la même consigne, un compte faux ou une consigne marquée qui garde tout se voient', () => {
    const v = plan(calcul(avant(100), RETOUR));
    const tordu = (f) => { const p = JSON.parse(JSON.stringify(v.p)); f(p.exercices[0].consigne); return T.verifierPlan(p, v.e).erreurs.filter((m) => /^I19/.test(m)); };
    expect(tordu((k) => { k.serieDePlus = { routine: 4, series: 5 }; }).join(' ')).toMatch(/une autre règle de séries/);
    expect(tordu((k) => { k.retourSeries.series = 3; k.n = 3; k.couvre = 3; }).join(' ')).toMatch(/une reprise à 3 série\(s\), pour 2 attendue\(s\) sur 4/);
    expect(tordu((k) => { delete k.retourSeries; }).join(' ')).toMatch(/la reprise devait garder 2 série\(s\) sur 4/);
    expect(tordu((k) => { delete k.fondement.retourEnSeries; }).join(' ')).toMatch(/sans le fait sur la consigne/);
  });
  test('une fois les lignes retirées : le plan est propre, et le « Pourquoi » dit « pour ta reprise, cette séance en garde 2 », sans durée ni absence', () => {
    const r = calcul(avant(100), RETOUR), v = plan(r);
    let se = v.se;
    T.lignesARetirer(v.p).forEach((l) => { se = S.retirerSerie(se, l.iExo, l.iSerie); });
    const e = Object.assign({}, v.e, { seance: Object.assign({}, v.e.seance, { exercices: se.exercices }) });
    const p = T.planDeSeance(e);
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
    expect(T.lignesARetirer(p)).toEqual([]);
    expect(p.exercices[0].pourquoi.series).toBe('Ta routine compte 4 séries pour cet exercice\u00a0; pour ta reprise, cette séance en garde 2.');
    expect(p.exercices[0].pourquoi.series).not.toMatch(/jour|semaine|mois|absen|pause|%/);
  });
  test('56 jours, ou sans « Oui » : rien à retirer, la routine entière', () => {
    expect(T.lignesARetirer(plan(calcul(avant(56), RETOUR)).p)).toEqual([]);
    expect(T.lignesARetirer(plan(calcul(avant(100), RETOUR, { depuis: null })).p)).toEqual([]);
  });
  test('une seule réduction : « une série de moins » de la sèche en cours ne s’ajoute pas ce jour-là (le même décor, sans reprise, la porte)', () => {
    const seche = { serieDeMoins: { active: true }, prioritaires: [] };
    const sans = plan(calcul(avant(56), RETOUR), { escalier: seche });
    expect(sans.x.consigne.serieDeMoins).toEqual({ routine: 4, series: 3 });
    const v = plan(calcul(avant(100), RETOUR), { escalier: seche });
    expect([v.x.consigne.serieDeMoins, v.x.consigne.retourSeries]).toEqual([undefined, { series: 2, routine: 4 }]);
    expect(T.lignesAEnlever(v.p)).toEqual([]);
    expect(v.erreurs).toEqual([]);
  });
  test('une série validée ne part jamais ; une ligne rajoutée ensuite (« + Série ») ne casse aucun invariant', () => {
    const r = calcul(avant(100), RETOUR), v = plan(r);
    const avecSeries = (se) => { const e = Object.assign({}, v.e, { seance: Object.assign({}, v.e.seance, { exercices: se.exercices }) }); const p = T.planDeSeance(e); return { p, erreurs: T.verifierPlan(p, e).erreurs }; };
    // Trois séries déjà faites sur quatre : seule la quatrième, pas faite, part.
    const faites = Object.assign({}, v.se, { exercices: v.se.exercices.map((x) => Object.assign({}, x, { series: x.series.map((q, k) => (k < 3
      ? Object.assign({}, q, { charge_kg: r.consigne.ligne.charge, reps: r.consigne.ligne.vise, validee_a: midi(RETOUR) }) : q)) })) });
    const f = avecSeries(faites);
    expect(T.lignesARetirer(f.p).map((l) => l.iSerie)).toEqual([3]);
    expect(f.erreurs).toEqual([]);
    // La coupe faite (2 lignes), la personne en rajoute une : elle reste hors de la consigne, sans erreur.
    let se = v.se;
    T.lignesARetirer(v.p).forEach((l) => { se = S.retirerSerie(se, l.iExo, l.iSerie); });
    se = S.ajouterSerie(se, 0, 'plus-1');
    const a = avecSeries(se);
    expect(a.p.exercices[0].lignes.map((l) => l.role)).toEqual(['ligne', 'ligne', 'hors']);
    expect(a.erreurs).toEqual([]);
  });
});

describe('l’app, à la création de la séance : les lignes partent et le geste du coach est noté', () => {
  const fs = require('fs'), path = require('path'), vm = require('vm');
  const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
  const extraire = (nom) => {
    const m = APP.match(new RegExp('^  (async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm'));
    if (!m) throw new Error('introuvable : ' + nom);
    return m[0];
  };
  const CAT = { x: { slug: 'x', nom: 'X', equipement: 'barre', charge: 'barre', mesure: 'charge_reps', prim: ['pectoraux'], sec: [], muscles_primaires: ['pectoraux'], muscles_secondaires: [], muscles_stabilisateurs: [] } };
  const bac = (r, series) => {
    let n = 0;
    const id = () => 's' + (++n);
    let se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: id }), 'x', id, { series });
    se = Object.assign({}, se, { exercices: se.exercices.map((x) => Object.assign({}, x, { routine_exercise_id: 're-x' })) });
    const entree = () => ({ seance: { id: 'S', debut: midi(RETOUR), edition: false, exercices: ctx.seance.exercices, gestes: ctx.seance.gestes }, consignes: { x: r }, precedents: {}, catalogue: CAT,
      paris: [], suites: {}, reglage: 'normal', objectif: 'muscle', debutant: false, prudence: options().prudence,
      escalier: { cartes: [], compteurs: [], noms: { x: 'X' }, seriesRoutine: { x: series }, marches: [] } });
    const ctx = { seance: se, Plan: T, Seance: S, gestes: 0, enEdition: () => false, entree, planActuel: () => T.planDeSeance(entree()), apresGeste: async () => { ctx.gestes++; } };
    vm.createContext(ctx);
    ['retirerLesLignesDuCoach', 'appliquerAllegee'].forEach((nom) => vm.runInContext(extraire(nom), ctx));
    return ctx;
  };
  test('DISCRIMINANT — 5 séries dans la routine : 3 restent, UN geste `reprise_series`, le plan est propre ; rejoué, rien ne bouge', async () => {
    const b = bac(calcul(avant(100), RETOUR), 5);
    await vm.runInContext('appliquerAllegee()', b);
    expect(b.seance.exercices[0].series).toHaveLength(3);
    expect(b.seance.gestes).toEqual([{ geste: 'reprise_series', slug: 'x' }]);
    expect(T.verifierPlan(b.planActuel(), b.entree()).erreurs).toEqual([]);
    await vm.runInContext('appliquerAllegee()', b);
    expect([b.seance.exercices[0].series.length, b.seance.gestes.length, b.gestes]).toEqual([3, 1, 1]);
  });
  test('sans reprise : aucune ligne ne part, aucun geste', async () => {
    const b = bac(calcul(avant(56), RETOUR), 5);
    await vm.runInContext('appliquerAllegee()', b);
    expect([b.seance.exercices[0].series.length, (b.seance.gestes || []).length, b.gestes]).toEqual([5, 0, 0]);
  });
});

describe('le geste du coach et ses lecteurs', () => {
  test('`reprise_series` est un geste de séance (un slug, rien d’autre) ; un geste inconnu ne s’écrit pas', () => {
    const se = S.noterGeste({ gestes: [] }, { geste: 'reprise_series', slug: 'x', n: 2 });
    expect(se.gestes).toEqual([{ geste: 'reprise_series', slug: 'x' }]);
    expect(S.noterGeste({ gestes: [] }, { geste: 'reprise_series' }).gestes).toEqual([]);
  });
  test('l’app : les lignes partent par UNE fonction, qui note le geste une fois par exercice ; « alléger » ne retire que sur son exercice ; le remplaçant hérite de la routine', () => {
    const APP = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8');
    expect(APP).not.toMatch(/aRetirer\.forEach\(function \(r\) \{ seance = Seance\.retirerSerie/);
    expect(APP.match(/retirerLesLignesDuCoach\(aRetirer\);/g)).toHaveLength(2);   // à l'ouverture (ou à la carte acceptée) et pour un exercice ajouté
    expect(APP).toMatch(/if \(r\.reprise === true && exo && !notes\[r\.iExo\]\) \{\s+notes\[r\.iExo\] = true;\s+seance = Seance\.noterGeste\(seance, \{ geste: 'reprise_series', slug: exo\.exercise_slug \}\);/);
    expect(APP).toMatch(/if \(seance && acceptee && alleger\) await appliquerAllegee\(iExo\);/);
    expect(APP).toMatch(/\(\(p\.allegee && x\.consigne\.allegee\) \|\| x\.consigne\.retourSeries\)\) return;/);
  });
});

describe('la carte de l’accueil : la phrase des séries suit la table', () => {
  const dit = (jours) => M.invitationDeReprise(M.coupureDuRetour([midi(plusJours(RETOUR, -jours))], midi(RETOUR))).fait;
  test('au-delà de douze semaines seulement : « Ta première séance compte aussi moins de séries. », après le départ plus léger', () => {
    expect(dit(84)).not.toMatch(/moins de séries/);
    expect(dit(85)).toMatch(/^Aux exercices avec une charge, je pars plus léger qu’avant\. Ta première séance compte aussi moins de séries\. /);
    expect(dit(400)).toMatch(/Ta première séance compte aussi moins de séries\./);
  });
  test('ni la durée ni l’absence, aucun pourcentage', () => {
    expect(dit(120)).not.toMatch(/\d|%|absen|pause|semaines|mois/);
  });
});
