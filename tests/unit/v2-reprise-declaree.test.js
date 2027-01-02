/** @jest-environment node */
//
// 30/12/2026 — LA REPRISE DÉCLARÉE (specs/deltas/2026-12-30-reprise-declaree.md, maquette validée le 30/12) : « Tu t'entraînes en ce moment ? » à l'inscription. « Non » : la première fois de
// chaque exercice, une charge facile au choix et moins de séries ; la fois d'après, tout. Séances SYNTHÉTIQUES.
process.env.TZ = 'Europe/Paris';
['modele', 'palier', 'profil', 'periode', 'generateur', 'autre-sport'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js');
const P = require('../../v2/js/profil.js');
const Q = require('../../v2/js/questionnaire.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
const sain = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ');
const fiche = (equipement, extra) => Object.assign({ slug: 'x', nom: 'Exercice', equipement, mesure: 'charge_reps', charge: 'externe', muscles_primaires: ['pectoraux'], muscles_secondaires: [] }, extra || {});
let n = 0; const id = () => 'q' + (++n);
const JOUR1 = '2027-01-05T17:00:00.000Z', JOUR2 = '2027-01-12T17:00:00.000Z';
const MUETTE = { etat: 'silence', raison: 'premiere_fois', fondement: {} };
// Une séance d'un exercice : `faites` = [charge, reps, ressenti] déjà validées, `k` lignes en tout.
const entree = (f, o) => {
  const c = Object.assign({ k: 3, base: 3, reps: 10, faites: [], consigne: MUETTE, retour: true, debut: JOUR1 }, o || {});
  let se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: id }), 'x', id, { series: c.k, reps_visees: c.reps });
  se = Object.assign({}, se, { exercices: se.exercices.map((x) => Object.assign({}, x, { series: x.series.map((s, i) => !c.faites[i] ? s
    : Object.assign({}, s, { charge_kg: c.faites[i][0], reps: c.faites[i][1], ressenti: c.faites[i][2] || null, validee_a: c.debut })) })) });
  return Object.assign({ seance: { id: 'S', debut: c.debut, edition: false, exercices: se.exercices }, consignes: { x: { consigne: c.consigne, pas: 5 } },
    catalogue: { x: f }, paris: [], suites: {}, debutant: false, premiersRetours: c.retour ? { x: true } : null, escalier: { seriesRoutine: { x: c.base } } }, c.plus || {});
};
const jouer = (f, o) => { const e = entree(f, o), p = T.planDeSeance(e); return { p, x: p.exercices[0], erreurs: T.verifierPlan(p, e).erreurs, retirees: T.lignesARetirer(p) }; };

