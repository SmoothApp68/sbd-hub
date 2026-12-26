/** @jest-environment node */
//
// 49-U10 — les chauffes et la dégressive DANS LE PLAN UNIQUE (MOTEUR §9.15,
// §9.13 bis). La règle pure est éprouvée par les 32 cas (`v2-chauffes.test.js`) ;
// ici, ce que le plan en fait :
//   · les lignes de chauffe remplies d'office (leur fantôme), sur la référence
//     de la CONSIGNE FIGÉE (la ligne, pas le test) ;
//   · « premier sur ses muscles » et « soulevé au sol », lus au catalogue ;
//   · la proposition sans ligne de chauffe, « Ajouter », « Non merci », et les
//     trois refus d'affilée ;
//   · la dégressive (−22,5 %, sans repos), vide à la barre ;
//   · aucune ne compte pour le coach : ni pari, ni réaction ;
//   · I16 et I17, et des violations FORGÉES qu'ils attrapent.

require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

const NB = ' ';
const DEBUT = '2026-09-29T10:00:00+00:00';

// Le catalogue, tel qu'en base (lu le 30/09/2026, `exercises`).
const CATALOGUE = {
  developpe_couche_barre: { equipement: 'barre', muscles_primaires: ['pectoraux'], muscles_secondaires: ['triceps', 'deltoide_anterieur'] },
  developpe_militaire_barre: { equipement: 'barre', muscles_primaires: ['epaules'], muscles_secondaires: ['triceps', 'deltoide_lateral'] },
  souleve_de_terre_barre: { equipement: 'barre', muscles_primaires: ['ischio_jambiers', 'fessiers', 'bas_du_dos'] },
  souleve_de_terre_roumain_barre: { equipement: 'barre', muscles_primaires: ['ischio_jambiers', 'fessiers'] },
  squat_barre: { equipement: 'barre', muscles_primaires: ['quadriceps', 'fessiers'], muscles_secondaires: ['ischio_jambiers', 'bas_du_dos'] },
  extension_jambes: { equipement: 'machine', muscles_primaires: ['quadriceps'] },
  curl_barre: { equipement: 'barre', muscles_primaires: ['biceps'] },
  ecarte_poulie: { equipement: 'poulie', muscles_primaires: ['pectoraux'] }
};

const consigne = (charge, vise, haut) => ({
  etat: 'progression', zone: 'force', palier: charge, niveau: vise, n: 3,
  ligne: { charge: charge, vise: vise }, haut: haut || null, fondement: {}
});

// Une séance : `exos` = [{ slug, travail, chauffes: [reps…], degressives, consigne }].
function seanceDe(exos) {
  let n = 0;
  const id = () => 's' + (++n);
  let se = S.creer({ id: 'S1', userId: 'u', idSerie: id });
  exos.forEach((e, i) => {
    se = S.ajouterExercice(se, e.slug, id, { series: e.travail === undefined ? 3 : e.travail });
    if (e.chauffes) se = S.insererChauffes(se, i, e.chauffes.map((r) => [0, r]), id);
    (e.degressives || []).forEach(() => {
      se = S.ajouterSerie(se, i, id);
      // La ligne ajoutée, par son identifiant : « + Série » la place avant
      // une dégressive qui attend (PR 4 de la consolidation).
      const j = se.exercices[i].series.findIndex((x) => x.id === 's' + n);
      se = S.changerType(se, i, j, 'degressive');
    });
  });
  return se;
}

function entreesDe(se, exos, extra) {
  const cs = {};
  exos.forEach((e) => {
    cs[e.slug] = e.consigne ? { consigne: e.consigne, libelles: M.libellesConsigne(e.consigne), pas: e.pas === undefined ? null : e.pas } : null;
  });
  return Object.assign({
    seance: { id: 'S1', debut: DEBUT, edition: false, exercices: se.exercices, gestes: se.gestes || [] },
    consignes: cs, catalogue: CATALOGUE, reglage: null, paris: [], suites: {}
  }, extra || {});
}

const valider = (se, i, j, charge, reps) => S.valider(S.modifierSerie(se, i, j, { charge_kg: charge, reps: reps }), i, j, new Date(DEBUT));
const charges = (x) => x.lignes.filter((l) => l.type === 'echauffement').map((l) => (l.fantome ? l.fantome.charge : null));
const ok = (plan, entrees) => expect(T.verifierPlan(plan, entrees).erreurs).toEqual([]);

