/** @jest-environment node */
//
// 19/12/2026 (décision d'Aurélien, MOTEUR « Delta du 19/12/2026 — les pastilles de réserve de la grosse série ») — « TA GROSSE SÉRIE, AVEC COMBIEN EN RÉSERVE ? ».
//   A  `reserveVisee` / `reserveAffichee` : `grosse` = +1 sur la ligne de travail ou haute, plafonné par la grille, additionné à la rampe, retiré en reprise longue ;
//   B  qui la reçoit (`reserveDeLaGrosse`) : « 2 » seulement, des reculs dans la routine, jamais la population protégée ;
//   C  où se lit le choix (`reserveChoisieDeLExercice`) : la clé de l'exercice (menu ⋯), sinon la réponse du bloc (carte), sinon 1 ;
//   D  les pastilles (`pastillesDeReserve`) : les valeurs AFFICHÉES, la reco selon le profil, aucun mot de l'annonce ;
//   E  la consigne : la réserve notée se compare à la visée de plus (`reserveGrosse`), écrite au fondement ;
//   F  le plan : « 2 » = +1 sur la visée de l'exercice en reculs, rien d'autre ne bouge, sans choix ni reculs ni protégée : identique octet pour octet, invariants muets.
process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const R = require('../../v2/js/reserve.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

describe('A — reserveVisee et reserveAffichee', () => {
  test('sans `grosse`, ou à 0, rien ne change (toutes zones, tous rôles)', () => {
    ['lourd', 'mix', 'hypertrophie', 'series_longues'].forEach((z) => ['ligne', 'haut', 'test'].forEach((r) => {
      const a = M.reserveVisee({ zone: z, role: r });
      expect(M.reserveVisee({ zone: z, role: r, grosse: 0 })).toBe(a);
      expect(M.reserveAffichee({ zone: z, role: r, famille: 'squat_barre', grosse: 0 })).toBe(M.reserveAffichee({ zone: z, role: r, famille: 'squat_barre' }));
    }));
  });
  test('« 2 » : +1 sur la ligne de travail et sur la ligne haute (Lourd : 2 → 3, haute 1 → 2 ; Mix idem)', () => {
    expect(M.reserveVisee({ zone: 'lourd', role: 'ligne' })).toBe(2);
    expect(M.reserveVisee({ zone: 'lourd', role: 'ligne', grosse: 1 })).toBe(3);
    expect(M.reserveVisee({ zone: 'lourd', role: 'haut' })).toBe(1);
    expect(M.reserveVisee({ zone: 'lourd', role: 'haut', grosse: 1 })).toBe(2);
    expect(M.reserveVisee({ zone: 'mix', role: 'test', grosse: 1 })).toBe(2);
  });
  test('jamais plus de +1 (`grosse` 5 vaut 1) et jamais au-dessus du haut de la grille (3), rampe comprise : un seul total', () => {
    expect(M.reserveVisee({ zone: 'lourd', role: 'haut', grosse: 5 })).toBe(2);
    expect(M.reserveVisee({ zone: 'mix', role: 'ligne', decalage: 2, grosse: 1 })).toBe(M.reserveVisee({ zone: 'mix', role: 'ligne', decalage: 9 }));
    expect(M.reserveVisee({ zone: 'mix', role: 'ligne', decalage: 1, grosse: 1 })).toBe(3);
    expect(M.reserveVisee({ zone: 'hypertrophie', role: 'ligne', decalage: 2, grosse: 1 })).toBe(3);
  });
  test('la reprise longue reste au plancher sans la visée de plus ; le plancher de la barre reste', () => {
    expect(M.reserveAffichee({ zone: 'lourd', role: 'ligne', repriseLongue: true, grosse: 1 })).toBe(M.reserveAffichee({ zone: 'lourd', role: 'ligne', repriseLongue: true }));
    expect(M.reserveAffichee({ zone: 'lourd', role: 'haut', famille: 'souleve_de_terre_barre' })).toBe(2);
    expect(M.reserveAffichee({ zone: 'lourd', role: 'ligne', famille: 'souleve_de_terre_barre', grosse: 1 })).toBe(3);
  });
});

describe('B — qui la reçoit', () => {
  test('« 1 », sans reculs, ou population protégée : 0 ; « 2 » avec reculs : 1', () => {
    expect(M.reserveDeLaGrosse(1, { aDesReculs: true })).toBe(0);
    expect(M.reserveDeLaGrosse(undefined, { aDesReculs: true })).toBe(0);
    expect(M.reserveDeLaGrosse(2, { aDesReculs: false })).toBe(0);
    expect(M.reserveDeLaGrosse(2, {})).toBe(0);
    expect(M.reserveDeLaGrosse(2, { aDesReculs: true, protegee: true })).toBe(0);
    expect(M.reserveDeLaGrosse(2, { aDesReculs: true })).toBe(M.RESERVE_DE_LA_GROSSE);
    expect(M.RESERVE_DE_LA_GROSSE).toBe(1);
  });
});

describe('C — où se lit le choix', () => {
  const bloc = { id: 'b1', statut: 'en_cours', zone: 'mix', debut: '2026-12-14', semaines: 4 };
  test('par défaut 1', () => { expect(M.reserveChoisieDeLExercice('couche', {}, [bloc], '2026-12-19')).toBe(1); });
  test('la réponse du bloc : « oui » avec la pastille, pour les exercices choisis seulement', () => {
    const rep = { reculs_b1: { r: 'oui', exos: ['couche'], reserve: 2 } };
    expect(M.reserveChoisieDeLExercice('couche', rep, [bloc], '2026-12-19')).toBe(2);
    expect(M.reserveChoisieDeLExercice('squat', rep, [bloc], '2026-12-19')).toBe(1);
    expect(M.reserveChoisieDeLExercice('couche', { reculs_b1: { r: 'non', exos: [], reserve: 2 } }, [bloc], '2026-12-19')).toBe(1);
    expect(M.reserveChoisieDeLExercice('couche', { reculs_b1: { r: 'oui', exos: ['couche'] } }, [bloc], '2026-12-19')).toBe(1);
    expect(M.reserveChoisieDeLExercice('couche', { reculs_b1: { r: 'oui', exos: ['couche'], reserve: 7 } }, [bloc], '2026-12-19')).toBe(1);
  });
  test('la clé de l’exercice (menu ⋯) prime sur la réponse du bloc ; une valeur hors 1 ou 2 est ignorée', () => {
    const k = M.cleDeReserveGrosse('couche');
    expect(k).toBe('reserve_grosse_couche');
    const rep = { reculs_b1: { r: 'oui', exos: ['couche'], reserve: 2 }, [k]: { r: 1, le: '2026-12-19' } };
    expect(M.reserveChoisieDeLExercice('couche', rep, [bloc], '2026-12-19')).toBe(1);
    expect(M.reserveChoisieDeLExercice('couche', { [k]: { r: 2 } }, [], '2026-12-19')).toBe(2);
    expect(M.reserveChoisieDeLExercice('couche', { [k]: { r: 9 } }, [], '2026-12-19')).toBe(1);
    expect(M.cleDeReserveGrosse('')).toBeNull();
  });
  test('rien n’est écrit : les entrées ne bougent pas', () => {
    const rep = { reculs_b1: { r: 'oui', exos: ['couche'], reserve: 2 } };
    const avant = JSON.stringify([rep, [bloc]]);
    M.reserveChoisieDeLExercice('couche', rep, [bloc], '2026-12-19');
    expect(JSON.stringify([rep, [bloc]])).toBe(avant);
  });
});

describe('D — les pastilles', () => {
  test('deux pastilles, 1 par défaut ; les valeurs sont celles que le plan affiche sur la grosse série (Lourd : 1 puis 2)', () => {
    const p = M.pastillesDeReserve({ zone: 'lourd', famille: 'developpe_couche_barre' });
    expect(p.question).toBe('Ta grosse série, avec combien en réserve ?');
    expect(p.valeurs.map((v) => [v.choix, v.libelle, v.choisie])).toEqual([[1, '1', true], [2, '2', false]]);
    expect(p.defaut).toBe(1);
  });
  test('au soulevé, la visée d’aujourd’hui est déjà 2 (plancher de la barre) : les pastilles le disent (2 puis 3)', () => {
    const p = M.pastillesDeReserve({ zone: 'lourd', famille: 'souleve_de_terre_barre' });
    expect(p.valeurs.map((v) => v.libelle)).toEqual(['2', '3']);
  });
  test('la pastille choisie est cochée ; la reco suit le profil (Me ménager : 2) ; aucun mot de l’annonce', () => {
    const a = M.pastillesDeReserve({ zone: 'mix', famille: 'squat_barre', choisie: 2 });
    expect(a.valeurs.map((v) => v.choisie)).toEqual([false, true]);
    expect(a.conseillee).toBe(1);
    const b = M.pastillesDeReserve({ zone: 'mix', famille: 'squat_barre', menager: true });
    expect(b.conseillee).toBe(2);
    expect(b.reco).not.toBe(a.reco);
    [a, b].forEach((p) => expect(JSON.stringify(p)).not.toMatch(/prochaine séance|la prochaine fois/i));
  });
  test('sans zone connue : rien', () => { expect(M.pastillesDeReserve({ famille: 'squat_barre' })).toBeNull(); });
  test('la proposition de reculs et la carte portent les pastilles', () => {
    const s = (t, reps) => ({ type_serie: t, reps });
    const prop = M.propositionDeReculs({ famille: 'developpe_couche_barre', series: [s('travail', 4), s('travail', 4), s('travail', 4)], nom: 'Le couché', objectif: 'force', debutant: false, plus65: false });
    expect(prop.etat).toBe('propose');
    expect(prop.pastilles.valeurs.map((v) => v.libelle)).toEqual(['1', '2']);
    const enPlace = M.propositionDeReculs({ famille: 'developpe_couche_barre', series: [s('travail', 4), s('recul', 8), s('recul', 8)], objectif: 'force', debutant: false, plus65: false, choisie: 2 });
    expect(enPlace.etat).toBe('en_place');
    expect(enPlace.pastilles.choisie).toBe(2);
    const bloc = { id: 'b1', statut: 'en_cours', debut: '2026-12-14', semaines: 4 };
    const inv = M.invitationDeReculs([bloc], '2026-12-18', {}, [{ slug: 'couche', nom: 'Le couché', routine_id: 'r', proposition: prop }]);
    expect(inv.pastilles).toEqual(prop.pastilles);
    const aucune = Object.assign({}, prop, { pastilles: undefined });
    expect(M.invitationDeReculs([bloc], '2026-12-18', {}, [{ slug: 'couche', nom: 'Le couché', routine_id: 'r', proposition: aucune }]).pastilles).toBeNull();
  });
});

describe('E — la consigne compare à la visée de plus', () => {
  let n = 0;
  const brute = (kg, reps, ressenti) => ({ id: 'g' + (++n), rang: n, charge_kg: kg, reps, rpe: null, ressenti: ressenti === undefined ? null : ressenti, type_serie: 'travail', exercise_slug: 'dc' });
  const jour = (md) => '2026-' + md + 'T18:00:00+00:00';
  const OPTIONS = { mesure: 'charge_reps', equipement: 'barre', intention: 'progresser', reglage: 'normal', edition: false };
  function histoire(ressenti) {
    return ['09-08', '08-31', '08-24', '08-17', '08-10'].map((d, i) => ({ seance: { id: 'H' + i, debut: jour(d) },
      series: [brute(40, 12), brute(40, 12), i === 0 ? brute(40, 12, ressenti) : brute(40, 12)] }));
  }
  const apres = (g) => new Date(Date.parse(g[0].seance.debut) + 3 * 86400000).toISOString();
  const consigne = (g, o) => M.consigneDExercice(g, undefined, apres(g), Object.assign({}, OPTIONS, o || {})).consigne;
  test('1 en réserve à une visée de 1 : rien à dire ; la même séance sous « 2 » (visée 2) : la garde, la visée de plus écrite', () => {
    const sans = consigne(histoire('reste_1'));
    expect(sans.fondement.effortVise && sans.fondement.effortVise.effet).not.toBe('garde');
    const avec = consigne(histoire('reste_1'), { reserveGrosse: 1 });
    expect(avec.fondement.effortVise).toMatchObject({ effet: 'garde', reserve: 1, visee: 2, grosse: 1 });
  });
  test('sans `reserveGrosse` (ou à 0), la consigne est identique à celle d’avant, clé pour clé', () => {
    ['reste_3_plus', 'reste_2', 'reste_1', 'reste_0'].forEach((r) => {
      const a = consigne(histoire(r));
      expect(JSON.stringify(consigne(histoire(r), { reserveGrosse: 0 }))).toBe(JSON.stringify(a));
    });
  });
  test('« facile » devient plus rare : 3 en réserve à une visée de 2 reste « facile », 2 en réserve ne l’est pas', () => {
    expect(consigne(histoire('reste_3_plus'), { reserveGrosse: 1 }).etat).toBe('test_propose');
    expect((consigne(histoire('reste_2'), { reserveGrosse: 1 }).fondement.effortVise || {}).effet).not.toBe('test');
  });
});

describe('F — le plan', () => {
  const CONSIGNE = { etat: 'progression', zone: 'lourd', palier: 135, n: 1, ligne: { charge: 135, vise: 4 }, haut: null };
  function seance(reculs) {
    let k = 0;
    const id = () => 'x-s' + (++k);
    let se = S.creer({ id: 'S', userId: 'u', idSerie: id });
    se = S.ajouterExercice(se, 'bc', id, { series: 1 + reculs });
    se.exercices[0].series.forEach((s, i) => { if (i >= 1) s.type_serie = 'recul'; s.reps_visees = i >= 1 ? 5 : 4; });
    return se;
  }
  function entrees(choix, extra) {
    const se = seance(2);
    return Object.assign({
      seance: { id: 'S', debut: '2026-12-14T10:00:00Z', edition: false, exercices: se.exercices },
      consignes: { bc: { consigne: Object.assign({}, CONSIGNE), contexte: { cran: 137.5, haut: null } } },
      reglage: 'normal', paris: [],
      catalogue: { bc: { equipement: 'barre', mesure: 'charge_reps', pas: 2.5 } },
      reserve: { lancement: R.LANCEMENT_RESERVE, passes: {} },
      escalier: { cartes: [], reculsRoutine: { bc: 2 } },
      programme: choix === undefined ? undefined : { blocs: [], reculs: { reponses: {}, candidats: [], choix: { bc: choix } } }
    }, extra || {});
  }
  const plan = (e) => T.planDeSeance(e);

  test('sans choix, avec « 1 » : le plan est identique octet pour octet (aucune clé de plus)', () => {
    const a = JSON.stringify(plan(entrees()));
    expect(JSON.stringify(plan(entrees(1)))).toBe(a);
    const x = plan(entrees(1)).exercices[0];
    expect(x.grosse).toBeUndefined();
  });
  test('« 2 » : la visée de l’exercice en reculs gagne 1 (table et affichée), le plan le dit, les invariants se taisent', () => {
    const base = plan(entrees(1)).exercices[0];
    const e = entrees(2);
    const p = plan(e);
    const x = p.exercices[0];
    expect(x.reserveVisee).toBe(base.reserveVisee + 1);
    expect(x.reserveAffichee).toBe(base.reserveAffichee + 1);
    expect(x.grosse).toBe(1);
    (x.paris || []).filter(Boolean).forEach((q) => { if (q.fondement && q.fondement.reserve_visee !== undefined && q.fondement.role !== 'haut') expect(q.fondement.reserve_visee).toBe(base.reserveAffichee + 1); });
    expect(T.verifierPlan(p, e, null).erreurs).toEqual([]);
    expect(T.verifierPhrases(p)).toEqual([]);
  });
  test('un choix « 2 » sur un exercice sans reculs dans la routine : aucun effet', () => {
    const e = entrees(2, { escalier: { cartes: [], reculsRoutine: { bc: 0 } } });
    const sans = entrees(1, { escalier: { cartes: [], reculsRoutine: { bc: 0 } } });
    expect(JSON.stringify(plan(e))).toBe(JSON.stringify(plan(sans)));
  });
  test('population protégée (débutant) : aucun effet, déjà au plancher 2', () => {
    const e = entrees(2, { debutant: true });
    const sans = entrees(1, { debutant: true });
    expect(JSON.stringify(plan(e))).toBe(JSON.stringify(plan(sans)));
    expect(plan(e).exercices[0].grosse).toBeUndefined();
  });
  test('en Édition : aucun effet', () => {
    const e = entrees(2); e.seance.edition = true;
    const s = entrees(1); s.seance.edition = true;
    expect(JSON.stringify(plan(e))).toBe(JSON.stringify(plan(s)));
  });
  test('le vérificateur I56 voit une visée qui ignore le choix', () => {
    const e = entrees(2);
    const p = plan(e);
    p.exercices[0].reserveVisee -= 1; p.exercices[0].reserveAffichee -= 1;
    expect(T.verifierPlan(p, e, null).erreurs.join(' ')).toMatch(/I56/);
  });
});