describe('la question, sous l’expérience', () => {
  const vue = (rep, o) => Q.vueDe(Q.ANCIENNETE, Object.assign({ rep, court: true, blocs: Q.blocsDInscription({ depuis: rep.depuis }) }, o || {}));
  const bloc = (v) => v.blocs.filter((b) => b.cle === 'enCeMoment')[0];
  test('⚠️ DISCRIMINANT — à partir d’un an, avant l’import ; jamais à qui commence, a moins d’un an, a déjà des séances ou refait son programme', () => {
    const v = vue({ depuis: '1_a_3_ans', enCeMoment: null });
    expect(sain(bloc(v).titre)).toBe('Tu t’entraînes en ce moment ?');
    expect(bloc(v).options.map((o) => o.libelle)).toEqual(['Oui, même pas régulièrement', 'Non, en pause depuis 3 mois ou plus']);
    expect(v.blocs.map((b) => b.cle)).toEqual(['depuis', 'enCeMoment', 'importer']);
    expect([vue({ depuis: Q.COMMENCE }), vue({ depuis: 'moins_1_an' }), vue({ depuis: null }), vue({ depuis: '1_a_3_ans' }, { aDesSeances: true }), vue({ depuis: '1_a_3_ans' }, { refaire: true })].map(bloc)).toEqual([undefined, undefined, undefined, undefined, undefined]);
  });
  test('« Non » dit ce qui suit, et seulement « Non »', () => {
    const note = (r) => vue({ depuis: 'plus_5_ans', enCeMoment: r }).blocs.filter((b) => b.type === 'note').map((b) => b.texte);
    expect([note('non'), note('oui'), note(null)]).toEqual([['Je te ferai partir de facile, puis on montera ensemble.'], [], []]);
  });
  test('⚠️ facultative : « Continuer » ne l’attend pas ; la même puce la retire ; « Je commence » l’efface', () => {
    const rep = Q.appliquerChoix({ depuis: '3_a_5_ans' }, 'enCeMoment', 'non');
    expect(Q.ecranPret(Q.ANCIENNETE, { depuis: '3_a_5_ans' }, true)).toBe(true);
    expect(rep.enCeMoment).toBe('non');
    expect(Q.appliquerChoix(rep, 'enCeMoment', 'non').enCeMoment).toBeNull();
    expect(Q.appliquerChoix(rep, 'depuis', Q.COMMENCE).enCeMoment).toBeNull();
    expect(Q.appliquerChoix(rep, 'depuis', '1_a_3_ans').enCeMoment).toBe('non');
  });
  test('⚠️ DISCRIMINANT — elle s’écrit à côté des autres cartes, sans les effacer ; sans réponse, rien ne s’écrit', () => {
    const profil = { cartes_semaine: { inscription: { ou: 'essentiel' }, reprises_douces: {} } };
    const ecrit = (r, p) => Q.champsDeLEcran(Q.ANCIENNETE, { depuis: '1_a_3_ans', anciennete: '1_a_3_ans', enCeMoment: r }, p || profil, { court: true, jour: '2027-01-02', maintenant: new Date(JOUR1) }).champs.cartes_semaine;
    expect(ecrit('non')).toEqual({ inscription: { ou: 'essentiel' }, reprises_douces: {}, en_ce_moment: { r: 'non', le: '2027-01-02' } });
    expect(ecrit(null)).toBeUndefined();
    const avec = { cartes_semaine: ecrit('non') };
    expect(ecrit('non', avec)).toBeUndefined();
    expect(P.enCeMomentDe({ cartes_semaine: ecrit(null, avec) })).toBeNull();
    expect(Q.reponsesInitiales(avec, {}).enCeMoment).toBe('non');
  });
  test('« Une série récente ? » ne se demande plus après « Non », et une série déjà tapée ne sert plus', () => {
    const voit = (r) => Q.ecransVisibles({ depuis: '1_a_3_ans', enCeMoment: r }).indexOf(Q.RECENTE) >= 0;
    expect([voit(null), voit('oui'), voit('non')]).toEqual([true, true, false]);
    const cle = Q.RECENTES[0].cle, rep = {}; rep['rec_' + cle + '_kg'] = 80; rep['rec_' + cle + '_reps'] = 8;
    expect([Q.seriesRecentes(rep).length, Q.seriesRecentes(Object.assign({ enCeMoment: 'non' }, rep)).length]).toEqual([1, 0]);
  });
});

describe('à qui la règle s’applique (`Profil.reprendSansHistoire`)', () => {
  const profil = (o) => Object.assign({ anciennete: '3_a_5_ans', intention: 'progresser', cartes_semaine: { en_ce_moment: { r: 'non', le: '2027-01-02' } } }, o || {});
  const debut = (j) => [new Date(Date.parse(JOUR1) - j * 864e5).toISOString()];
  test('⚠️ DISCRIMINANT — « Non » sans histoire dans l’app : oui. Une histoire de plus de quatre semaines (un import, ou l’app elle-même) passe devant', () => {
    expect([P.reprendSansHistoire(profil(), [], JOUR1), P.reprendSansHistoire(profil(), debut(10), JOUR1), P.reprendSansHistoire(profil(), debut(200), JOUR1)]).toEqual([true, true, false]);
  });
  test('« Oui », pas de réponse, un débutant, « Juste un carnet », une séance d’avant la réponse : non', () => {
    expect([profil({ cartes_semaine: { en_ce_moment: { r: 'oui', le: '2027-01-02' } } }), profil({ cartes_semaine: {} }), profil({ anciennete: 'moins_1_an' }), profil({ intention: 'entretien' }),
      profil({ cartes_semaine: { en_ce_moment: { r: 'non', le: '2027-01-06' } } })].map((p) => P.reprendSansHistoire(p, [], JOUR1))).toEqual([false, false, false, false, false]);
  });
});

