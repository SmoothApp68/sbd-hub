/** @jest-environment node */
//
// 23/12/2026 (seconde relecture : CTD-4, CHA-7, SEQ-7, CTD-5) — quatre endroits où l'écran disait autre chose que la règle.
process.env.TZ = 'Europe/Paris';
global.self = global;
['modele', 'palier', 'profil', 'periode', 'generateur', 'moteur', 'plan', 'seance', 'semaine', 'poids', 'reco', 'autre-sport', 'ma-priorite', 'questionnaire'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = global.THMoteur, T = global.THPlan, S = global.THSeance, P = global.THProfil, R = global.THReco, Q = global.THQuestionnaire;

let n = 0;
const id = () => 'q' + (++n);
const ch = (se, i) => se.exercices[i].series.filter((s) => s.type_serie === 'echauffement');
const CAT = {
  squat_barre: { equipement: 'barre', muscles_primaires: ['quadriceps'], muscles_secondaires: ['fessiers', 'lombaires'], mesure: 'charge_reps' },
  presse: { equipement: 'machine', muscles_primaires: ['quadriceps'], muscles_secondaires: ['fessiers', 'ischios'], mesure: 'charge_reps' },
  hack: { equipement: 'machine', muscles_primaires: ['quadriceps'], muscles_secondaires: ['fessiers', 'ischios'], mesure: 'charge_reps' }
};
const consigne = (charge, vise) => ({ consigne: { etat: 'garde', ligne: { charge, vise }, haut: null, n: 3, fondement: {} }, pas: 5 });
const planDe = (se, extra) => {
  const e = Object.assign({ seance: { id: 'S', debut: '2026-12-23T10:00:00+01:00', edition: false, exercices: se.exercices, gestes: se.gestes || [] },
    catalogue: CAT, paris: [], suites: {}, debutant: false, habituelles: {} }, extra);
  const p = T.planDeSeance(e);
  return { p, x: p.exercices, err: T.verifierPlan(p, e).erreurs.filter((m) => /^I(24[4-9]|250|323|190|7[1-5])/.test(m)) };
};
const seance = (slug, o) => S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: id }), slug, id, Object.assign({ series: 3 }, o));

describe('CTD-4 — le conseil du questionnaire lit le niveau que le coach lit', () => {
  const profil = { objectif: 'muscle', anciennete: 'moins_1_an', debutant_fin: '2026-12-01', seances_par_semaine: 3 };
  const ctx = { aujourdhui: new Date('2026-12-23T12:00:00+01:00') };
  const auProfil = (p) => R.pour('seances', P.profilDuCoach(p), ctx);
  const auQuestionnaire = (p) => R.pour('seances', R.profilDesReponses(Q.reponsesInitiales(p, {})), ctx);

  test('DISCRIMINANT — sorti du coaching de débutant avant un an : « Refaire » conseille comme Mon Profil', () => {
    expect(auProfil(profil).cles).toEqual(auQuestionnaire(profil).cles);
    expect(auQuestionnaire(profil).raison).toBe(auProfil(profil).raison);
    expect(auQuestionnaire(profil).cles).not.toEqual(auQuestionnaire(Object.assign({}, profil, { debutant_fin: null })).cles);
  });
  test('un vrai débutant garde son conseil ; « Je commence » dit il y a des mois ne l’emporte pas sur la sortie', () => {
    const debut = Object.assign({}, profil, { debutant_fin: null });
    expect(auQuestionnaire(debut).cles).toEqual(auProfil(debut).cles);
    const declare = Object.assign({}, profil, { historique_declare: 'debutant' });
    expect(auQuestionnaire(declare).cles).toEqual(auProfil(declare).cles);
  });
  test('la durée changée à l’écran décide ; les colonnes écrites ne changent pas', () => {
    const rep = Q.appliquerChoix(Q.reponsesInitiales(profil, {}), 'depuis', '3_a_5_ans');
    expect(R.profilDesReponses(rep).anciennete).toBe('3_a_5_ans');
    Q.ECRANS.forEach((ecran) => {
      const c = Q.champsDeLEcran(ecran, Q.reponsesInitiales(profil, {}), profil, { pesees: [], jour: '2026-12-23', maintenant: ctx.aujourdhui });
      expect(Object.keys(c.champs)).not.toContain('debutant_fin');
      expect(JSON.stringify(c.champs)).not.toMatch(/debutantFin/);
    });
  });
  test('DISCRIMINANT — « Enchaîner des exercices ? » suit le même niveau', () => {
    const vus = (p) => { const r = Q.reponsesInitiales(p, {}); return Q.ecransVisibles({ aDesSeances: false, objectif: 'muscle', refaire: true, programme: 'construis',
      aDesRoutines: false, depuis: r.depuis, historique: r.historique, anciennete: R.profilDesReponses(r).anciennete }); };
    const declare = Object.assign({}, profil, { historique_declare: 'debutant' });
    expect(vus(declare)).toContain(Q.SUPERSETS);
    expect(vus(Object.assign({}, declare, { debutant_fin: null }))).not.toContain(Q.SUPERSETS);
  });
});