describe('§9.15.1 — les chauffes de la routine, remplies d\'office', () => {
  const EXOS = [{ slug: 'developpe_couche_barre', chauffes: [10, 6, 3, 1], consigne: consigne(125, 5) }];

  test('couché 125, premier sur les pecs : 20 · 60 · 90 · 110, et la phrase du coach', () => {
    const se = seanceDe(EXOS);
    const e = entreesDe(se, EXOS);
    const p = T.planDeSeance(e);
    const x = p.exercices[0];
    expect(charges(x)).toEqual([20, 60, 90, 110]);
    expect(x.chauffes.situation).toBe('barre_lourde');
    // 20/11/2026 (MOTEUR §9.15 delta) — l'unité et les reps sur chaque chauffe.
    expect(x.chauffes.phrase).toBe('Chauffes calées sur 125' + NB + 'kg : 20' + NB + 'kg × 10 · 60' + NB + 'kg × 6 · 90' + NB + 'kg × 3 · 110' + NB + 'kg × 1.');
    expect(x.chauffes.iSerie).toBe(0);
    expect(x.proposition).toBeNull();
    ok(p, e);
  });

  test('ni pari, ni réaction : les chauffes restent hors de la couverture', () => {
    const se = seanceDe(EXOS);
    const x = T.planDeSeance(entreesDe(se, EXOS)).exercices[0];
    x.lignes.filter((l) => l.type === 'echauffement').forEach((l) => {
      expect(l.role).toBe('hors');
      expect(x.paris[l.iSerie]).toBeNull();
    });
    expect(x.message === null || x.lignes[x.message.iSerie].type === 'travail').toBe(true);
  });

  test('la référence est la LIGNE, pas le test : un test à 130 ne change rien', () => {
    const exos = [{ slug: 'developpe_couche_barre', chauffes: [10, 6, 3, 1], consigne: consigne(125, 5, { charge: 130, vise: 3, k: 1 }) }];
    const x = T.planDeSeance(entreesDe(seanceDe(exos), exos)).exercices[0];
    expect(x.chauffes.reference).toBe(125);
    expect(charges(x)).toEqual([20, 60, 90, 110]);
  });

  test('une chauffe validée garde ce qui a été fait ; les autres restent sur la consigne figée', () => {
    let se = seanceDe(EXOS);
    se = valider(se, 0, 0, 25, 10);
    const e = entreesDe(se, EXOS);
    const p = T.planDeSeance(e);
    const x = p.exercices[0];
    expect(x.lignes[0].fantome).toBeFalsy();
    expect(charges(x).slice(1)).toEqual([60, 90, 110]);
    ok(p, e);
  });

  test('« premier sur ses muscles » : un muscle PRIMAIRE en commun avec un exercice placé avant', () => {
    const exos = [
      { slug: 'souleve_de_terre_barre', chauffes: [5, 3, 1], consigne: consigne(155, 5) },
      { slug: 'squat_barre', chauffes: [5, 2], consigne: consigne(100, 5) }
    ];
    const p = T.planDeSeance(entreesDe(seanceDe(exos), exos));
    // Le soulevé au sol : 80 · 110 · 130 (pas de barre vide ; 20/11/2026 : la dernière à 90 % au plus, 140 en est au-dessus).
    expect(p.exercices[0].chauffes.situation).toBe('sol');
    expect(charges(p.exercices[0])).toEqual([80, 110, 130]);
    // Le squat après lui : les fessiers sont déjà sollicités → 60 · 90.
    expect(p.exercices[1].chauffes.situation).toBe('deja_barre');
    expect(charges(p.exercices[1])).toEqual([60, 90]);
  });

  test('le squat AVANT le soulevé reste premier : c\'est l\'ordre de la séance', () => {
    const exos = [
      { slug: 'squat_barre', chauffes: [10, 6, 3, 1], consigne: consigne(125, 5) },
      { slug: 'developpe_couche_barre', chauffes: [10, 6, 3, 1], consigne: consigne(125, 5) }
    ];
    const p = T.planDeSeance(entreesDe(seanceDe(exos), exos));
    expect(p.exercices[0].chauffes.situation).toBe('barre_lourde');
    // Aucun muscle primaire en commun : le couché est premier sur les siens.
    expect(p.exercices[1].chauffes.situation).toBe('barre_lourde');
  });

  test('« soulevé au sol » : pas le roumain, qui part debout (barre vide × 10)', () => {
    const exos = [{ slug: 'souleve_de_terre_roumain_barre', chauffes: [10, 6, 3, 1], consigne: consigne(125, 5) }];
    const x = T.planDeSeance(entreesDe(seanceDe(exos), exos)).exercices[0];
    expect(x.chauffes.situation).toBe('barre_lourde');
    expect(charges(x)).toEqual([20, 60, 90, 110]);
  });

  // 20/11/2026 (MOTEUR §9.15 delta, I244) — une marche pour chaque ligne : au-delà de quatre, des marches régulières de 33 % à 88 %.
  test('plus de lignes que l\u2019ancienne table : chaque ligne a sa marche, aucune ne reste vide', () => {
    const exos = [{ slug: 'developpe_couche_barre', chauffes: [10, 6, 3, 1, 1], consigne: consigne(125, 5) }];
    const e = entreesDe(seanceDe(exos), exos);
    const p = T.planDeSeance(e);
    const x = p.exercices[0];
    expect(charges(x)).toEqual([20, 40, 60, 90, 110]);
    expect(x.chauffes.non_remplies).toBe(0);
    ok(p, e);
  });

  test('hors catalogue : l\'étape se tait (aucun matériel connu)', () => {
    const se = seanceDe(EXOS);
    const x = T.planDeSeance(entreesDe(se, EXOS, { catalogue: {} })).exercices[0];
    expect(x.chauffes).toBeNull();
    expect(charges(x)).toEqual([null, null, null, null]);
  });
});