describe('la première fois de l’exercice : une charge facile', () => {
  test('⚠️ DISCRIMINANT — à la barre aussi, sans être débutant ; sans la réponse, « Ta charge habituelle ? » comme avant', () => {
    const { x, erreurs } = jouer(fiche('barre')), l = x.calage.libelles;
    expect([l.titre, l.question, l.pour, l.passer].map(sain)).toEqual(['Essai 1 : 10 reps faciles', 'Prends une charge qui te semble facile.', 'Dans le doute, plus légère. Tape-la dans la case KG, je pars de là.', 'Je ne sais pas : 20 kg']);
    expect(x.calage.mode).not.toBe('debutant');
    expect(erreurs).toEqual([]);
    expect(sain(jouer(fiche('barre'), { retour: false }).x.calage.libelles.question)).toBe('Ta charge habituelle ?');
  });
  test('⚠️ la charge facile se prend telle quelle à la barre (jamais un cran sous elle)', () => {
    const { x, erreurs } = jouer(fiche('barre'), { plus: { habituelles: { x: 45 } } });
    expect(x.calage.suivante.charge).toBe(45);
    expect(erreurs).toEqual([]);
    expect(jouer(fiche('barre'), { retour: false, plus: { habituelles: { x: 45 } } }).x.calage.suivante.charge).toBe(42.5);
  });
  test('⚠️ DISCRIMINANT — ce jour-là, « 3 à 5 » garde la charge ; « 6 à 9 » monte encore, moins fort ; « 0 » ou des reps manquées, comme toujours', () => {
    const suite = (ressenti, reps, retour) => jouer(fiche('barre'), { k: 4, base: 6, retour: retour !== false, faites: [[45, reps || 10, ressenti]] }).x.calage.suivante.charge;
    expect([suite('reste_3_5'), suite('reste_3_5', 10, false)]).toEqual([45, 50]);
    // « 2 », « 1 » ou « 0 » en réserve ne montent jamais plus que « 3 à 5 » (sans la réponse, « 2 » monte d'un cran) ; reps au-dessus de la zone, comme toujours.
    ['reste_2', 'reste_1', 'reste_0'].forEach((r) => [10, 12].forEach((n) => expect([r, n, suite(r, n)]).toEqual([r, n, 45])));
    expect(suite('reste_2', 10, false)).toBe(47.5);
    expect(suite(null, 12)).toBe(suite(null, 12, false));
    // 02/01/2027 : 16 reps pour 10 montent encore, mais moins fort qu'un autre jour (`SAUT_DU_RETOUR`).
    expect([suite('reste_2', 16), suite('reste_2', 16, false)]).toEqual([47.5, 55]);
    expect(suite('reste_6_9')).toBeGreaterThan(45);
    expect(suite('reste_1', 5)).toBe(suite('reste_1', 5, false));
  });
});