describe('CHA-7 — pendant la recherche de charge, les chauffes suivent les reps que la ligne montre', () => {
  const rouvert = { consigne: { etat: 'silence', raison: 'premiere_fois', fondement: { rouvert: { verdict: 'inconnue', charge: 200, reps: 10, reserve: null, fine: null, tenue: null, echec: null, zone: 'hypertrophie', vise: 11 } } }, pas: 5 };

  test('DISCRIMINANT — presse à 200 kg, séance vide sans reps écrites : une chauffe (avant : cinq)', () => {
    const { x, err } = planDe(seance('presse'), { debutant: true, consignes: { presse: rouvert } });
    expect(x[0].calage.suivante).toMatchObject({ charge: 200, reps: 11 });
    expect(x[0].proposition.lignes).toEqual([[140, 3]]);
    expect(x[0].surDemande.lignes).toEqual([[140, 3]]);
    expect(err).toEqual([]);
  });
  test('DISCRIMINANT — la charge tapée pendant la recherche : la même chauffe', () => {
    const se = S.modifierSerie(seance('presse'), 0, 0, { charge_kg: 200 });
    const { x, err } = planDe(se, { debutant: true, consignes: { presse: rouvert } });
    expect(x[0].surDemande.lignes).toEqual([[140, 3]]);
    expect(err).toEqual([]);
  });
  test('une charge tapée sans aucune rep connue (jamais fait, routine muette) : on ne devine pas, la montée d’avant', () => {
    const jamais = { consigne: { etat: 'silence', raison: 'premiere_fois', fondement: {} }, pas: 5 };
    const se = S.modifierSerie(seance('presse'), 0, 0, { charge_kg: 200 });
    const { x, err } = planDe(se, { consignes: { presse: jamais } });
    expect(x[0].calage.repsDeLaLigne).toBeNull();
    expect(x[0].surDemande.lignes.length).toBeGreaterThan(1);
    expect(err).toEqual([]);
  });
  test('les reps tapées priment ; la barre à 5 reps garde sa montée', () => {
    const se = S.modifierSerie(seance('presse'), 0, 0, { charge_kg: 200, reps: 5 });
    expect(planDe(se, { debutant: true, consignes: { presse: rouvert } }).x[0].surDemande.lignes.length).toBeGreaterThan(1);
  });
  test('I323 lit les mêmes reps : cinq chauffes sur cette ligne sont une erreur', () => {
    const se = seance('presse');
    const e = { seance: { id: 'S', debut: '2026-12-23T10:00:00+01:00', edition: false, exercices: se.exercices, gestes: [] }, catalogue: CAT, paris: [], suites: {},
      debutant: true, habituelles: {}, consignes: { presse: rouvert } };
    const p = T.planDeSeance(e);
    p.exercices[0].proposition = Object.assign({}, p.exercices[0].proposition, { lignes: [[65, 6], [95, 6], [120, 3], [150, 3], [175, 1]] });
    expect(T.verifierPlan(p, e).erreurs.some((m) => /^I323/.test(m))).toBe(true);
  });
});