describe('§9.15.2 — sans ligne de chauffe, une proposition', () => {
  const EXOS = [{ slug: 'developpe_couche_barre', consigne: consigne(125, 5) }];

  test('la proposition, jamais des séries insérées d\'office', () => {
    const se = seanceDe(EXOS);
    const e = entreesDe(se, EXOS);
    const p = T.planDeSeance(e);
    const x = p.exercices[0];
    // 20/11/2026 — le coach choisit : la barre vide, ⌈(110 − 20) / 40⌉ = 3 marches, la dernière à 88 % (5 reps visées).
    expect(x.proposition.phrase).toBe('Chauffe : 20' + NB + 'kg × 10 · 60' + NB + 'kg × 6 · 90' + NB + 'kg × 3 · 110' + NB + 'kg × 1.');
    expect(x.proposition.lignes).toEqual([[20, 10], [60, 6], [90, 3], [110, 1]]);
    expect(se.exercices[0].series.every((s) => S.typeDe(s) === 'travail')).toBe(true);
    ok(p, e);
  });

  test('« Ajouter » : des lignes d\'échauffement AU-DESSUS du travail, remplies par le coach', () => {
    let se = seanceDe(EXOS);
    const x0 = T.planDeSeance(entreesDe(se, EXOS)).exercices[0];
    se = S.noterGeste(se, { geste: 'chauffes_ajoutees', slug: 'developpe_couche_barre' });
    se = S.insererChauffes(se, 0, x0.proposition.lignes, (() => { let k = 0; return () => 'c' + (++k); })());
    expect(se.exercices[0].series.map((s) => S.typeDe(s))).toEqual(['echauffement', 'echauffement', 'echauffement', 'echauffement', 'travail', 'travail', 'travail']);
    expect(se.exercices[0].series.slice(0, 4).map((s) => s.reps_visees)).toEqual([10, 6, 3, 1]);
    const e = entreesDe(se, EXOS);
    const p = T.planDeSeance(e);
    expect(p.exercices[0].proposition).toBeNull();
    expect(charges(p.exercices[0])).toEqual([20, 60, 90, 110]);
    ok(p, e);
  });

  test('« Ajouter » après une chauffe déjà là : au-dessus de la PREMIÈRE série de travail', () => {
    let se = seanceDe([{ slug: 'developpe_couche_barre', travail: 2 }]);
    se = S.changerType(se, 0, 0, 'echauffement');
    se = S.insererChauffes(se, 0, [[20, 10]], () => 'n1');
    expect(se.exercices[0].series.map((s) => S.typeDe(s))).toEqual(['echauffement', 'echauffement', 'travail']);
    expect(se.exercices[0].series[1].id).toBe('n1');
  });

  test('« Non merci » retire la proposition pour la séance', () => {
    const se = seanceDe(EXOS);
    const memoire = T.refuserChauffes({}, 'developpe_couche_barre', 'S1');
    const x = T.planDeSeance(entreesDe(se, EXOS, { refusChauffes: T.refusChauffesDe(memoire, 'S1') })).exercices[0];
    expect(x.proposition).toBeNull();
    // La séance suivante, elle revient (un refus seulement).
    expect(T.refusChauffesDe(memoire, 'S2')).toEqual({});
  });

  test('deux « Non merci » d\'affilée : silence 4 semaines, puis la proposition revient (237)', () => {
    const J = 24 * 3600 * 1000, t0 = Date.parse('2026-10-01T10:00:00Z');
    let m = {};
    m = T.refuserChauffes(m, 'developpe_couche_barre', 'S1', t0);
    m = T.refuserChauffes(m, 'developpe_couche_barre', 'S1', t0);   // la même séance : un seul
    expect(m.developpe_couche_barre.n).toBe(1);
    expect(T.refusChauffesDe(m, 'S2', t0 + 7 * J)).toEqual({});
    m = T.refuserChauffes(m, 'developpe_couche_barre', 'S2', t0 + 7 * J);
    expect(m.developpe_couche_barre.n).toBe(2);
    expect(T.refusChauffesDe(m, 'S3', t0 + 8 * J)).toEqual({ developpe_couche_barre: true });
    expect(T.refusChauffesDe(m, 'S3', t0 + 7 * J + 27 * J)).toEqual({ developpe_couche_barre: true });
    expect(T.refusChauffesDe(m, 'S9', t0 + 7 * J + 28 * J)).toEqual({});
    // … et sur lui seul ; un refus après le silence repart de 1.
    expect(T.refusChauffesDe(m, 'S3', t0 + 8 * J).squat_barre).toBeUndefined();
    const r = T.refuserChauffes(m, 'developpe_couche_barre', 'S9', t0 + 40 * J);
    expect(r.developpe_couche_barre.n).toBe(1);
  });

  test('« Ajouter » remet le compte à zéro', () => {
    let m = {};
    ['S1', 'S2'].forEach((s) => { m = T.refuserChauffes(m, 'developpe_couche_barre', s); });
    m = T.accepterChauffes(m, 'developpe_couche_barre');
    m = T.refuserChauffes(m, 'developpe_couche_barre', 'S3');
    expect(m.developpe_couche_barre.n).toBe(1);
  });

  test('une série de travail faite : la proposition n\'a plus d\'objet', () => {
    const se = valider(seanceDe(EXOS), 0, 0, 125, 5);
    expect(T.planDeSeance(entreesDe(se, EXOS)).exercices[0].proposition).toBeNull();
  });

  test('isolation sur des muscles déjà sollicités : aucune proposition', () => {
    const exos = [{ slug: 'developpe_couche_barre', consigne: consigne(125, 5) },
      { slug: 'ecarte_poulie', consigne: consigne(30, 12) }];
    const p = T.planDeSeance(entreesDe(seanceDe(exos), exos));
    expect(p.exercices[1].proposition).toBeNull();
  });
});