// 02/01/2027 (specs/deltas/2027-01-02-montee-du-retour.md, choix d'Aurélien) : ce jour-là, la montée s'arrête à +10 %, +20 % après « 10 ou + ».
describe('la première fois de l’exercice : on monte moins vite', () => {
  const suite = (eq, kg, ressenti, reps, retour) => {
    const r = jouer(fiche(eq), { k: 4, base: 6, retour: retour !== false, faites: [[kg, reps || 10, ressenti]] });
    expect([eq, kg, ressenti, r.erreurs]).toEqual([eq, kg, ressenti, []]);
    return r.x.calage;
  };
  test('⚠️ DISCRIMINANT — 70 kg × 10 : « 6 à 9 » donne 75 au lieu de 87,5, « 10 ou + » 82,5 ; sans la réponse, rien ne change', () => {
    const c = (...a) => suite('barre', ...a).suivante.charge;
    expect([c(70, 'reste_6_9'), c(70, 'reste_10_plus')]).toEqual([75, 82.5]);
    expect([c(70, 'reste_6_9', 10, false), c(70, 'reste_10_plus', 10, false)]).toEqual([87.5, 90]);
  });
  test('⚠️ plus facile ne monte jamais moins ; jamais plus de 20 %', () => {
    ['barre', 'haltere', 'machine', 'poulie'].forEach((eq) => [10, 20, 30, 45, 70, 120].filter((kg) => eq !== 'barre' || kg >= 20).forEach((kg) => {
      const s = ['reste_3_5', 'reste_6_9', 'reste_10_plus'].map((r) => suite(eq, kg, r).suivante.charge);
      expect([eq, kg, s[0] <= s[1] && s[1] <= s[2], s[1] <= kg * 1.1 + 1e-9, s[2] <= kg * 1.2 + 1e-9]).toEqual([eq, kg, true, true, true]);
    }));
  });
  test('⚠️ DISCRIMINANT — le cran d’après est trop loin : la charge se garde, et la raison le dit', () => {
    const l = suite('machine', 20, 'reste_6_9');
    expect([l.suivante.charge, l.suivante.reps, sain(l.libelles.pourquoi), l.libelles.court]).toEqual([20, 10, '20 kg × 10, 6 à 9 en réserve : pour ton retour, je garde cette charge.', 'Pour ton retour, je garde cette charge.']);
    expect(suite('machine', 20, 'reste_6_9', 10, false).suivante.charge).toBeGreaterThan(20);
    expect(suite('machine', 20, 'reste_3_5').libelles.court).toBe('Je garde cette charge.');
  });
  test('sans effort noté, des reps bien au-dessus : +10 % au plus, jamais plus que « 6 à 9 »', () => {
    expect([suite('barre', 70, null, 16).suivante.charge, suite('machine', 20, null, 12).suivante.charge]).toEqual([75, 20]);
  });
  test('⚠️ DISCRIMINANT (R281-1) — une charge plus lourde ratée juste avant : jamais plus lourd qu’un autre jour', () => {
    const c = (retour) => M.calagePremiereFois({ retour, equipement: 'barre', reps: 5, debutant: false, habituelle: 37.5, series: [{ charge: 37.5, reps: 1, ressenti: 'reste_0' }, { charge: 32.5, reps: 25, ressenti: 'reste_6_9' }] }).suivante.charge;
    expect([c(false), c(true)]).toEqual([32.5, 32.5]);
    // Toutes les charges, reps et réponses, avec et sans raté plus lourd.
    ['barre', 'haltere', 'machine', 'poulie'].forEach((equipement) => [20, 32.5, 50, 80].forEach((kg) => [null, 1.05, 1.15, 1.4].forEach((rate) => [5, 10, 12].forEach((reps) => [reps, reps + 2, reps + 8].forEach((faites) =>
      [null, 'reste_2', 'reste_3_5', 'reste_6_9', 'reste_10_plus'].forEach((ressenti) => {
        const e = { equipement, reps, debutant: false, habituelle: kg, series: (rate ? [{ charge: kg * rate, reps: 1, ressenti: 'reste_0' }] : []).concat([{ charge: kg, reps: faites, ressenti }]) };
        const lourd = (q) => M.calagePremiereFois(Object.assign({ retour: q }, e)).suivante.charge;
        expect([e, lourd(true) <= lourd(false) + 1e-9]).toEqual([e, true]);
      }))))));
  });
  test('un lest garde son plafond à lui, corps compris', () => {
    const o = { equipement: 'lest', corps: 80, reps: 8, debutant: false, habituelle: 5, series: [{ charge: 5, reps: 8, ressenti: 'reste_10_plus' }] };
    expect(M.calagePremiereFois(Object.assign({ retour: true }, o)).suivante.charge).toBe(M.calagePremiereFois(o).suivante.charge);
  });
  test('une charge plus lourde déjà tenue ce jour-là se reprend : la garde ne la refuse pas', () => {
    const r = jouer(fiche('barre'), { k: 5, base: 9, faites: [[100, 10, 'reste_3_5'], [102.5, 5, 'reste_0'], [60, 10, 'reste_10_plus']] });
    expect([r.x.calage.suivante.charge, r.erreurs]).toEqual([100, []]);
  });
  test('⚠️ I73 — une montée plus forte ce jour-là est refusée', () => {
    const e = entree(fiche('barre'), { k: 4, base: 6, faites: [[70, 10, 'reste_10_plus']] }), p = T.planDeSeance(e);
    p.exercices[0].calage.suivante.charge = 87.5;
    expect(T.verifierPlan(p, e).erreurs.filter((m) => /le jour du retour/.test(m)).length).toBe(1);
  });
});