describe('SEQ-7 — « Remplacer » : les chauffes du coach se recalculent, celles de la personne restent', () => {
  const consignes = { squat_barre: consigne(130, 10), hack: consigne(130, 10), presse: consigne(130, 10) };
  const avecChauffes = (slug, geste, lignes) => {
    let se = seance(slug, { reps_visees: 10 });
    se = S.noterGeste(se, Object.assign({ slug }, geste));
    return S.insererChauffes(se, 0, lignes, id);
  };
  const remplacer = (se, vers) => {
    const pose = S.chauffesPoseesParLeCoach(se, 0);
    const apres = S.remplacerExercice(se, 0, vers, id, null, 10);
    const i = apres.exercices.length - 1;
    const lignes = T.chauffesDuRemplacant(planDe(apres, { consignes }).x[i], pose);
    return { pose, apres, i, lignes };
  };
  const squat3 = (g) => avecChauffes('squat_barre', g || { geste: 'chauffes_auto', programme: true }, [[20, 10], [60, 6], [100, 3]]);

  test('DISCRIMINANT — squat à trois chauffes du coach, remplacé par une machine : une seule', () => {
    const r = remplacer(squat3(), 'hack');
    expect(r.pose).toEqual({ geste: 'chauffes_auto', programme: true });
    expect(ch(r.apres, r.i)).toEqual([]);
    expect(r.lignes).toEqual([[90, 3]]);
  });
  test('DISCRIMINANT — l’inverse : une machine à une chauffe, remplacée par le squat : sa montée', () => {
    const r = remplacer(avecChauffes('hack', { geste: 'chauffes_ajoutees' }, [[90, 3]]), 'squat_barre');
    expect(ch(r.apres, r.i)).toEqual([]);
    expect(r.lignes).toEqual(planDe(seance('squat_barre', { reps_visees: 10 }), { consignes }).x[0].proposition.lignes);
    expect(r.lignes.length).toBeGreaterThan(1);
  });
  test('DISCRIMINANT — remplacé après une chauffe : l’exercice quitté n’a rien travaillé, le remplaçant garde la sienne', () => {
    let se = squat3();
    se = S.modifierSerie(se, 0, 0, { charge_kg: 20, reps: 10 });
    se = S.valider(se, 0, 0, new Date('2026-12-23T10:05:00+01:00'));
    const r = remplacer(se, 'hack');
    expect(r.i).toBe(1);
    expect(ch(r.apres, 0).length).toBe(1);
    expect(r.lignes).toEqual([[90, 3]]);
  });
  test('la personne garde ses lignes : sa routine, « + Chauffe » en plus, ou « Annuler »', () => {
    const sienne = S.insererChauffes(seance('squat_barre', { reps_visees: 10 }), 0, [[null, 10], [null, 5], [null, 3]], id);
    expect(S.chauffesPoseesParLeCoach(sienne, 0)).toBeNull();
    expect(ch(S.remplacerExercice(sienne, 0, 'hack', id), 0).length).toBe(3);
    let plus = squat3();
    plus = S.insererChauffes(plus, 0, [[null, null]], () => 'en-plus');
    plus = S.noterGeste(plus, { geste: 'chauffe_plus', slug: 'squat_barre', serie: 'en-plus' });
    expect(ch(S.remplacerExercice(plus, 0, 'hack', id), 0).length).toBe(4);
    const annulee = S.noterGeste(squat3(), { geste: 'chauffes_annulees', slug: 'squat_barre' });
    expect(S.chauffesPoseesParLeCoach(annulee, 0)).toBeNull();
  });
  test('rien à reposer quand le coach ne propose rien, sauf si la personne l’avait demandé', () => {
    const demande = { lignes: [[90, 3]] };
    expect(T.chauffesDuRemplacant({ proposition: null, surDemande: demande }, { geste: 'chauffes_auto' })).toBeNull();
    expect(T.chauffesDuRemplacant({ proposition: null, surDemande: demande }, { geste: 'chauffes_ajoutees' })).toEqual([[90, 3]]);
    expect(T.chauffesDuRemplacant({ proposition: null, surDemande: null }, { geste: 'chauffes_ajoutees' })).toBeNull();
  });
  test('une séance corrigée après coup ne recalcule rien', () => {
    expect(S.chauffesPoseesParLeCoach(Object.assign(squat3(), { statut: S.TERMINEE }), 0)).toBeNull();
  });
});