describe('§9.15.3 — la dégressive', () => {
  const MACHINE = [{ slug: 'extension_jambes', travail: 2, degressives: [1], consigne: consigne(60, 15), pas: 5 }];

  test('machine, 60 × 15 : 45 kg, vise 6 à 8, sans repos', () => {
    const se = seanceDe(MACHINE);
    const e = entreesDe(se, MACHINE);
    const p = T.planDeSeance(e);
    const x = p.exercices[0];
    const d = x.lignes[2];
    expect(d.type).toBe('degressive');
    expect(d.role).toBe('hors');
    expect(d.fantome.charge).toBe(45);
    expect(x.degressive).toEqual({ iSerie: 2, apres: 1, reference: 60, charge: 45, repos: 0,
      phrase: 'Dégressive : 45' + NB + 'kg, sans repos, jusqu\'au bout. Vise 6 à 8.',
      // 259 — l'annonce de la série d'avant (la visée de la ligne est connue ici : 15).
      annonce: x.degressive.annonce });
    expect(x.degressive.annonce).toBe('Dernière série : 15 reps, puis baisse à 45' + NB + 'kg et continue.');
    expect(x.paris[2]).toBeNull();
    ok(p, e);
  });

  test('I132 (245) : la dégressive hors barre est la charge disponible la plus proche de sa cible ; une autre est refusée', () => {
    const se = seanceDe(MACHINE);
    const e = entreesDe(se, MACHINE);
    const p = T.planDeSeance(e);
    expect(p.exercices[0].degressive.choix.dans).toEqual([45, 50]);   // cible 46,5 : 45 est le plus proche
    ok(p, e);
    p.exercices[0].degressive.charge = 50;                           // 50 est dans la fenêtre mais plus loin de la cible
    expect(T.verifierPlan(p, e).erreurs.join('|')).toMatch(/I132/);
  });

  test('la référence est la DERNIÈRE série de travail FAITE', () => {
    let se = seanceDe(MACHINE);
    se = valider(se, 0, 0, 60, 15);
    se = valider(se, 0, 1, 70, 12);
    const x = T.planDeSeance(entreesDe(se, MACHINE)).exercices[0];
    // 70 × 0,775 = 54,25 → 55 au cran de 5 (245 : le plus proche) ; 12 reps → vise 5 à 7.
    expect(x.degressive.charge).toBe(55);
    expect(x.degressive.phrase).toBe('Dégressive : 55' + NB + 'kg, sans repos, jusqu\'au bout. Vise 5 à 7.');
  });

  test('sans consigne : la dégressive se cale sur la série de travail faite (cran de 2,5)', () => {
    const exos = [{ slug: 'extension_jambes', travail: 1, degressives: [1] }];
    let se = seanceDe(exos);
    se = valider(se, 0, 0, 50, 12);
    const x = T.planDeSeance(entreesDe(se, exos)).exercices[0];
    expect(x.consigne).toBeNull();
    expect(x.degressive.charge).toBe(37.5);
  });

  test('94 — isolation à la barre (curl 40 × 12) : remplie, et la phrase dit quoi enlever', () => {
    const exos = [{ slug: 'curl_barre', travail: 2, degressives: [1], consigne: consigne(40, 12) }];
    const e = entreesDe(seanceDe(exos), exos);
    const p = T.planDeSeance(e);
    const x = p.exercices[0];
    // Un disque de 5 kg de chaque côté (−25 %, le plus proche de −22,5 %).
    expect(x.degressive.charge).toBe(30);
    expect(x.degressive.enleve).toBe(5);
    expect(x.degressive.phrase).toBe('Enlève 5' + NB + 'kg de chaque côté : 30' + NB + 'kg. Sans repos, jusqu\'au bout. Vise 5 à 7.');
    expect(x.lignes[2].fantome).toEqual({ charge: 30, reps: null, source: 'degressive' });
    expect(x.degressive.gestes).toBeUndefined();
    ok(p, e);
  });

  test('94 — squat 140 avec une dégressive posée par l\'utilisateur : remplie au cran de la barre', () => {
    const exos = [{ slug: 'squat_barre', travail: 3, degressives: [1], consigne: consigne(140, 5) }];
    const e = entreesDe(seanceDe(exos), exos);
    const p = T.planDeSeance(e);
    const x = p.exercices[0];
    // Salle inconnue (26/12/2026) : pas de disque de 15 supposé ; un 20 de chaque côté, le seul dans la fenêtre.
    expect(x.degressive.charge).toBe(100);
    expect(x.degressive.phrase).toBe('Enlève 20' + NB + 'kg de chaque côté : 100' + NB + 'kg. Sans repos, jusqu\'au bout. Vise 3 à 5.');
    ok(p, e);
  });

  test('94 — le coach ne pose jamais de dégressive : un squat sans ligne dégressive n\'en a pas', () => {
    const exos = [{ slug: 'squat_barre', travail: 3, consigne: consigne(140, 5) }];
    const e = entreesDe(seanceDe(exos), exos);
    const p = T.planDeSeance(e);
    expect(p.exercices[0].degressive).toBeNull();
    expect(p.exercices[0].lignes.some((l) => l.type === 'degressive')).toBe(false);
    ok(p, e);
  });

  test('94 — une dégressive que le coach ne peut pas remplir : la phrase dit pourquoi, deux gestes', () => {
    const exos = [{ slug: 'curl_barre', travail: 1, degressives: [1], consigne: consigne(2.5, 12) }];
    const e = entreesDe(seanceDe(exos), exos);
    const p = T.planDeSeance(e);
    const x = p.exercices[0];
    expect(x.degressive).toMatchObject({ charge: null, phrase: 'Trop léger pour une dégressive.', gestes: ['serie_normale', 'retirer'] });
    ok(p, e);
  });

  // 151 (23/10/2026) — INVERSÉ : « une seule baisse » devient deux baisses au plus. La seconde ligne dégressive est
  // remplie à −20 % de la première (cran de 5 : 45 → 36 → 35), « Vise 4 à 6 » ; le détail vit dans v2-degressive-deux-baisses.
  test('deux baisses au plus : la première ligne dégressive à −22,5 %, la seconde à −20 % de la première', () => {
    const exos = [{ slug: 'extension_jambes', travail: 2, degressives: [1, 1], consigne: consigne(60, 15), pas: 5 }];
    const e = entreesDe(seanceDe(exos), exos);
    const p = T.planDeSeance(e);
    const x = p.exercices[0];
    expect(x.lignes[2].degressive.charge).toBe(45);
    expect(x.lignes[3].degressive).toMatchObject({ charge: 35, vise: [4, 6] });
    expect(x.lignes[3].fantome).toMatchObject({ charge: 35, source: 'degressive' });
    ok(p, e);
  });
});