describe('la première fois de l’exercice : moins de séries', () => {
  const restent = (base, o) => { const r = jouer(fiche('barre'), Object.assign({ k: base, base }, o || {})); expect(r.erreurs).toEqual([]); return base - r.retirees.length; };
  test('⚠️ DISCRIMINANT — la part de la semaine allégée, jamais moins de 2 quand la charge se cherche', () => {
    expect([1, 2, 3, 4, 5, 6].map((b) => restent(b))).toEqual([1, 2, 2, 2, 3, 4]);
    expect([3, 5].map((b) => restent(b, { retour: false }))).toEqual([3, 5]);
  });
  test('ce sont les dernières lignes qui partent, et le geste du coach se note (`reprise`)', () => {
    expect(jouer(fiche('barre'), { k: 4, base: 4 }).retirees).toEqual([{ iExo: 0, iSerie: 3, reprise: true }, { iExo: 0, iSerie: 2, reprise: true }]);
  });
  test('une série validée ne part jamais ; les lignes déjà retirées, rien de plus', () => {
    expect(jouer(fiche('barre'), { k: 3, base: 3, faites: [[45, 10, 'reste_3_5'], [45, 10, 'reste_3_5'], [45, 10, 'reste_3_5']] }).retirees).toEqual([]);
    expect(jouer(fiche('barre'), { k: 2, base: 3 }).retirees).toEqual([]);
  });
  test('au poids du corps, la même part (rien ne se cherche : 2 → 1)', () => {
    const corps = fiche('poids_du_corps', { mesure: 'reps' });
    const r = (b) => { const q = jouer(corps, { k: b, base: b }); expect(q.erreurs).toEqual([]); return b - q.retirees.length; };
    expect([r(2), r(3)]).toEqual([1, 2]);
  });
  test('une charge écrite dans sa routine : elle ne se cherche pas, la même part', () => {
    const c = { etat: 'depart_routine', ligne: { charge: 60, vise: 8 }, haut: null, n: 3, fondement: { departRoutine: { charge: 60, reps: 8 } } };
    expect(jouer(fiche('barre'), { consigne: c, reps: 8 }).x.consigne.retourSeries).toEqual({ series: 2, routine: 3 });
  });
  test('jamais pour un exercice déjà fait ou une recherche rouverte', () => {
    const c = (fondement) => M.premierRetour({ etat: 'silence', raison: 'premiere_fois', fondement }, true).fondement.premierRetour;
    expect([c({}), c({ rouvert: { charge: 45 } }), c({ dejaFait: { date: JOUR1 } }), c({ zeroRep: { charge: 60 } }), c({ barreRevenue: true })]).toEqual([{ plancher: 2 }, undefined, undefined, undefined, undefined]);
    expect(M.premierRetour({ etat: 'tenir', ligne: { charge: 60, vise: 8 }, fondement: {} }, true).fondement.premierRetour).toBeUndefined();
  });
  test('⚠️ I19 — sans la réponse, une consigne marquée est refusée', () => {
    const e = entree(fiche('barre')), p = T.planDeSeance(e);
    expect(T.verifierPlan(p, Object.assign({}, e, { premiersRetours: null })).erreurs.filter((m) => /I19/.test(m)).length).toBeGreaterThan(0);
  });
  test('« Un essai de plus » ne rend pas la série enlevée', () => {
    const fini = [[45, 10, 'reste_10_plus'], [60, 10, 'reste_6_9']];
    expect(jouer(fiche('barre'), { k: 2, base: 3, retour: false, faites: fini }).x.calage.essaiPropose).not.toBeNull();
    const r = jouer(fiche('barre'), { k: 2, base: 3, faites: fini });
    expect([r.x.calage.finie, r.x.calage.essaiPropose, r.erreurs]).toEqual([true, null, []]);
  });
  test('le « Pourquoi ? » dit pourquoi il y en a moins', () => {
    const exos = entree(fiche('barre'), { k: 2, base: 3 });
    exos.seance.exercices[0].routine_exercise_id = 'L';
    expect(sain(T.planDeSeance(exos).exercices[0].pourquoi.series)).toBe('Ta routine compte 3 séries pour cet exercice ; pour ta reprise, cette séance en garde 2.');
  });
});