describe('au poids du corps, la chauffe suit ce que la personne réussit', () => {
  const FIN = '2026-12-23T10:00:00+01:00';
  const corps = { tractions: { equipement: 'aucun', muscles_primaires: ['dorsaux'], muscles_secondaires: ['biceps'], mesure: 'reps' } };
  const consigneApres = (reps, jours) => M.consigneDExercice([{ seance: { id: 'g', debut: new Date(Date.parse(FIN) - (jours || 4) * 864e5).toISOString() },
    series: reps.map((r, i) => ({ id: 'g' + i, rang: i + 1, charge_kg: null, reps: r, rpe: null, ressenti: null, type_serie: 'travail', exercise_slug: 'tractions' })) }], undefined, FIN,
  { mesure: 'reps', equipement: 'poids_du_corps', intention: 'progresser', reglage: 'normal', objectif: 'muscle' });
  const jouer = (reps, se, jours) => planDe(se || seance('tractions', { reps_visees: 7 }), { catalogue: corps, consignes: { tractions: consigneApres(reps, jours) } });

  test('DISCRIMINANT — 0 rep la dernière fois, 7 écrites dans la routine : aucune chauffe en tractions, même deux mois après', () => {
    [4, 60].forEach((j) => {
      const { x, err } = jouer([0, 0, 0], null, j);
      expect([x[0].proposition, x[0].surDemande]).toEqual([null, null]);
      expect(err).toEqual([]);
    });
  });
  test('dès qu’il y a de la marge, la chauffe revient : rien à 1 ou 3 reps, × 2 à 5, × 3 à 7', () => {
    const lignes = (r) => { const p = jouer(r).x[0].proposition; return p && p.lignes; };
    expect([[1, 1, 0], [3, 2, 2], [5, 4, 4], [7, 6, 5]].map(lignes)).toEqual([null, null, [[null, 2]], [[null, 3]]]);
  });
  test('des reps tapées aujourd’hui font foi ; la ligne de chauffe de la personne reste, sans nombre du coach', () => {
    const { x, err } = jouer([0, 0, 0], S.modifierSerie(seance('tractions', { reps_visees: 7 }), 0, 0, { reps: 6 }));
    expect(x[0].surDemande.lignes).toEqual([[null, 2]]);
    expect(err).toEqual([]);
    const sienne = jouer([0, 0, 0], S.insererChauffes(seance('tractions', { reps_visees: 7 }), 0, [[null, null]], id)).x[0];
    expect(sienne.lignes[0].type).toBe('echauffement');
    expect(sienne.lignes[0].fantome).toBeFalsy();
  });
  test('I125 le garde : une chauffe × 3 posée après un zéro est une erreur', () => {
    const se = seance('tractions', { reps_visees: 7 });
    const e = { seance: { id: 'S', debut: FIN, edition: false, exercices: se.exercices, gestes: [] }, catalogue: corps, paris: [], suites: {}, debutant: false, habituelles: {},
      consignes: { tractions: consigneApres([0, 0, 0]) } };
    const p = T.planDeSeance(e);
    p.exercices[0].proposition = { mode: 'proposer', raison: 'muscle', situation: 'corps', reference: null, lignes: [[null, 3]] };
    expect(T.verifierPlan(p, e).erreurs.some((m) => /^I125.*une rep$/.test(m))).toBe(true);
  });
});

describe('CTD-5 — la phrase compte les chauffes qui sont à l’écran', () => {
  const premiere = { consigne: { etat: 'silence', raison: 'premiere_fois', fondement: {} }, pas: 5 };
  const phrase = (k) => {
    let se = seance('presse', { reps_visees: 10 });
    se = S.insererChauffes(se, 0, Array.from({ length: k }, () => [null, 5]), id);
    se = S.poserHabituelle(se, 'presse', 0);   // « Je ne sais pas »
    return planDe(se, { habituelles: se.habituelles, consignes: { presse: premiere } }).x[0].calage.libelles.consigne;
  };
  test('DISCRIMINANT — une ligne : « Une série de chauffe de 5 » ; deux et trois : leur nombre, « en montant »', () => {
    expect(phrase(1)).toBe('Une série de chauffe de 5 ; puis, après chaque série, dis-moi combien il t’en restait : je te propose la suivante.');
    expect(phrase(2)).toMatch(/^Deux séries de chauffe de 5, en montant ; puis/);
    expect(phrase(3)).toMatch(/^Trois séries de chauffe de 5, en montant ; puis/);
  });
});