describe('§9.15.1 — le repos des chauffes (60 s, puis 120 s avant le travail)', () => {
  const EXOS = [{ slug: 'developpe_couche_barre', chauffes: [10, 6, 3, 1], consigne: consigne(125, 5) }];
  const MACHINE = [{ slug: 'extension_jambes', travail: 2, degressives: [1], consigne: consigne(60, 15), pas: 5 }];

  test('60 s entre deux chauffes, 120 s après la dernière, le repos de l\'exercice pour le travail', () => {
    const x = T.planDeSeance(entreesDe(seanceDe(EXOS), EXOS)).exercices[0];
    expect([0, 1, 2, 3, 4, 5, 6].map((i) => T.reposApres(x, i, 180))).toEqual([60, 60, 60, 120, 180, 180, 180]);
    expect(T.REPOS_ENTRE_CHAUFFES).toBe(60);
    expect(T.REPOS_APRES_CHAUFFES).toBe(120);
  });

  test('le repos de la routine ne prime pas pour les chauffes, même désactivé', () => {
    const x = T.planDeSeance(entreesDe(seanceDe(EXOS), EXOS)).exercices[0];
    expect(T.reposApres(x, 2, null)).toBe(60);
    expect(T.reposApres(x, 3, 90)).toBe(120);
    // 02/12/2026 (décision 126) : sans repos réglé, une série de travail repart du repos CONSEILLÉ du plan (rien si le coach se tait).
    expect(T.reposApres(x, 4, null)).toBe(x.reposConseille ? x.reposConseille.s : null);
    expect(T.reposApres(x, 4, null, true)).toBeNull();
  });

  test('une chauffe unique est aussi la dernière : 120 s', () => {
    const exos = [{ slug: 'extension_jambes', chauffes: [8], consigne: consigne(100, 10) }];
    const x = T.planDeSeance(entreesDe(seanceDe(exos), exos)).exercices[0];
    expect(T.reposApres(x, 0, 90)).toBe(120);
  });

  test('aucun repos avant la dégressive remplie ; après elle, le repos de l\'exercice', () => {
    const x = T.planDeSeance(entreesDe(seanceDe(MACHINE), MACHINE)).exercices[0];
    expect(T.reposApres(x, 0, 90)).toBe(90);
    expect(T.reposApres(x, 1, 90)).toBeNull();
    expect(T.reposApres(x, 2, 90)).toBe(90);
  });

  test('à la barre, la dégressive vide ne supprime pas le repos', () => {
    const exos = [{ slug: 'curl_barre', travail: 2, degressives: [1], consigne: consigne(2.5, 12) }];
    const x = T.planDeSeance(entreesDe(seanceDe(exos), exos)).exercices[0];
    expect(T.reposApres(x, 1, 90)).toBe(90);
  });
});