describe('les deux premières séances, à la suite', () => {
  test('⚠️ DISCRIMINANT — « 3 à 5 » au jour 1 garde la charge ; au jour 2, toutes les séries et la recherche ordinaire repart de là', () => {
    const jour1 = [[45, 10, 'reste_3_5'], [45, 10, 'reste_3_5']];
    const fin1 = jouer(fiche('barre'), { k: 2, base: 3, faites: jour1 });
    expect([fin1.x.calage.finie, fin1.x.calage.issue.etat, fin1.erreurs]).toEqual([true, 'pas_encore', []]);
    const groupe = { seance: { id: 'A', debut: JOUR1, routine_id: 'R', gestes: [{ geste: 'calage_question', slug: 'x', vise: 10 }, { geste: 'reprise_series', slug: 'x' }] },
      series: jour1.map(([kg, r, e], k) => ({ id: 'a' + k, session_id: 'A', exercise_slug: 'x', rang: k + 1, type_serie: 'travail', charge_kg: kg, reps: r, ressenti: e, validee_a: JOUR1 })) };
    const c2 = M.consigneDExercice([groupe], {}, JOUR2, { slug: 'x', mesure: 'charge_reps', equipement: 'barre', reglage: 'normal', intention: 'progresser', edition: false, objectif: 'muscle', debutant: false,
      anciennete: '3_a_5_ans', seancesSousConsigne: ['A'] }).consigne;
    expect(c2.fondement.rouvert).toMatchObject({ verdict: 'trop_legere', charge: 45 });
    const j2 = jouer(fiche('barre'), { debut: JOUR2, consigne: c2 });
    expect([j2.retirees, j2.erreurs]).toEqual([[], []]);
    expect(j2.x.calage.suivante.charge).toBeGreaterThan(45);
    const apres = jouer(fiche('barre'), { debut: JOUR2, consigne: c2, faites: [[j2.x.calage.suivante.charge, 10, 'reste_3_5']] });
    expect(apres.x.calage.suivante.charge).toBeGreaterThan(j2.x.calage.suivante.charge);
  });
});