describe('237 (§9.41) — le seuil de 60 % du max estimé, dans le plan', () => {
  const avec = (charge, e1rm) => {
    const exos = [{ slug: 'developpe_militaire_barre', consigne: consigne(charge, 5) }];
    return T.planDeSeance(entreesDe(seanceDe(exos), exos, { e1rms: { developpe_militaire_barre: e1rm } })).exercices[0].proposition;
  };
  test('à 60 % du max : rien ; au-dessus : une proposition', () => {
    expect(avec(60, 100)).toBeNull();
    expect(avec(62.5, 100)).not.toBeNull();
  });
  test('sans max connu, le premier exercice du muscle reçoit la proposition', () => {
    expect(avec(60, null)).not.toBeNull();
  });
});

describe('9.15.2 — les chauffes de la routine ne dépendent pas du seuil', () => {
  test('le seuil ne touche pas les chauffes de la routine : une barre à 40 kg les remplit', () => {
    const exos = [{ slug: 'curl_barre', chauffes: [10, 2], consigne: consigne(40, 10) }];
    const e = entreesDe(seanceDe(exos), exos);
    const p = T.planDeSeance(e);
    expect(charges(p.exercices[0])).toEqual([20, 35]);
    ok(p, e);
  });
});

describe('I16, I17 — des violations forgées sont attrapées', () => {
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const erreurs = (p) => T.verifierPlan(p).erreurs;

  const CHAUFFES = [{ slug: 'developpe_couche_barre', chauffes: [10, 6, 3, 1], consigne: consigne(125, 5) }];
  const PROPOSE = [{ slug: 'developpe_couche_barre', consigne: consigne(125, 5) }];
  const MACHINE = [{ slug: 'extension_jambes', travail: 2, degressives: [1], consigne: consigne(60, 15), pas: 5 }];
  const BARRE = [{ slug: 'curl_barre', travail: 2, degressives: [1], consigne: consigne(40, 12) }];
  const plan = (exos) => T.planDeSeance(entreesDe(seanceDe(exos), exos));

  test('les plans d\'origine sont propres', () => {
    [CHAUFFES, PROPOSE, MACHINE, BARRE].forEach((x) => expect(erreurs(plan(x))).toEqual([]));
  });

  test('I16 — une chauffe au niveau de la référence', () => {
    const p = clone(plan(CHAUFFES));
    p.exercices[0].lignes[3].chauffe.charge = 125;
    p.exercices[0].lignes[3].fantome.charge = 125;
    expect(erreurs(p).join('\n')).toMatch(/^I16 — .*pas sous la référence 125/m);
  });

  test('I16 — une montée qui redescend', () => {
    const p = clone(plan(CHAUFFES));
    p.exercices[0].lignes[2].chauffe.charge = 50;
    p.exercices[0].lignes[2].fantome.charge = 50;
    expect(erreurs(p).join('\n')).toMatch(/^I16 — .*la montée redescend/m);
  });

  test('I16 — une chauffe absente de son fantôme', () => {
    const p = clone(plan(CHAUFFES));
    p.exercices[0].lignes[1].fantome = null;
    expect(erreurs(p).join('\n')).toMatch(/^I16 — .*n’est pas dans son fantôme/m);
  });

  test('I16 — une proposition dont les reps montent', () => {
    const p = clone(plan(PROPOSE));
    p.exercices[0].proposition.lignes[2][1] = 8;
    expect(erreurs(p).join('\n')).toMatch(/^I16 — .*reps proposées 8 après 6/m);
  });

  test('I17 (94) — à la barre, une phrase qui ne dit pas quoi enlever', () => {
    const p = clone(plan(BARRE));
    p.exercices[0].degressive.phrase = 'Enlève 2 × 5 kg : 30 kg, sans repos, jusqu\'au bout. Vise 5 à 7.';
    expect(erreurs(p).join('\n')).toMatch(/^I17 — .*la dégressive à la barre ne dit pas quoi enlever/m);
  });

  test('I17 (94) — une dégressive posée par le coach, sans ligne dégressive', () => {
    const p = clone(plan(BARRE));
    p.exercices[0].degressive.iSerie = 1;
    expect(erreurs(p).join('\n')).toMatch(/^I17 — .*une dégressive sans ligne dégressive/m);
  });

  test('I17 (94) — une dégressive vide sans phrase ni gestes', () => {
    const p = clone(plan(BARRE));
    p.exercices[0].degressive.charge = null;
    p.exercices[0].degressive.phrase = null;
    p.exercices[0].lignes[2].fantome.charge = null;
    const e = erreurs(p).join('\n');
    expect(e).toMatch(/^I17 — .*une dégressive vide en silence/m);
    expect(e).toMatch(/^I17 — .*une dégressive vide sans ses gestes/m);
  });

  test('I17 — une dégressive qui ne baisse pas', () => {
    const p = clone(plan(MACHINE));
    p.exercices[0].degressive.charge = 60;
    p.exercices[0].lignes[2].fantome.charge = 60;
    expect(erreurs(p).join('\n')).toMatch(/^I17 — .*dégressive 60 pas sous la dernière série de travail 60/m);
  });

  test('I1 — une chauffe qui reçoit un pari', () => {
    const p = clone(plan(CHAUFFES));
    p.exercices[0].paris[0] = { exercise_slug: 'developpe_couche_barre', fondement: { rang: 0 } };
    expect(erreurs(p).join('\n')).toMatch(/^I1 — .*série 0 hors couverture, avec un pari/m);
  });
});

// ── 94 (14/10/2026) — §9.15.5 : la chauffe ajoutée par l'utilisateur ────────
describe('§9.15.5 (94) — la chauffe que la table ne prévoit pas, remplie quand même', () => {
  // L'écarté poulie APRÈS le couché : les pectoraux sont déjà sollicités, la
  // table n'en prévoit aucune (« aucune »).
  const apres = (chauffes, charge, pas) => [
    { slug: 'developpe_couche_barre', consigne: consigne(125, 5) },
    { slug: 'ecarte_poulie', chauffes: chauffes, consigne: consigne(charge, 12), pas: pas }
  ];
  const ecarte = (exos) => {
    const e = entreesDe(seanceDe(exos), exos);
    const p = T.planDeSeance(e);
    return { p, e, x: p.exercices[1] };
  };

  // 20/11/2026 (MOTEUR §9.15 delta) — la même montée : une ligne à froid à 70 % au plus ; deux, 60 % (muscle déjà sollicité) puis 88 % ;
  // trois, 60 %, 70 %, 88 % ; la dernière jamais au-dessus de 90 % (27,5 en est au-dessus : 25).
  test('une chauffe → à froid, 70 % au plus (30 kg, cran 2,5 : 20)', () => {
    const { p, e, x } = ecarte(apres([8], 30, 2.5));
    expect(x.chauffes.situation).toBe('aucune');
    expect(charges(x)).toEqual([20]);
    expect(x.chauffes.phrase).toBe('Chauffe calée sur 30' + NB + 'kg : 20' + NB + 'kg × 8.');
    ok(p, e);
  });

  test('deux chauffes → ~60 % puis ~88 % (17,5 · 25)', () => {
    const { p, e, x } = ecarte(apres([8, 4], 30, 2.5));
    expect(charges(x)).toEqual([17.5, 25]);
    ok(p, e);
  });

  test('trois chauffes → ~60, ~70, ~88 % (17,5 · 20 · 25)', () => {
    const { p, e, x } = ecarte(apres([6, 3, 1], 30, 2.5));
    expect(charges(x)).toEqual([17.5, 20, 25]);
    ok(p, e);
  });

  test('sans reps à la routine : celles de la règle (3 jusqu\u2019à 75 %, 2 jusqu\u2019à 85 %)', () => {
    const { x } = ecarte(apres([null, null], 30, 2.5));
    const ch = x.lignes.filter((l) => l.type === 'echauffement');
    expect(ch.map((l) => l.prerempli.reps)).toEqual([3, 2]);
  });

  test('trop léger pour une marche distincte : la ligne reste vide, et la phrase le dit', () => {
    const { p, e, x } = ecarte(apres([8, 4], 5, 2.5));
    expect(charges(x)).toEqual([2.5, null]);
    expect(x.lignes.filter((l) => l.type === 'echauffement')[1].chauffe.trop_leger).toBe(true);
    expect(x.chauffes.phrase).toBe('Chauffe calée sur 5' + NB + 'kg : 2,5' + NB + 'kg × 8. Trop léger pour une chauffe de plus.');
    ok(p, e);
  });

  test('I16 (94) — une chauffe de la routine restée vide en silence est attrapée', () => {
    const { p } = ecarte(apres([8], 30, 2.5));
    const q = JSON.parse(JSON.stringify(p));
    const l = q.exercices[1].lignes.find((y) => y.type === 'echauffement');
    l.chauffe.charge = null; l.fantome = null;
    expect(T.verifierPlan(q).erreurs.join('\n')).toMatch(/^I16 — .*une chauffe de la routine restée vide/m);
  });
});
